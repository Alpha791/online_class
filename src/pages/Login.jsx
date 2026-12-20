import { useState } from "react";
import {
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
} from "firebase/auth";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { auth, db } from "../firebase";
import campusBackground from "../campusBackground";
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
        // Teacher access is granted only after administrator approval.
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
      const cred = mode === "signup"
        ? await createUserWithEmailAndPassword(auth, email, pw)
        : await signInWithEmailAndPassword(auth, email, pw);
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
    <main
      className="auth-page"
      style={{ "--campus-background": `url("${campusBackground}")` }}
    >
      <section className="auth-card">
        <div className="auth-brand">✦ ONLINE CLASS</div>
        <p className="auth-eyebrow">YOUR LEARNING SPACE</p>
        <h2>{mode === "login" ? "Welcome back" : "Create your account"}</h2>
        <p className="auth-intro">
          {mode === "login" ? "Sign in to continue to your classroom." : "Choose how you will use the learning platform."}
        </p>
        <form onSubmit={handleEmail}>
          {mode === "signup" && (
            <>
              <label htmlFor="full-name">Full name</label>
              <input id="full-name" placeholder="Enter your full name" value={name} onChange={(e) => setName(e.target.value)} required />
              <label htmlFor="account-type">Register as</label>
              <select id="account-type" value={accountType} onChange={(e) => setAccountType(e.target.value)} required>
                <option value="student">Student / Learner</option>
                <option value="teacher">Teacher</option>
              </select>
              {accountType === "teacher" && (
                <p className="teacher-note">Teacher registration requires administrator approval before teaching tools are enabled.</p>
              )}
            </>
          )}
          <label htmlFor="email">Email address</label>
          <input id="email" type="email" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <label htmlFor="password">Password</label>
          <input id="password" type="password" placeholder="At least 6 characters" value={pw} onChange={(e) => setPw(e.target.value)} required minLength={6} />
          <button type="submit" className="auth-submit">{mode === "login" ? "Sign in" : "Create account"}</button>
        </form>
        <div className="auth-divider"><span>OR</span></div>
        <button className="secondary auth-google" onClick={handleGoogle}>Continue with Google</button>
        <p className="auth-switch">
          {mode === "login" ? "New to Online Class?" : "Already have an account?"}{" "}
          <a href="#" onClick={(e) => { e.preventDefault(); setMode(mode === "login" ? "signup" : "login"); setErr(""); }}>
            {mode === "login" ? "Create an account" : "Sign in"}
          </a>
        </p>
        {err && <p role="alert" className="auth-error">{err}</p>}
      </section>
      <p className="auth-footer">ONLINE CLASS · LEARN. CONNECT. GROW.</p>
    </main>
  );
}
