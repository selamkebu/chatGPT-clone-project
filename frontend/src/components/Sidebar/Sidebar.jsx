import { useState } from "react";
import {
  MessageSquare,
  Search,
  Image as ImageIcon,
  LayoutGrid,
  Microscope,
  Code2,
  FolderKanban,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
} from "lucide-react";
import ConversationList from "../ConversationList/ConversationList";
import SearchBar from "../SearchBar/SearchBar";
import UserMenu from "../UserMenu/UserMenu";
import HealthLogo from "../HealthLogo/HealthLogo";
import useMediaQuery from "../../hooks/useMediaQuery";
import styles from "./Sidebar.module.css";

// the placeholder menu items
const LINKS = [
  { label: "Images", icon: ImageIcon },
  { label: "Apps", icon: LayoutGrid },
  { label: "Deep research", icon: Microscope },
  { label: "Codex", icon: Code2 },
  { label: "Projects", icon: FolderKanban },
];

export default function Sidebar({
  conversations,
  activeId,
  onSelect,
  onNewChat,
  disabled,
  search,
  onSearch,
  onRename,
  onDelete,
  user,
  onLogout,
}) {
  const isMobile = useMediaQuery("(max-width: 767px)");
  const [isOpen, setIsOpen] = useState(false); // phone: is the drawer showing?
  // desktop: is it folded? (remembered after refresh)
  const [savedCollapsed, setSavedCollapsed] = useState(
    () => localStorage.getItem("sidebarCollapsed") === "true",
  );
  // phones never use the narrow icon column
  const isCollapsed = !isMobile && savedCollapsed;

  // the top button: closes the drawer on phones, folds it on desktop
  const toggle = () => {
    if (isMobile) return setIsOpen(false);
    localStorage.setItem("sidebarCollapsed", !savedCollapsed);
    setSavedCollapsed(!savedCollapsed);
  };
  const toggleLabel = isCollapsed ? "Show sidebar" : "Hide sidebar";

  // choosing something also closes the drawer
  const handleSelect = (id) => {
    onSelect(id);
    setIsOpen(false);
  };
  const handleNewChat = () => {
    onNewChat();
    setIsOpen(false);
  };

  return (
    <>
      {/* ☰ button, visible on phones only (see the CSS) */}
      <button
        type="button"
        className={styles.menuButton}
        onClick={() => setIsOpen(true)}
        aria-label="Open menu"
      >
        <Menu size={22} />
      </button>

      {/* dark layer behind the drawer; tapping it closes the drawer */}
      {isOpen && (
        <div className={styles.backdrop} onClick={() => setIsOpen(false)} />
      )}

      <aside
        className={`${styles.sidebar} ${isCollapsed ? styles.collapsed : ""} ${
          isOpen ? styles.open : ""
        }`}
      >
        <div className={styles.header}>
          {!isCollapsed && <HealthLogo />}
          <button
            type="button"
            className={styles.iconBtn}
            onClick={toggle}
            title={toggleLabel}
            aria-label={toggleLabel}
          >
            {isCollapsed ? (
              <PanelLeftOpen size={20} />
            ) : (
              <PanelLeftClose size={20} />
            )}
          </button>
        </div>

        <nav className={styles.nav}>
          <button
            type="button"
            className={`${styles.item} ${styles.newChat}`}
            onClick={handleNewChat}
            disabled={disabled}
            title="New chat"
          >
            <MessageSquare size={18} />
            <span>New chat</span>
          </button>

          {isCollapsed ? (
            <button
              type="button"
              className={`${styles.item} ${styles.newChat}`}
              onClick={toggle}
              title="Search chats"
            >
              <Search size={18} />
              <span>Search chats</span>
            </button>
          ) : (
            <SearchBar value={search} onChange={onSearch} />
          )}

          {LINKS.map((link) => {
            const Icon = link.icon; // components need a capital letter
            return (
              <a
                key={link.label}
                href="#"
                className={styles.item}
                title={link.label}
              >
                <Icon size={18} />
                <span>{link.label}</span>
              </a>
            );
          })}
        </nav>

        {!isCollapsed && (
          <ConversationList
            conversations={conversations}
            activeId={activeId}
            isSearching={search.trim() !== ""}
            onSelect={handleSelect}
            onRename={onRename}
            onDelete={onDelete}
            disabled={disabled}
          />
        )}

        <UserMenu user={user} onLogout={onLogout} isCollapsed={isCollapsed} />
      </aside>
    </>
  );
}
