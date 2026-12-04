import { useEffect, useState } from "react";
import { collection, getDocs, query, where, orderBy } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { Link } from "react-router-dom";

export default function Dashboard() {
  const { profile } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    async function load() {
      setLoading(true);
      let q;
      if (profile.role === "teacher") {
        q = query(collection(db, "subjects"), where("teacherId", "==", profile.uid));
      } else if (profile.role === "student" && profile.grade) {
        q = query(collection(db, "subjects"), where("grade", "==", Number(profile.grade)));
      } else {
        q = query(collection(db, "subjects"), orderBy("grade"));
      }
      const snap = await getDocs(q);
      setSubjects(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }
    load();
  }, [profile]);

  return (
    <div style={{ maxWidth: 960, margin: "0 auto", padding: 24 }}>
      <h1 style={{ marginBottom: 8 }}>Welcome, {profile?.name}</h1>
      <p style={{ color: "#666", marginBottom: 24 }}>
        {profile?.role === "student" && `Grade ${profile.grade} student`}
        {profile?.role === "teacher" && "Your subjects"}
        {profile?.role === "admin" && "All subjects"}
      </p>

      <h3 style={{ marginBottom: 12 }}>Subjects</h3>
      {loading && <p>Loading…</p>}
      {!loading && subjects.length === 0 && (
        <p style={{ color: "#999", padding: 20, background: "white", borderRadius: 8 }}>
          No subjects yet. {profile?.role === "admin" && "Create one in the Admin panel."}
        </p>
      )}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 16 }}>
        {subjects.map((s) => (
          <Link
            key={s.id}
            to={`/subject/${s.id}`}
            style={{
              background: "white",
              borderRadius: 8,
              padding: 20,
              textDecoration: "none",
              color: "inherit",
              boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
              border: "1px solid #e5e7eb",
            }}
          >
            <h4 style={{ marginBottom: 6 }}>{s.name}</h4>
            <p style={{ color: "#666", fontSize: 13 }}>Grade {s.grade}</p>
            {s.description && <p style={{ color: "#999", fontSize: 12, marginTop: 8 }}>{s.description}</p>}
          </Link>
        ))}
      </div>
    </div>
  );
}
