import { MessageSquare } from "lucide-react";
import styles from "./ConversationList.module.css";

// The list of past chats in the sidebar
export default function ConversationList({
  conversations,
  activeId, // chat that is open now
  onSelect,
  disabled, // true while waiting for a reply
}) {
  return (
    <div className={styles.list}>
      <p className={styles.heading}>Recent</p>
      {conversations.map(({ id, title }) => (
        <button
          key={id}
          type="button"
          className={`${styles.item} ${id === activeId ? styles.active : ""}`}
          onClick={() => onSelect(id)}
          disabled={disabled}
          title={title} // full text on hover
        >
          <MessageSquare size={16} className={styles.icon} />
          <span className={styles.title}>{title}</span>
        </button>
      ))}
    </div>
  );
}
