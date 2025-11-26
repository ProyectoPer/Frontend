// components/webcam-feed.tsx
"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { enviarFrame } from "@/lib/api-config"
import { AlertTriangle, WifiOff } from "lucide-react"

// --- CONSTANTES DE CONFIGURACIÓN ---
const ANALYSIS_INTERVAL = 800 // Intervalo de análisis en milisegundos
const IMAGE_QUALITY = 0.6 // Calidad de la imagen JPEG (0 a 1)
const MAX_CONSECUTIVE_ERRORS = 10 // Número de errores para detener el análisis

interface WebcamFeedProps {
  isRunning: boolean
  // La prop para detener el análisis ahora es manejada por el componente padre
  setIsRunning: (isRunning: boolean) => void;
  config: {
    apiUrl: string
  }
  onApiResponse: (data: any) => void
}

export function WebcamFeed({ isRunning, setIsRunning, config, onApiResponse }: WebcamFeedProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  
  // --- ESTADOS DEL COMPONENTE ---
  // Estado para throttling (evitar peticiones simultáneas)
  const isProcessingRef = useRef(false) 
  // Contador de frames procesados
  const frameCountRef = useRef(0)
  // Referencia al intervalo para poder limpiarlo
  const sendIntervalRef = useRef<NodeJS.Timeout | null>(null)
  // Estado para el contador de errores consecutivos
  const [consecutiveErrors, setConsecutiveErrors] = useState(0)
  // Estado para el mensaje de error a mostrar en la UI
  const [displayError, setDisplayError] = useState<string | null>(null)

  // --- MANEJO DE LA WEBCAM ---
  useEffect(() => {
    const initWebcam = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        })
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.play()
          setDisplayError(null)
          setConsecutiveErrors(0)
        }
      } catch (err) {
        console.error("Error al iniciar webcam:", err)
        setDisplayError("No se pudo acceder a la cámara. Verifica los permisos.")
        setIsRunning(false)
      }
    }

    if (isRunning) {
      initWebcam()
    } else {
      // Limpiar y detener todo si isRunning cambia a false
      if (videoRef.current?.srcObject) {
        const tracks = (videoRef.current.srcObject as MediaStream).getTracks()
        tracks.forEach((track) => track.stop())
      }
      if (sendIntervalRef.current) {
        clearInterval(sendIntervalRef.current)
      }
    }

    // Función de limpieza al desmontar el componente
    return () => {
      if (videoRef.current?.srcObject) {
        const tracks = (videoRef.current.srcObject as MediaStream).getTracks()
        tracks.forEach((track) => track.stop())
      }
      if (sendIntervalRef.current) {
        clearInterval(sendIntervalRef.current)
      }
    }
  }, [isRunning, setIsRunning])

  // --- LÓGICA DE ENVÍO DE FRAMES ---
  const sendFrame = useCallback(async () => {
    // Throttling: si ya se está procesando un frame, no hacer nada
    if (isProcessingRef.current || !canvasRef.current || !videoRef.current) {
      return
    }

    // Verificar que el video tenga datos
    if (videoRef.current.readyState < 2) {
      return; 
    }

    isProcessingRef.current = true

    try {
      const ctx = canvasRef.current.getContext("2d")
      if (!ctx) throw new Error("No se pudo obtener el contexto del canvas.");

      // Dibujar el frame actual en el canvas
      ctx.drawImage(videoRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height)
      const imageBase64 = canvasRef.current.toDataURL("image/jpeg", IMAGE_QUALITY)

      const data = await enviarFrame(imageBase64, frameCountRef.current.toString())

      // La API debe retornar `exito: true` o `exito: false`
      if (data && data.exito) {
        onApiResponse(data)
        // Resetear contador de errores si la petición fue exitosa
        setConsecutiveErrors(0)
        setDisplayError(null)
      } else {
        // La API puede devolver un error controlado (ej. rostro no detectado)
        // No lo contamos como un error de conexión
        if(data.error && data.error !== 'No se detectó un rostro en la imagen') {
            throw new Error(data.error || 'Error desconocido de la API')
        }
        onApiResponse(data) // Enviar data aunque no haya rostro para actualizar UI
      }
      
      frameCountRef.current++
    } catch (err) {
      console.error("Error en sendFrame:", err)
      const newErrorCount = consecutiveErrors + 1;
      setConsecutiveErrors(newErrorCount)
      
      if (err instanceof Error) {
        setDisplayError(`Error de API: ${err.message}. Intentos: ${newErrorCount}/${MAX_CONSECUTIVE_ERRORS}`)
      }

      // Si se alcanza el límite de errores, detener el análisis
      if (newErrorCount >= MAX_CONSECUTIVE_ERRORS) {
        setDisplayError(`Se superó el límite de ${MAX_CONSECUTIVE_ERRORS} errores. Se detuvo el análisis.`)
        setIsRunning(false)
      }
    } finally {
      // Liberar el bloqueo para la siguiente petición
      isProcessingRef.current = false
    }
  }, [consecutiveErrors, onApiResponse, setIsRunning])

  // --- EFECTO PARA EL INTERVALO DE ANÁLISIS ---
  useEffect(() => {
    if (isRunning) {
      sendIntervalRef.current = setInterval(sendFrame, ANALYSIS_INTERVAL)
    } else if (sendIntervalRef.current) {
      clearInterval(sendIntervalRef.current)
    }

    return () => {
      if (sendIntervalRef.current) {
        clearInterval(sendIntervalRef.current)
      }
    }
  }, [isRunning, sendFrame])

  // --- RENDERIZADO DEL COMPONENTE ---
  return (
    <Card className="overflow-hidden border-border/50 shadow-lg relative">
      <CardContent className="p-0">
        <div className="relative bg-black aspect-video flex items-center justify-center rounded-lg overflow-hidden">
          <video ref={videoRef} className="w-full h-full object-cover" autoPlay playsInline muted />
          {/* Canvas oculto para procesamiento */}
          <canvas ref={canvasRef} width={640} height={480} className="hidden" />

          {/* Indicadores visuales (overlay) */}
          <div className="absolute top-4 left-4 flex items-center gap-2">
            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium text-white backdrop-blur-sm ${
                isRunning ? "bg-green-500/80" : "bg-muted-foreground/60"
              }`}
            >
              <div className={`w-2 h-2 rounded-full ${isRunning ? "bg-white animate-pulse" : "bg-white/60"}`} />
              {isRunning ? "LIVE" : "DETENIDO"}
            </div>
            {consecutiveErrors > 0 && isRunning && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium text-white backdrop-blur-sm bg-yellow-500/80">
                <AlertTriangle className="w-4 h-4" />
                {consecutiveErrors} {consecutiveErrors > 1 ? 'errores' : 'error'}
              </div>
            )}
          </div>

          {/* Mensaje de error a pantalla completa */}
          {displayError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 text-white p-4">
              <WifiOff className="w-12 h-12 text-destructive mb-4" />
              <p className="text-lg font-bold mb-2">Problema de Conexión o Sistema</p>
              <p className="text-sm text-center max-w-md">{displayError}</p>
              <p className="text-xs text-gray-400 mt-3">
                Asegúrate de que el servidor Flask esté en {config.apiUrl}
              </p>
            </div>
          )}

          {/* Contador de frames */}
          <div className="absolute bottom-4 right-4 bg-black/50 text-white px-3 py-1 rounded-full text-xs font-mono backdrop-blur-sm">
            Frames Procesados: {frameCountRef.current}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}