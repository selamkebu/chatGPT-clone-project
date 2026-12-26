import { useEffect, useRef } from "react";
import styles from "./VoiceWave.module.css";

const BAR_COUNT = 24;

// Bars that move with your voice. It exists only while the mic is on.
export default function VoiceWave() {
  const waveRef = useRef(null); // the element holding the bars

  useEffect(() => {
    let stream; // the microphone audio
    let audioContext;
    let frameId;
    let closed = false; // true once the wave has been removed

    const start = async () => {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // the mic may have been turned off while we were waiting
      if (closed) return stream.getTracks().forEach((track) => track.stop());

      // an "analyser" reports how loud each frequency range is
      audioContext = new AudioContext();
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 64; // gives 32 ranges, enough for our bars
      audioContext.createMediaStreamSource(stream).connect(analyser);
      const levels = new Uint8Array(analyser.frequencyBinCount);

      const draw = () => {
        analyser.getByteFrequencyData(levels); // values from 0 to 255
        // set the height directly, to avoid re-rendering many times a second
        Array.from(waveRef.current.children).forEach((bar, i) => {
          bar.style.height = `${4 + (levels[i] / 255) * 24}px`;
        });
        frameId = requestAnimationFrame(draw); // repeat on the next frame
      };
      draw();
    };

    start().catch((error) => console.error("Sound wave unavailable:", error));

    // cleanup: stop the animation and release the microphone
    return () => {
      closed = true;
      cancelAnimationFrame(frameId);
      stream?.getTracks().forEach((track) => track.stop());
      audioContext?.close();
    };
  }, []);

  return (
    <div ref={waveRef} className={styles.wave} aria-hidden="true">
      {Array.from({ length: BAR_COUNT }, (_, i) => (
        <span key={i} className={styles.bar} />
      ))}
    </div>
  );
}
