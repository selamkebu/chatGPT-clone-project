import { useState } from "react";
import axios from "axios";
import styles from "./AuthForm.module.css";

// One form for both logging in and signing up
export default function AuthForm({ apiUrl, onLogin }) {
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [isSending, setIsSending] = useState(false);

  // one handler for all inputs: the input's "name" says which field changed
  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsSending(true); // prevents double clicks
    try {
      const path = isRegister ? "register" : "login";
      const res = await axios.post(`${apiUrl}/${path}`, form);
      onLogin(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not reach the server.");
      setIsSending(false);
    }
  };

  const switchMode = () => {
    setIsRegister(!isRegister);
    setError("");
  };

  return (
    <div className={styles.page}>
      <form className={styles.card} onSubmit={handleSubmit}>
        <h1 className={styles.title}>
          {isRegister ? "Create account" : "Welcome back"}
        </h1>

        {isRegister && (
          <input
            className={styles.input}
            name="name"
            placeholder="Name"
            aria-label="Name"
            autoComplete="name"
            maxLength={50}
            value={form.name}
            onChange={handleChange}
            required
          />
        )}
        <input
          className={styles.input}
          name="email"
          type="email"
          placeholder="Email"
          aria-label="Email"
          autoComplete="email"
          value={form.email}
          onChange={handleChange}
          required
        />
        <input
          className={styles.input}
          name="password"
          type="password"
          placeholder="Password"
          aria-label="Password"
          autoComplete={isRegister ? "new-password" : "current-password"}
          minLength={isRegister ? 8 : undefined}
          value={form.password}
          onChange={handleChange}
          required
        />

        {error && <p className={styles.error}>{error}</p>}

        <button type="submit" className={styles.submit} disabled={isSending}>
          {isRegister ? "Sign up" : "Log in"}
        </button>
        <button type="button" className={styles.switch} onClick={switchMode}>
          {isRegister ? "I already have an account" : "Create an account"}
        </button>
      </form>
    </div>
  );
}
