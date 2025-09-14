import { useEffect, useRef } from 'react';

export const useRingtone = () => {
  const audioContextRef = useRef<AudioContext | null>(null);
  const oscillatorRef = useRef<OscillatorNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const isPlayingRef = useRef(false);

  const initAudioContext = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return audioContextRef.current;
  };

  const startRinging = async () => {
    if (isPlayingRef.current) return;
    
    try {
      const audioContext = initAudioContext();
      
      // Resume audio context if suspended
      if (audioContext.state === 'suspended') {
        await audioContext.resume();
      }
      
      // Create oscillator for ringtone
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.type = 'sine';
      oscillator.frequency.value = 440; // A4 note
      
      // Create a simple ringing pattern
      gainNode.gain.setValueAtTime(0, audioContext.currentTime);
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.start();
      
      // Create ringing pattern: 0.5s on, 0.5s off
      const pattern = () => {
        if (!isPlayingRef.current) return;
        
        gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
        gainNode.gain.setValueAtTime(0, audioContext.currentTime + 0.5);
        
        setTimeout(() => {
          if (isPlayingRef.current) {
            gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
            gainNode.gain.setValueAtTime(0, audioContext.currentTime + 0.5);
            setTimeout(pattern, 1000);
          }
        }, 1000);
      };
      
      pattern();
      
      oscillatorRef.current = oscillator;
      gainNodeRef.current = gainNode;
      isPlayingRef.current = true;
    } catch (error) {
      console.error('Error starting ringtone:', error);
    }
  };

  const stopRinging = () => {
    if (!isPlayingRef.current) return;
    
    try {
      if (oscillatorRef.current) {
        oscillatorRef.current.stop();
        oscillatorRef.current = null;
      }
      if (gainNodeRef.current) {
        gainNodeRef.current = null;
      }
      isPlayingRef.current = false;
    } catch (error) {
      console.error('Error stopping ringtone:', error);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopRinging();
    };
  }, []);

  return { startRinging, stopRinging, isPlaying: isPlayingRef.current };
};