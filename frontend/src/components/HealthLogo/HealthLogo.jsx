import { HeartPulse } from "lucide-react";
import styles from "./HealthLogo.module.css";

// The brand mark: heart-pulse icon in a rounded square, plus the name
export default function HealthLogo() {
  return (
    <div className={styles.logo}>
      <span className={styles.iconBox}>
        <HeartPulse size={20} />
      </span>
      <span className={styles.name}>HealthGPT</span>
    </div>
  );
}
