import { ChevronDown } from 'lucide-react';
import styles from './ChatHeader.module.css';

export default function ChatHeader() {
  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <span>HealthGPT</span>
        <ChevronDown size={16} />
      </div>
      <div className={styles.right}>
        <div className={styles.avatar}>HA</div>
      </div>
    </header>
  );
}
