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
        name: displayName || u.displayName || u.email?.split("@")[0] || "New User",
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
      let cred;
      if (mode === "signup") {
        cred = await createUserWithEmailAndPassword(auth, email, pw);
        await ensureProfile(cred.user, name);
      } else {
        cred = await signInWithEmailAndPassword(auth, email, pw);
        // Older accounts may exist in Authentication without a matching
        // Firestore users/{uid} profile. Create the default learner profile.
        await ensureProfile(cred.user);
      }
      await refreshProfile();
      nav("/");
    } catch (e) {
      console.error("Sign-in/profile initialization failed:", e);
      setErr(
        e.code === "permission-denied" || e.code === "firestore/permission-denied"
          ? "Your account signed in, but Firestore denied access to its learner profile. Publish the repository's firebase.rules in Firebase Console, then try again."
          : e.message || "Unable to prepare your learner profile. Please try again."
      );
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
      console.error("Google sign-in/profile initialization failed:", e);
      setErr(
        e.code === "permission-denied" || e.code === "firestore/permission-denied"
          ? "Your account signed in, but Firestore denied access to its learner profile. Publish the repository's firebase.rules in Firebase Console, then try again."
          : e.message || "Unable to prepare your learner profile. Please try again."
      );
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
      {err && <p role="alert" style={{ color: "#dc2626", marginTop: 10, fontSize: 13 }}>{err}</p>}
    </div>
  );
}
