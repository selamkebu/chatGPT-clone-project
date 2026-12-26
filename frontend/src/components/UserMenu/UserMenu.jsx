import { LogOut } from "lucide-react";
import styles from "./UserMenu.module.css";

// Bottom of the sidebar: who is logged in, and the logout button
export default function UserMenu({ user, onLogout }) {
  return (
    <div className={styles.menu}>
      <span className={styles.avatar}>{user.name[0].toUpperCase()}</span>
      <span className={styles.name}>{user.name}</span>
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
