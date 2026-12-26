import {
  MessageSquare,
  Image as ImageIcon,
  LayoutGrid,
  Microscope,
  Code2,
  FolderKanban,
  PanelLeftClose,
} from "lucide-react";
import ConversationList from "../ConversationList/ConversationList";
import SearchBar from "../SearchBar/SearchBar";
import UserMenu from "../UserMenu/UserMenu";
import styles from "./Sidebar.module.css";

// Sidebar holds no state: it passes App's values on to its children
export default function Sidebar({
  conversations,
  activeId,
  onSelect,
  onNewChat,
  disabled, // true while a reply is in progress
  search, // text in the search bar
  onSearch, // updates that text
  onRename,
  onDelete,
  user, // the logged-in user
  onLogout,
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

        <SearchBar value={search} onChange={onSearch} />

        {/* the links below are placeholders for now */}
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
        isSearching={search.trim() !== ""}
        onSelect={onSelect}
        onRename={onRename}
        onDelete={onDelete}
        disabled={disabled}
      />

      {/* stays at the bottom of the sidebar */}
      <UserMenu user={user} onLogout={onLogout} />
    </aside>
  );
}
