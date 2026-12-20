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
  const [accountType, setAccountType] = useState("student");
  const [err, setErr] = useState("");
  const [mode, setMode] = useState("login");
  const nav = useNavigate();
  const { refreshProfile } = useAuth();

  async function ensureProfile(u, displayName, selectedType = "student") {
    const ref = doc(db, "users", u.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const profile = {
        name: displayName || u.displayName || u.email?.split("@")[0] || "New User",
        email: u.email,
        // Privileged teacher access is granted only by an administrator.
        role: "student",
        grade: 1,
        createdAt: new Date().toISOString(),
      };
      if (selectedType === "teacher") profile.requestedRole = "teacher";
      await setDoc(ref, profile);
    }
  }

  async function finishSignIn(user) {
    await ensureProfile(user, mode === "signup" ? name : "", mode === "signup" ? accountType : "student");
    await refreshProfile();
    nav("/");
  }

  async function handleEmail(e) {
    e.preventDefault();
    setErr("");
    try {
      let cred;
      if (mode === "signup") {
        cred = await createUserWithEmailAndPassword(auth, email, pw);
      } else {
        cred = await signInWithEmailAndPassword(auth, email, pw);
      }
      await finishSignIn(cred.user);
    } catch (e) {
      console.error("Sign-in/profile initialization failed:", e);
      setErr(
        e.code === "permission-denied" || e.code === "firestore/permission-denied"
          ? "Sign-in succeeded, but Firestore denied profile access. The administrator must publish the latest firebase.rules."
          : e.message || "Unable to prepare your account. Please try again."
      );
    }
  }

  async function handleGoogle() {
    setErr("");
    try {
      const cred = await signInWithPopup(auth, new GoogleAuthProvider());
      await ensureProfile(cred.user, "", accountType);
      await refreshProfile();
      nav("/");
    } catch (e) {
      console.error("Google sign-in/profile initialization failed:", e);
      setErr(
        e.code === "permission-denied" || e.code === "firestore/permission-denied"
          ? "Sign-in succeeded, but Firestore denied profile access. The administrator must publish the latest firebase.rules."
          : e.message || "Unable to prepare your account. Please try again."
      );
    }
  }

  return (
    <div style={{ maxWidth: 380, margin: "60px auto", background: "white", padding: 32, borderRadius: 10, boxShadow: "0 2px 10px rgba(0,0,0,0.06)" }}>
      <h2 style={{ marginBottom: 20 }}>{mode === "login" ? "Sign in" : "Create account"}</h2>
      <form onSubmit={handleEmail} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {mode === "signup" && (
          <>
            <input placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} required />
            <label htmlFor="account-type">I want to register as</label>
            <select id="account-type" value={accountType} onChange={(e) => setAccountType(e.target.value)} required>
              <option value="student">Student / Learner</option>
              <option value="teacher">Teacher</option>
            </select>
            {accountType === "teacher" && (
              <p style={{ fontSize: 13, color: "#92400e", margin: 0 }}>
                Teacher registration requires administrator approval before teaching tools are enabled.
              </p>
            )}
          </>
        )}
        <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input type="password" placeholder="Password (6+ chars)" value={pw} onChange={(e) => setPw(e.target.value)} required />
        <button type="submit">{mode === "login" ? "Sign in" : "Create account"}</button>
      </form>
      <button className="secondary" onClick={handleGoogle} style={{ width: "100%", marginTop: 10 }}>
        Continue with Google
      </button>
      <p style={{ marginTop: 16, fontSize: 13, textAlign: "center" }}>
        {mode === "login" ? "No account?" : "Have an account?"}{" "}
        <a href="#" onClick={(e) => { e.preventDefault(); setMode(mode === "login" ? "signup" : "login"); setErr(""); }}>
          {mode === "login" ? "Sign up" : "Sign in"}
        </a>
      </p>
      {err && <p role="alert" style={{ color: "#dc2626", marginTop: 10, fontSize: 13 }}>{err}</p>}
    </div>
  );
}
