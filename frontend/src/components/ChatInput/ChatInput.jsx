import { useState, useRef, useEffect } from "react";
import { Plus, ArrowUp, Square } from "lucide-react";
import MicButton from "../MicButton/MicButton";
import styles from "./ChatInput.module.css";

// The message box, with the mic, send and stop buttons
export default function ChatInput({ handleSendMessage, isLoading, onStop }) {
  const [input, setInput] = useState("");
  const textareaRef = useRef(null); // needed to change the box's height
  const typedRef = useRef(""); // text already in the box when the mic started

  // resize the box every time the text changes
  useEffect(() => {
    const textarea = textareaRef.current;
    textarea.style.height = "auto"; // reset first, so it can also shrink
    textarea.style.height = `${textarea.scrollHeight}px`;
  }, [input]);

  const handleSubmit = (e) => {
    e.preventDefault(); // stop the page from reloading
    if (!input.trim() || isLoading) return;

    handleSendMessage(input.trim());
    setInput("");
  };

  // Enter sends, Shift+Enter adds a new line
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      handleSubmit(e);
    }
  };

  // spoken words are added after what you had typed
  const handleSpeech = (text) =>
    setInput([typedRef.current, text].filter(Boolean).join(" "));

  return (
    <div className={styles.container}>
      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.icon}>
          <Plus size={20} />
        </div>
        <textarea
          ref={textareaRef}
          rows={1}
          className={styles.input}
          placeholder={isLoading ? "Waiting for reply..." : "Ask anything"}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isLoading}
        />

        {!isLoading && (
          <MicButton
            onStart={() => (typedRef.current = input.trim())}
            onText={handleSpeech}
          />
        )}

        {/* while replying: stop. otherwise: send, once there is text */}
        {isLoading ? (
          <button
            key="stop"
            type="button"
            className={styles.submitBtn}
            onClick={onStop}
            title="Stop"
            aria-label="Stop"
          >
            <Square size={14} fill="currentColor" />
          </button>
        ) : (
          input.trim() && (
            <button
              key="send"
              type="submit"
              className={styles.submitBtn}
              aria-label="Send"
            >
              <ArrowUp size={18} />
            </button>
          )
        )}
      </form>
    </div>
  );
}
