"use client";

import { useEffect, useRef, useState } from "react";

export function useScanSound() {
  const audioContextRef = useRef<AudioContext | null>(null);
  const soundEnabledRef = useRef(false);
  const [soundEnabled, setSoundEnabled] = useState(false);

  const enableScanSound = async () => {
    try {
      const AudioContextClass =
        window.AudioContext ||
        (
          window as Window & {
            webkitAudioContext?: typeof AudioContext;
          }
        ).webkitAudioContext;

      if (!AudioContextClass) {
        console.warn("[CheckinScanner] Browser tidak mendukung Web Audio API.");
        return;
      }

      let audioContext = audioContextRef.current;

      if (!audioContext || audioContext.state === "closed") {
        audioContext = new AudioContextClass();
        audioContextRef.current = audioContext;
      }

      await audioContext.resume();

      if (audioContext.state === "running") {
        soundEnabledRef.current = true;
        setSoundEnabled(true);
      }
    } catch (error) {
      console.warn("[CheckinScanner] Gagal mengaktifkan suara:", error);

      soundEnabledRef.current = false;
      setSoundEnabled(false);
    }
  };

  const disableScanSound = () => {
    soundEnabledRef.current = false;
    setSoundEnabled(false);
  };

  const playScanSound = (success: boolean) => {
    if (!soundEnabledRef.current) {
      return;
    }

    const audioContext = audioContextRef.current;

    if (!audioContext || audioContext.state !== "running") {
      return;
    }

    try {
      const playTone = (
        frequency: number,
        startAt: number,
        duration: number,
        volume: number,
      ) => {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        // Gelombang persegi menghasilkan beep lebih tajam.
        oscillator.type = "square";
        oscillator.frequency.setValueAtTime(frequency, startAt);

        // Volume dinaikkan, dengan envelope agar bunyi tetap bersih.
        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.008);
        gain.gain.setValueAtTime(volume, startAt + duration * 0.65);
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.start(startAt);
        oscillator.stop(startAt + duration);

        oscillator.onended = () => {
          oscillator.disconnect();
          gain.disconnect();
        };
      };

      const now = audioContext.currentTime;

      if (success) {
        // TIIIT! — tinggi, nyaring, dan singkat.
        playTone(1800, now, 0.22, 0.65);
      } else {
        // Dua beep tinggi untuk menandakan kegagalan.
        playTone(950, now, 0.16, 0.4);
        playTone(700, now + 0.2, 0.2, 0.4);
      }
    } catch (error) {
      console.warn("[CheckinScanner] Gagal memainkan suara:", error);
    }
  };

  useEffect(() => {
    return () => {
      soundEnabledRef.current = false;
      const audioContext = audioContextRef.current;
      if (audioContext) {
        try {
          if (audioContext.state !== "closed") {
            void audioContext.close();
          }
        } catch (error) {
          console.warn("[CheckinScanner] Cleanup audio error:", error);
        }
        audioContextRef.current = null;
      }
    };
  }, []);

  return {
    soundEnabled,
    enableScanSound,
    disableScanSound,
    playScanSound,
  };
}
