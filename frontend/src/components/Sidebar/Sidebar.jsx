import {
  MessageSquare,
  Search,
  Image as ImageIcon,
  LayoutGrid,
  Microscope,
  Code2,
  FolderKanban,
  PanelLeftClose,
} from "lucide-react";
import ConversationList from "../ConversationList/ConversationList";
import styles from "./Sidebar.module.css";

// all of these values come from App.jsx
export default function Sidebar({
  conversations,
  activeId,
  onSelect,
  onNewChat,
  disabled,
}) {
  return (
    <aside className={styles.sidebar}>
      <div className={styles.header}>
        <div className={styles.logo}>
          <div className={styles.iconBtn}>
            <PanelLeftClose size={20} />
          </div>
        </div>
        {/* shortcut for a new chat */}
        <button
          type="button"
          className={styles.iconBtn}
          onClick={onNewChat}
          disabled={disabled}
        >
          <MessageSquare size={20} />
        </button>
      </div>

      <nav className={styles.nav}>
        <button
          type="button"
          className={`${styles.item} ${styles.newChat}`}
          onClick={onNewChat}
          disabled={disabled}
        >
          <MessageSquare size={18} />
          <span>New chat</span>
        </button>
        {/* the links below are placeholders for now */}
        <a href="#" className={styles.item}>
          <Search size={18} />
          <span>Search chats</span>
        </a>
        <a href="#" className={styles.item}>
          <ImageIcon size={18} />
          <span>Images</span>
        </a>
        <a href="#" className={styles.item}>
          <LayoutGrid size={18} />
          <span>Apps</span>
        </a>
        <a href="#" className={styles.item}>
          <Microscope size={18} />
          <span>Deep research</span>
        </a>
        <a href="#" className={styles.item}>
          <Code2 size={18} />
          <span>Codex</span>
        </a>
        <a href="#" className={styles.item}>
          <FolderKanban size={18} />
          <span>Projects</span>
        </a>
      </nav>

      <ConversationList
        conversations={conversations}
        activeId={activeId}
        onSelect={onSelect}
        disabled={disabled}
      />
    </aside>
  );
}
