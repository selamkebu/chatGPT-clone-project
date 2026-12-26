import ConversationItem from "../ConversationItem/ConversationItem";
import styles from "./ConversationList.module.css";

// The list of chats: all recent ones, or the search results
export default function ConversationList({
  conversations,
  activeId,
  isSearching,
  onSelect,
  onRename, // must be received here...
  onDelete,
  disabled,
}) {
  

  return (
    <div className={styles.list}>
      <p className={styles.heading}>{isSearching ? "Results" : "Recent"}</p>
      {isSearching && conversations.length === 0 && (
        <p className={styles.heading}>No chats found</p>
      )}

      {conversations.map(({ id, title }) => (
        <ConversationItem
          key={id}
          id={id}
          title={title}
          isActive={id === activeId}
          onSelect={onSelect}
          onRename={onRename} // ...and passed on here
          onDelete={onDelete}
          disabled={disabled}
        />
      ))}
    </div>
  );
}
