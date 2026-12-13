import { useEffect, useState } from "react";
import { collection, getDocs, query, where, orderBy } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { Link } from "react-router-dom";

export default function Dashboard() {
  const { profile } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      if (!profile) return;
      setLoading(true); setError("");
      try {
        let q;
        if (profile.role === "teacher") {
          q = query(collection(db, "subjects"), where("teacherId", "==", profile.uid));
        } else if (profile.role === "student" && profile.grade) {
          q = query(collection(db, "subjects"), where("grade", "==", Number(profile.grade)));
        } else {
          q = query(collection(db, "subjects"), orderBy("grade"));
        }
        const snap = await getDocs(q);
        if (active) setSubjects(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      } catch (e) {
        console.error("Unable to load subjects:", e);
        if (active) setError("We couldn't load your subjects. Check your connection and Firebase permissions, then try again.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [profile]);

  return (
    <main style={{ maxWidth: 960, margin: "0 auto", padding: 24 }}>
      <p style={{ color: "#3157d5", fontWeight: 700, fontSize: 13, textTransform: "uppercase", letterSpacing: ".12em" }}>Your learning space</p>
      <h1 style={{ marginBottom: 8 }}>Welcome, {profile?.name || "Learner"}</h1>
      <p style={{ color: "#68758b", marginBottom: 28 }}>
        {profile?.role === "student" && `Grade ${profile.grade} student`}
        {profile?.role === "teacher" && "Your teaching subjects"}
        {profile?.role === "admin" && "School overview · all subjects"}
      </p>
      <h3 style={{ marginBottom: 14 }}>Subjects</h3>
      {loading && <p role="status">Loading subjects…</p>}
      {error && <div role="alert" style={{ background: "#fff1f2", color: "#a11b31", padding: 16, borderRadius: 12, marginBottom: 16 }}>{error}</div>}
      {!loading && !error && subjects.length === 0 && (
        <p style={{ color: "#68758b", padding: 22, background: "white", border: "1px solid #e5eaf2", borderRadius: 14 }}>
          No subjects are available yet. {profile?.role === "admin" && "Open Administration to create the first subject."}
        </p>
      )}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 16 }}>
        {subjects.map((s) => (
          <Link key={s.id} to={`/subject/${s.id}`} style={{ background: "white", borderRadius: 8, padding: 20, textDecoration: "none", color: "inherit", border: "1px solid #e5e7eb" }}>
            <h4 style={{ marginBottom: 6 }}>{s.name}</h4>
            <p style={{ color: "#68758b", fontSize: 13 }}>Grade {s.grade}</p>
            {s.description && <p style={{ color: "#68758b", fontSize: 13, marginTop: 8 }}>{s.description}</p>}
            <p style={{ color: "#3157d5", fontWeight: 700, fontSize: 13, marginTop: 16 }}>Open subject →</p>
          </Link>
        ))}
      </div>
    </main>
  );
}
