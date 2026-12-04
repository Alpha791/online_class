import { HashRouter, Routes, Route, Navigate, Link } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { signOut } from "firebase/auth";
import { auth } from "./firebase";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import SubjectView from "./pages/SubjectView";
import Admin from "./pages/Admin";
import CreateLesson from "./pages/CreateLesson";

function Nav() {
  const { profile } = useAuth();
  if (!profile) return null;
  return (
    <nav style={{ background: "white", borderBottom: "1px solid #e5e7eb", padding: "12px 24px", display: "flex", gap: 20, alignItems: "center" }}>
      <strong>🏫 School Platform</strong>
      <Link to="/">Dashboard</Link>
      {profile.role === "admin" && <Link to="/admin">Admin</Link>}
      <span style={{ marginLeft: "auto", color: "#666" }}>
        {profile.name} ({profile.role})
      </span>
      <button className="secondary" onClick={() => signOut(auth)}>Sign out</button>
    </nav>
  );
}

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div style={{ padding: 40 }}>Loading…</div>;
  return user ? children : <Navigate to="/login" replace />;
}

function AdminOnly({ children }) {
  const { profile } = useAuth();
  if (!profile) return null;
  return profile.role === "admin" ? children : <Navigate to="/" replace />;
}

export default function App() {
  return (
    <HashRouter>
      <Nav />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Protected><Dashboard /></Protected>} />
        <Route path="/subject/:id" element={<Protected><SubjectView /></Protected>} />
        <Route path="/subject/:id/new" element={<Protected><CreateLesson /></Protected>} />
        <Route path="/admin" element={<Protected><AdminOnly><Admin /></AdminOnly></Protected>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}
