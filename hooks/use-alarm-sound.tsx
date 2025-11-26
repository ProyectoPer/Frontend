// hooks/use-alarm-sound.tsx
'use client'

import { useState, useRef, useCallback, useEffect } from 'react'

// --- TIPOS Y CONFIGURACIÓN ---

type OscillatorType = 'sawtooth' | 'sine' | 'square' | 'triangle';

interface BeepOptions {
  type?: OscillatorType;
  startFreq?: number;
  endFreq?: number;
  duration?: number; // en segundos
  volume?: number;
}

const DEFAULT_VOLUME = 0.5;

/**
 * Hook personalizado para generar y controlar una alarma de sonido usando la Web Audio API.
 * 
 * @returns Objeto con el estado del sonido y funciones para controlarlo.
 */
export function useAlarmSound() {
  // Estado para saber si el sonido está habilitado por el usuario
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);
  // Estado para saber si la alarma está sonando activamente
  const [isAlarmPlaying, setIsAlarmPlaying] = useState(false);

  // Usamos useRef para mantener una única instancia del AudioContext y del GainNode.
  // Esto es crucial para el rendimiento y para cumplir las políticas de autoplay del navegador.
  const audioContextRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);

  /**
   * Inicializa o reanuda el AudioContext.
   * La interacción del usuario (como un clic) es necesaria para activar el AudioContext
   * en la mayoría de los navegadores modernos debido a las políticas de autoplay.
   */
  const ensureAudioContext = useCallback(() => {
    // Si el contexto no existe, lo creamos.
    if (!audioContextRef.current) {
      try {
        const context = new (window.AudioContext || (window as any).webkitAudioContext)();
        audioContextRef.current = context;
        
        // Creamos un GainNode para controlar el volumen globalmente
        const gainNode = context.createGain();
        gainNode.gain.setValueAtTime(DEFAULT_VOLUME, context.currentTime);
        gainNode.connect(context.destination);
        gainNodeRef.current = gainNode;
      } catch (e) {
        console.error("Web Audio API no es soportada en este navegador.", e);
        return false;
      }
    }

    // Si el contexto está suspendido, intentamos reanudarlo.
    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }
    
    return true;
  }, []);

  /**
   * Función para reproducir un único "beep" de la alarma.
   * Crea un oscilador, lo conecta al control de volumen y lo reproduce.
   */
  const playBeep = useCallback((options: BeepOptions = {}) => {
    if (!isSoundEnabled || !ensureAudioContext() || !audioContextRef.current || !gainNodeRef.current) {
      return;
    }

    const {
      type = 'sawtooth',
      startFreq = 800,
      endFreq = 400,
      duration = 0.5,
    } = options;

    const context = audioContextRef.current;
    const now = context.currentTime;
    
    // Creamos el oscilador (la fuente del sonido)
    const oscillator = context.createOscillator();
    oscillator.type = type;
    
    // Modulación de frecuencia para el efecto "sirena"
    oscillator.frequency.setValueAtTime(startFreq, now);
    oscillator.frequency.exponentialRampToValueAtTime(endFreq, now + duration * 0.6);
    oscillator.frequency.exponentialRampToValueAtTime(startFreq, now + duration);

    // Conectamos el oscilador al nodo de ganancia (volumen)
    oscillator.connect(gainNodeRef.current);
    
    // Iniciamos y detenemos el sonido
    oscillator.start(now);
    oscillator.stop(now + duration);
  }, [isSoundEnabled, ensureAudioContext]);
  
  /**
   * Reproduce una secuencia de tres beeps.
   * Útil para una alerta inicial.
   */
  const playTripleAlarm = useCallback(() => {
    playBeep({ duration: 0.2 });
    setTimeout(() => playBeep({ duration: 0.2 }), 250);
    setTimeout(() => playBeep({ duration: 0.2 }), 500);
  }, [playBeep]);


  // --- CONTROL DE ALARMA CONTINUA ---

  const alarmIntervalRef = useRef<NodeJS.Timeout | null>(null);

  /**
   * Inicia una alarma que suena repetidamente cada `interval` segundos.
   * @param interval - El tiempo en milisegundos entre cada beep.
   */
  const startContinuousAlarm = useCallback((interval: number = 2000) => {
    // Si ya hay una alarma sonando, no hacer nada.
    if (alarmIntervalRef.current) {
      return;
    }
    
    setIsAlarmPlaying(true);
    playBeep(); // Suena inmediatamente la primera vez

    // Creamos un intervalo para repetir el beep
    alarmIntervalRef.current = setInterval(() => {
      playBeep();
    }, interval);
  }, [playBeep]);

  /**
   * Detiene la alarma continua si se está reproduciendo.
   */
  const stopContinuousAlarm = useCallback(() => {
    if (alarmIntervalRef.current) {
      clearInterval(alarmIntervalRef.current);
      alarmIntervalRef.current = null;
    }
    setIsAlarmPlaying(false);
  }, []);

  /**
   * Cambia el estado de activación del sonido.
   * También se asegura de que el AudioContext se inicie con un clic.
   */
  const toggleSound = useCallback(() => {
    ensureAudioContext(); // Intenta activar el contexto en el primer clic
    setIsSoundEnabled(prev => !prev);
  }, [ensureAudioContext]);

  /**
   * Ajusta el volumen de la alarma.
   * @param volume - Un número entre 0 (silencio) y 1 (máximo).
   */
  const setVolume = useCallback((volume: number) => {
    if (gainNodeRef.current && audioContextRef.current) {
      const newVolume = Math.max(0, Math.min(1, volume)); // Clamp volume between 0 and 1
      gainNodeRef.current.gain.setValueAtTime(newVolume, audioContextRef.current.currentTime);
    }
  }, []);
  
  // Limpieza de efectos al desmontar el componente para evitar memory leaks
  useEffect(() => {
    return () => {
      stopContinuousAlarm();
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
      }
    }
  }, [stopContinuousAlarm]);

  return {
    isSoundEnabled,
    isAlarmPlaying,
    toggleSound,
    setVolume,
    playBeep,
    playTripleAlarm,
    startContinuousAlarm,
    stopContinuousAlarm,
  };
}
