import { HashRouter, Routes, Route, Navigate, Link, useLocation } from "react-router-dom";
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
    <nav>
      <strong>✦ Online Class</strong>
      <Link to="/">Dashboard</Link>
      {profile.role === "admin" && <Link to="/admin">Administration</Link>}
      <span style={{ marginLeft: "auto", color: "#9aa8bd" }}>
        {profile.name || "Account"} · {profile.role}
      </span>
      <button className="secondary" onClick={() => signOut(auth)}>Sign out</button>
    </nav>
  );
}

function Protected({ children }) {
  const { user, profile, loading } = useAuth();
  if (loading) return <div className="loading-screen">Loading your learning space…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (!profile) {
    return (
      <main className="profile-error">
        <h2>Account profile unavailable</h2>
        <p>Your account is signed in, but its learner profile could not be loaded. Check your connection or contact the school administrator.</p>
        <button className="secondary" onClick={() => signOut(auth)}>Sign out</button>
      </main>
    );
  }
  return children;
}

function AdminOnly({ children }) {
  const { profile } = useAuth();
  return profile?.role === "admin" ? children : <Navigate to="/" replace />;
}

function AppRoutes() {
  const { user } = useAuth();
  const location = useLocation();
  const isClassArea = Boolean(user) && location.pathname !== "/login";
  return (
    <div className={isClassArea ? "class-app" : "public-app"}>
      <Nav />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Protected><Dashboard /></Protected>} />
        <Route path="/subject/:id" element={<Protected><SubjectView /></Protected>} />
        <Route path="/subject/:id/new" element={<Protected><CreateLesson /></Protected>} />
        <Route path="/admin" element={<Protected><AdminOnly><Admin /></AdminOnly></Protected>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <AppRoutes />
    </HashRouter>
  );
}
