import { Search, X } from "lucide-react";
import styles from "./SearchBar.module.css";

// The search box in the sidebar.
// It keeps no state of its own: App owns the text ("value")
// and passes a function ("onChange") to update it.
export default function SearchBar({ value, onChange }) {
  return (
    <div className={styles.searchBar}>
      <Search size={18} />

      {/* every keystroke goes up to App, which then fetches matching chats */}
      <input
        type="text"
        className={styles.input}
        placeholder="Search chats"
        aria-label="Search chats" // name read by screen readers
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />

      {/* the X appears only when there is something to clear */}
      {value && (
        <button
          type="button"
          className={styles.clear}
          onClick={() => onChange("")} // empty text shows all chats again
          aria-label="Clear search"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}
