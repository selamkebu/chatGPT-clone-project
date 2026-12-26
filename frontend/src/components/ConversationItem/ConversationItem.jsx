import { useState } from "react";
import { MessageSquare, Pencil, Trash2 } from "lucide-react";
import styles from "./ConversationItem.module.css";

// One chat in the sidebar. It is either a normal row or a rename box.
export default function ConversationItem({
  id,
  title,
  isActive,
  onSelect,
  onRename,
  onDelete,
  disabled, // true while a reply is in progress
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(title); // the title being typed

  const startEditing = () => {
    setDraft(title); // start from the current title
    setIsEditing(true);
  };

  // runs when Enter is pressed in the rename box
  const handleSubmit = (e) => {
    e.preventDefault();
    setIsEditing(false);
    const newTitle = draft.trim();
    if (newTitle && newTitle !== title) onRename(id, newTitle);
  };

  const handleDelete = () => {
    // deleting can't be undone, so ask first
    if (window.confirm(`Delete "${title}"?`)) onDelete(id);
  };

  // rename mode: Enter saves, Escape or clicking away cancels
  if (isEditing) {
    return (
      <form onSubmit={handleSubmit}>
        <input
          autoFocus
          className={styles.input}
          value={draft}
          maxLength={100}
          aria-label="Chat title"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && setIsEditing(false)}
          onBlur={() => setIsEditing(false)}
        />
      </form>
    );
  }

  // normal mode. The buttons sit side by side,
  // because HTML doesn't allow a button inside a button
  return (
    <div className={`${styles.row} ${isActive ? styles.active : ""}`}>
      <button
        type="button"
        className={styles.select}
        onClick={() => onSelect(id)}
        disabled={disabled}
        title={title}
      >
        <MessageSquare size={16} className={styles.icon} />
        <span className={styles.title}>{title}</span>
      </button>

      {/* hidden until hover, see the CSS */}
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.action}
          onClick={startEditing}
          disabled={disabled}
          aria-label="Rename"
        >
          <Pencil size={14} />
        </button>
        <button
          type="button"
          className={styles.action}
          onClick={handleDelete}
          disabled={disabled}
          aria-label="Delete"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}
