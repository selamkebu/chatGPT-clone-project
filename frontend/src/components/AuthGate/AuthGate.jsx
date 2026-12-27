import { useState, useEffect } from "react";
import axios from "axios";
import App from "../../App";
import AuthForm from "../AuthForm/AuthForm";
import { getToken, saveToken, logout } from "../../utils/auth";
import styles from "./AuthGate.module.css";

const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:4000"}/api/auth`;

// Decides what to show: the login form or the chat app
export default function AuthGate() {
  const [user, setUser] = useState(null);
  const [isChecking, setIsChecking] = useState(() => Boolean(getToken()));

  useEffect(() => {
    // logout() fires this event, from the button or an expired token
    const handleLogout = () => setUser(null);
    window.addEventListener("logout", handleLogout);

    // still logged in from last time?
    if (getToken()) {
      axios
        .get(`${API_URL}/me`)
        .then((res) => setUser(res.data.data))
        .catch((error) => console.error("Session check failed:", error))
        .finally(() => setIsChecking(false));
    }

    return () => window.removeEventListener("logout", handleLogout);
  }, []);

  const handleLogin = ({ user, token }) => {
    saveToken(token);
    setUser(user);
  };

  if (isChecking) return <p className={styles.loading}>Loading...</p>;
  if (!user) return <AuthForm apiUrl={API_URL} onLogin={handleLogin} />;

  // App is removed on logout, so the next user never sees old messages
  return <App user={user} onLogout={logout} />;
}
