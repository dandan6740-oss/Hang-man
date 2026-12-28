import { AuthProvider, useAuth } from "./AuthContext";
import Login from "./Login";
import Hangman from "./Hangman";

function AppContent() {
  const { isLoggedIn } = useAuth();
  return isLoggedIn ? <Hangman /> : <Login />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}