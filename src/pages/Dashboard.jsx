import { useEffect, useState } from "react";
import { collection, getDocs, query, where, orderBy, addDoc } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { Link } from "react-router-dom";

export default function Dashboard() {
  const { profile } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [grade, setGrade] = useState("1");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  async function loadSubjects() {
    if (!profile) return;
    setLoading(true);
    setError("");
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
      setSubjects(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (e) {
      console.error("Unable to load subjects:", e);
      setError("We couldn't load your subjects. Check your connection and Firebase permissions, then try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadSubjects(); }, [profile?.uid, profile?.role, profile?.grade]);

  async function createSubject(e) {
    e.preventDefault();
    if (profile?.role !== "teacher" || !name.trim()) return;
    setCreating(true);
    setError("");
    try {
      await addDoc(collection(db, "subjects"), {
        name: name.trim(),
        grade: Number(grade),
        teacherId: profile.uid,
        description: description.trim(),
        createdAt: new Date().toISOString(),
      });
      setName("");
      setDescription("");
      await loadSubjects();
    } catch (e) {
      console.error("Unable to create classroom:", e);
      setError(e.code === "permission-denied"
        ? "Firebase blocked classroom creation. Publish the updated Firestore rules, then try again."
        : e.message || "The classroom could not be created.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <main style={{ maxWidth: 960, margin: "0 auto", padding: 24 }}>
      <p style={{ color: "#3157d5", fontWeight: 700, fontSize: 13, textTransform: "uppercase", letterSpacing: ".12em" }}>Your learning space</p>
      <h1 style={{ marginBottom: 8 }}>Welcome, {profile?.name || "Learner"}</h1>
      <p style={{ color: "#68758b", marginBottom: 28 }}>
        {profile?.role === "student" && `Grade ${profile.grade} student`}
        {profile?.role === "teacher" && "Your teaching classrooms"}
        {profile?.role === "admin" && "School overview · all subjects"}
      </p>

      {profile?.role === "teacher" && (
        <section style={{ background: "#141e30", border: "1px solid #2c3c54", borderRadius: 14, padding: 20, marginBottom: 26 }}>
          <h2 style={{ marginTop: 0 }}>Create a classroom</h2>
          <p style={{ color: "#9aa8bd" }}>Create a subject space, then publish lessons and homework from inside it.</p>
          <form onSubmit={createSubject} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
            <input aria-label="Classroom or subject name" placeholder="Subject / classroom name" value={name} onChange={(e) => setName(e.target.value)} required />
            <select aria-label="Learner grade" value={grade} onChange={(e) => setGrade(e.target.value)}>
              {[1,2,3,4,5,6].map((g) => <option key={g} value={g}>Grade {g}</option>)}
            </select>
            <input aria-label="Classroom description" placeholder="Description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} />
            <button type="submit" disabled={creating}>{creating ? "Creating…" : "Create classroom"}</button>
          </form>
        </section>
      )}

      <h3 style={{ marginBottom: 14 }}> {profile?.role === "teacher" ? "Your classrooms" : "Subjects"} </h3>
      {loading && <p role="status">Loading subjects…</p>}
      {error && <div role="alert" style={{ background: "#4b1f2b", color: "#fecdd3", padding: 16, borderRadius: 12, marginBottom: 16 }}>{error}</div>}
      {!loading && !error && subjects.length === 0 && (
        <p style={{ color: "#9aa8bd", padding: 22, background: "#141e30", border: "1px solid #2c3c54", borderRadius: 14 }}>
          {profile?.role === "teacher" ? "You have not created a classroom yet. Use the form above to create your first one." : "No subjects are available for your grade yet."}
        </p>
      )}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 16 }}>
        {subjects.map((s) => (
          <Link key={s.id} to={`/subject/${s.id}`} style={{ background: "#141e30", borderRadius: 12, padding: 20, textDecoration: "none", color: "inherit", border: "1px solid #2c3c54" }}>
            <h4 style={{ marginBottom: 6 }}>{s.name}</h4>
            <p style={{ color: "#9aa8bd", fontSize: 13 }}>Grade {s.grade}</p>
            {s.description && <p style={{ color: "#9aa8bd", fontSize: 13, marginTop: 8 }}>{s.description}</p>}
            <p style={{ color: "#93b4ff", fontWeight: 700, fontSize: 13, marginTop: 16 }}>Open classroom →</p>
          </Link>
        ))}
      </div>
    </main>
  );
}
