import { User, Bot } from "lucide-react";
import ReactMarkdown from "react-markdown";
import MessageActions from "../MessageActions/MessageActions";
import styles from "./ChatMessage.module.css";

// One message bubble: either the user's or the assistant's
export default function ChatMessage({
  role, // 'user' or 'assistant', also picks the CSS class
  content,
  showActions, // false while the reply is still streaming
  onRegenerate, // only passed to the last reply
}) {
  return (
    <div className={`${styles.message} ${styles[role]}`}>
      <div className={`${styles.avatar} ${styles[role]}`}>
        {role === "user" ? (
          <User size={18} color="white" />
        ) : (
          <Bot size={18} color="white" />
        )}
      </div>

      <div className={styles.content}>
        {role === "user" ? (
          content // shown as plain text
        ) : (
          <>
            {/* Gemini replies in Markdown, so render it */}
            <div className={styles.markdownBody}>
              <ReactMarkdown>{content}</ReactMarkdown>
            </div>
            {showActions && (
              <MessageActions content={content} onRegenerate={onRegenerate} />
            )}
          </>
        )}
      </div>
    </div>
  );
}
