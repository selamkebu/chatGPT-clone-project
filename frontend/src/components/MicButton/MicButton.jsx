import { useState, useRef, useEffect } from "react";
import { Mic, MicOff, Check } from "lucide-react";
import VoiceWave from "../VoiceWave/VoiceWave";
import styles from "./MicButton.module.css";

// Chrome still uses the "webkit" name. Undefined if the browser has no support.
const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

export default function MicButton({ onStart, onText }) {
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState("");
  const recognitionRef = useRef(null);
  const keepListeningRef = useRef(false); // true until you press the button

  // turn the mic off if this button disappears (for example, on send)
  useEffect(
    () => () => {
      keepListeningRef.current = false;
      const recognition = recognitionRef.current;
      if (recognition) {
        recognition.onresult = null;
        recognition.abort();
      }
    },
    [],
  );

  if (!SpeechRecognition) return null;

  const startListening = () => {
    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.continuous = true; // don't stop at the first pause
    recognition.interimResults = true;

    // the browser may still end a session after silence, and a restarted
    // session begins empty, so we remember the earlier words ourselves
    let earlierText = "";
    let sessionText = "";
    const join = () =>
      [earlierText, sessionText.trim()].filter(Boolean).join(" ");

    recognition.onresult = (event) => {
      sessionText = Array.from(event.results)
        .map((result) => result[0].transcript)
        .join("");
      onText(join());
    };

    recognition.onerror = (event) => {
      // silence is fine, and "aborted" means we stopped it ourselves
      if (event.error === "aborted" || event.error === "no-speech") return;
      keepListeningRef.current = false; // a real error: don't restart
      setError(
        event.error === "not-allowed"
          ? "Microphone access is blocked"
          : "Voice input failed. Try again",
      );
    };

    recognition.onend = () => {
      if (!keepListeningRef.current) return setIsListening(false);
      // ended by itself: keep the words and start again
      earlierText = join();
      sessionText = "";
      recognition.start();
    };

    recognitionRef.current = recognition;
    keepListeningRef.current = true;
    setError("");
    onStart();
    recognition.start();
    setIsListening(true);
  };

  const stopListening = () => {
    keepListeningRef.current = false; // tells onend not to restart
    recognitionRef.current.stop();
  };

  const toggle = () => (isListening ? stopListening() : startListening());
  const label = error || (isListening ? "Stop listening" : "Speak");

  return (
    <>
      {isListening && <VoiceWave />}
      <button
        type="button"
        className={`${styles.mic} ${isListening ? styles.listening : ""}`}
        onClick={toggle}
        title={label}
        aria-label={label}
      >
        {/* check mark = "I'm done talking" */}
        {isListening ? (
          <Check size={20} />
        ) : error ? (
          <MicOff size={20} />
        ) : (
          <Mic size={20} />
        )}
      </button>
    </>
  );
}
