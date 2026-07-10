import { useState } from "react";
import { session } from "./api.js";
import Login from "./Login.jsx";
import Dashboard from "./Dashboard.jsx";

export default function App() {
  const [authed, setAuthed] = useState(!!session.token);

  function logout() {
    session.clear();
    setAuthed(false);
  }

  return authed ? <Dashboard onLogout={logout} /> : <Login onLoggedIn={() => setAuthed(true)} />;
}
