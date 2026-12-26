import { LogOut } from "lucide-react";
import styles from "./UserMenu.module.css";

// Bottom of the sidebar: who is logged in, and the logout button
export default function UserMenu({ user, onLogout, isCollapsed }) {
  return (
    <div className={`${styles.menu} ${isCollapsed ? styles.collapsed : ""}`}>
      <span className={styles.avatar} title={user.name}>
        {user.name[0].toUpperCase()}
      </span>
      {!isCollapsed && <span className={styles.name}>{user.name}</span>}
      <button
        type="button"
        className={styles.logout}
        onClick={onLogout}
        title="Log out"
        aria-label="Log out"
      >
        <LogOut size={18} />
      </button>
    </div>
  );
}
