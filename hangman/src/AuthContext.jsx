import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [username, setUsername] = useState(() => {
    return localStorage.getItem("hangman_username") || "";
  });

  const login = (name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    localStorage.setItem("hangman_username", trimmed);
    setUsername(trimmed);
  };

  const logout = () => {
    localStorage.removeItem("hangman_username");
    setUsername("");
  };

  return (
    <AuthContext.Provider value={{ username, isLoggedIn: Boolean(username), login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}