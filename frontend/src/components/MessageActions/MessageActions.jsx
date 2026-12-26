import { useState } from "react";
import { Copy, Check, RefreshCw } from "lucide-react";
import styles from "./MessageActions.module.css";

// The small buttons under a reply
export default function MessageActions({ content, onRegenerate }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true); // show a check mark...
      setTimeout(() => setCopied(false), 2000); // ...for 2 seconds
    } catch (error) {
      console.error("Copy failed:", error);
    }
  };

  return (
    <div className={styles.actions}>
      <button
        type="button"
        className={styles.button}
        onClick={handleCopy}
        title="Copy"
        aria-label="Copy" // name read by screen readers
      >
        {copied ? <Check size={16} /> : <Copy size={16} />}
      </button>

      {/* only the last reply receives onRegenerate */}
      {onRegenerate && (
        <button
          type="button"
          className={styles.button}
          onClick={onRegenerate}
          title="Regenerate"
          aria-label="Regenerate"
        >
          <RefreshCw size={16} />
        </button>
      )}
    </div>
  );
}
