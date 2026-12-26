import { HeartPulse } from "lucide-react";
import styles from "./WelcomeScreen.module.css";

// Shown in the chat area when a conversation has no messages yet
export default function WelcomeScreen() {
  return (
    <div className={styles.welcome}>
      <span className={styles.iconBox}>
        <HeartPulse size={40} />
      </span>
      <h1 className={styles.heading}>How can I help you today?</h1>
      <p className={styles.subtitle}>Your AI health assistant.</p>
    </div>
  );
}
