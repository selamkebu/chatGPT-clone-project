import { useState, useRef, useEffect } from "react";
import { Plus, Mic, ArrowUp, Square } from "lucide-react";
import styles from "./ChatInput.module.css";

// The message box, with the send and stop buttons
export default function ChatInput({ handleSendMessage, isLoading, onStop }) {
  const [input, setInput] = useState("");
  const textareaRef = useRef(null); // needed to change the box's height

  // resize the box every time the text changes
  useEffect(() => {
    const textarea = textareaRef.current;
    textarea.style.height = "auto"; // reset first, so it can also shrink
    textarea.style.height = `${textarea.scrollHeight}px`; // fit the text
  }, [input]);

  const handleSubmit = (e) => {
    e.preventDefault(); // stop the page from reloading
    if (!input.trim() || isLoading) return;

    handleSendMessage(input.trim());
    setInput(""); // clearing the text also shrinks the box
  };

  // Enter sends, Shift+Enter adds a new line
  const handleKeyDown = (e) => {
    // isComposing: Enter is still being used to pick a character (some keyboards)
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      handleSubmit(e);
    }
  };

  return (
    <div className={styles.container}>
      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.icon}>
          <Plus size={20} />
        </div>
        <textarea
          ref={textareaRef}
          rows={1} // starts as a single line
          className={styles.input}
          placeholder={isLoading ? "Waiting for reply..." : "Ask anything"}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isLoading}
        />

        {/* while replying: stop. otherwise: send, or the mic when empty */}
        {isLoading ? (
          <button
            key="stop"
            type="button" // must not submit the form
            className={styles.submitBtn}
            onClick={onStop}
            title="Stop"
            aria-label="Stop"
          >
            <Square size={14} fill="currentColor" />
          </button>
        ) : input.trim() ? (
          <button key="send" type="submit" className={styles.submitBtn}>
            <ArrowUp size={18} />
          </button>
        ) : (
          <div className={styles.icon}>
            <Mic size={20} />
          </div>
        )}
      </form>
    </div>
  );
}
