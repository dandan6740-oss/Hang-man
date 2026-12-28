import { useState } from "react";
import { useAuth } from "./AuthContext";

export default function Login() {
  const [input, setInput] = useState("");
  const { login } = useAuth();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    login(input);
  };

  return (
    <div style={styles.page}>
      <form onSubmit={handleSubmit} style={styles.card}>
        <div style={styles.row}>
          <label htmlFor="username" style={styles.label}>
            Username
          </label>
          <input
            id="username"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            style={styles.input}
            autoFocus
          />
        </div>
        <div style={styles.btnRow}>
          <button type="submit" style={styles.button}>
            Login
          </button>
        </div>
      </form>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    backgroundColor: "#d3d3d3",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: "system-ui, -apple-system, sans-serif",
  },
  card: {
    backgroundColor: "#ffffff",
    border: "2px solid #000000",
    borderRadius: "4px",
    padding: "16px 24px",
    boxShadow: "0 2px 6px rgba(0,0,0,0.1)",
  },
  row: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    marginBottom: "14px",
  },
  label: {
    fontSize: "15px",
    color: "#111",
  },
  input: {
    padding: "4px 8px",
    fontSize: "14px",
    width: "180px",
    border: "1px solid #666",
    borderRadius: "3px",
  },
  btnRow: {
    display: "flex",
    justifyContent: "center",
  },
  button: {
    padding: "6px 20px",
    fontSize: "14px",
    cursor: "pointer",
  },
};