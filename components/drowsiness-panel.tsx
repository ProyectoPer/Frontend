// components/drowsiness-panel.tsx
'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { WebcamFeed } from '@/components/webcam-feed'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Eye, Gauge, Mic, Play, Square, Volume2, VolumeX } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useAlarmSound } from '@/hooks/use-alarm-sound'
import type { ApiResponse as DetectionResult } from '@/lib/api-config' // Renombramos la interfaz para claridad

// --- ESTADO INICIAL Y TIPOS ---

const INITIAL_STATS = {
  totalAlerts: 0,
  eyesClosed: 0,
  mouthOpen: 0,
};

// --- COMPONENTE PRINCIPAL ---

export function DrowsinessPanel() {
  // Estado para controlar si el sistema de detección está activo
  const [isRunning, setIsRunning] = useState(false);
  // Estado para guardar el resultado de la última detección
  const [lastDetection, setLastDetection] = useState<DetectionResult | null>(null);
  // Estado para las estadísticas acumuladas
  const [stats, setStats] = useState(INITIAL_STATS);

  // Hook personalizado para manejar la alarma de sonido
  const { 
    isSoundEnabled, 
    isAlarmPlaying,
    toggleSound, 
    startContinuousAlarm, 
    stopContinuousAlarm 
  } = useAlarmSound();

  // Referencia para el intervalo de la alarma continua
  const alarmIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // --- LÓGICA DE MANEJO DE DETECCIÓN ---

  const handleDetection = useCallback((detection: DetectionResult) => {
    setLastDetection(detection);
    
    // Solo actualizamos contadores si la detección fue exitosa y se detectó un rostro
    if (detection.exito && detection.rostro_detectado) {
      setStats((prev) => ({
        ...prev,
        totalAlerts: detection.alerta ? prev.totalAlerts + 1 : prev.totalAlerts,
        eyesClosed: detection.ojos_cerrados ? prev.eyesClosed + 1 : prev.eyesClosed,
        mouthOpen: detection.bostezo ? prev.mouthOpen + 1 : prev.mouthOpen,
      }));
    }
  }, []);

  // --- EFECTO PARA CONTROLAR LA ALARMA ---

  useEffect(() => {
    // Si hay una alerta y el sonido está habilitado, iniciar la alarma continua.
    if (lastDetection?.alerta && isSoundEnabled) {
      startContinuousAlarm(2000); // Repetir cada 2 segundos
    } else {
      // Si no hay alerta o el sonido se deshabilita, detener la alarma.
      stopContinuousAlarm();
    }

    // Función de limpieza para asegurar que la alarma se detenga si el componente se desmonta.
    return () => {
      stopContinuousAlarm();
    };
  }, [lastDetection?.alerta, isSoundEnabled, startContinuousAlarm, stopContinuousAlarm]);
  
  // Resetea las estadísticas cuando se detiene el monitor
  useEffect(() => {
    if (!isRunning) {
      setStats(INITIAL_STATS);
      setLastDetection(null);
    }
  }, [isRunning]);

  // --- RENDERIZADO DE LA UI ---
  
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Drowsiness Monitor
            </h1>
            <p className="text-sm text-muted-foreground mt-1">Real-time drowsiness detection with audio alerts</p>
          </div>
          <div className="flex items-center gap-4">
            <Button onClick={toggleSound} size="sm" variant="outline" className="gap-2">
              {isSoundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              {isSoundEnabled ? 'Sonido ON' : 'Sonido OFF'}
            </Button>
            <Button
              size="lg"
              onClick={() => setIsRunning(!isRunning)}
              className={`gap-2 transition-colors ${
                isRunning ? "bg-destructive hover:bg-destructive/90" : "bg-primary hover:bg-primary/90"
              }`}
            >
              {isRunning ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isRunning ? 'Detener' : 'Iniciar'}
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-6">
        
        {/* Banner de Alerta Activa */}
        {isAlarmPlaying && (
          <div className="bg-red-500/10 border border-red-500/50 text-red-500 dark:text-red-400 rounded-lg p-4 animate-pulse">
            <div className="flex items-center gap-3">
              <Volume2 className="h-6 w-6 animate-bounce" />
              <div>
                <p className="font-bold text-lg">¡ALARMA ACTIVA!</p>
                <p className="text-sm">
                  {lastDetection?.ojos_cerrados && lastDetection?.bostezo
                    ? 'Ojos cerrados y bostezo detectados.'
                    : lastDetection?.ojos_cerrados
                    ? 'Ojos cerrados detectados.'
                    : 'Bostezo detectado.'}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Columna Principal: Webcam y Estado */}
          <div className="lg:col-span-3 space-y-6">
            <WebcamFeed
              isRunning={isRunning}
              setIsRunning={setIsRunning}
              config={{ apiUrl: 'https://drowsiness-detector-264213836001.us-central1.run.app' }}
              onApiResponse={handleDetection}
            />
            <Card>
              <CardHeader>
                <CardTitle>Estado de Detección Actual</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4 text-center">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Ojos</p>
                  <Badge variant={lastDetection?.ojos_cerrados ? 'destructive' : 'default'} className="text-lg">
                    <Eye className="w-4 h-4 mr-2" />
                    {lastDetection?.rostro_detectado ? (lastDetection.ojos_cerrados ? 'Cerrados' : 'Abiertos') : 'N/A'}
                  </Badge>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Boca</p>
                  <Badge variant={lastDetection?.bostezo ? 'destructive' : 'default'} className="text-lg">
                    <Mic className="w-4 h-4 mr-2" />
                    {lastDetection?.rostro_detectado ? (lastDetection.bostezo ? 'Bostezo' : 'Normal') : 'N/A'}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Columna Lateral: Estadísticas */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Gauge className="w-5 h-5" />
                  Estadísticas de la Sesión
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-baseline">
                  <p>Total de Alertas</p>
                  <p className="text-2xl font-bold">{stats.totalAlerts}</p>
                </div>
                <div className="flex justify-between items-baseline">
                  <p>Detecciones (Ojos)</p>
                  <p className="text-2xl font-bold">{stats.eyesClosed}</p>
                </div>
                <div className="flex justify-between items-baseline">
                  <p>Detecciones (Boca)</p>
                  <p className="text-2xl font-bold">{stats.mouthOpen}</p>
                </div>
                <Badge variant={isSoundEnabled ? 'default' : 'outline'} className="w-full justify-center py-2">
                  {isSoundEnabled ? '🔊 Sonido Habilitado' : '🔇 Sonido Deshabilitado'}
                </Badge>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}