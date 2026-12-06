import { useState } from "react";
import {
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
} from "firebase/auth";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { auth, db } from "../firebase";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [mode, setMode] = useState("login");
  const nav = useNavigate();
  const { refreshProfile } = useAuth();

  async function ensureProfile(u, displayName) {
    const ref = doc(db, "users", u.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        name: displayName || u.displayName || "New User",
        email: u.email,
        role: "student",
        grade: 1,
        createdAt: new Date().toISOString(),
      });
    }
  }

  async function handleEmail(e) {
    e.preventDefault();
    setErr("");
    try {
      if (mode === "signup") {
        const cred = await createUserWithEmailAndPassword(auth, email, pw);
        await ensureProfile(cred.user, name);
        await refreshProfile();
      } else {
        await signInWithEmailAndPassword(auth, email, pw);
      }
      nav("/");
    } catch (e) {
      setErr(e.message);
    }
  }

  async function handleGoogle() {
    setErr("");
    try {
      const cred = await signInWithPopup(auth, new GoogleAuthProvider());
      await ensureProfile(cred.user);
      await refreshProfile();
      nav("/");
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <div style={{ maxWidth: 380, margin: "60px auto", background: "white", padding: 32, borderRadius: 10, boxShadow: "0 2px 10px rgba(0,0,0,0.06)" }}>
      <h2 style={{ marginBottom: 20 }}>{mode === "login" ? "Sign in" : "Create account"}</h2>
      <form onSubmit={handleEmail} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {mode === "signup" && (
          <input placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} required />
        )}
        <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input type="password" placeholder="Password (6+ chars)" value={pw} onChange={(e) => setPw(e.target.value)} required />
        <button type="submit">{mode === "login" ? "Sign in" : "Sign up"}</button>
      </form>
      <button className="secondary" onClick={handleGoogle} style={{ width: "100%", marginTop: 10 }}>
        Continue with Google
      </button>
      <p style={{ marginTop: 16, fontSize: 13, textAlign: "center" }}>
        {mode === "login" ? "No account?" : "Have an account?"}{" "}
        <a href="#" onClick={(e) => { e.preventDefault(); setMode(mode === "login" ? "signup" : "login"); }}>
          {mode === "login" ? "Sign up" : "Sign in"}
        </a>
      </p>
      {err && <p style={{ color: "#dc2626", marginTop: 10, fontSize: 13 }}>{err}</p>}
    </div>
  );
}
