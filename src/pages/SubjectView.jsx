import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { collection, getDocs, query, where, orderBy, doc, getDoc, deleteDoc } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";

export default function SubjectView() {
  const { id } = useParams();
  const { profile } = useAuth();
  const [subject, setSubject] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true); setError("");
    try {
      const s = await getDoc(doc(db, "subjects", id));
      if (!s.exists()) { setSubject(null); setLessons([]); return; }
      setSubject({ id: s.id, ...s.data() });
      const q = query(collection(db, "lessons"), where("subjectId", "==", id), orderBy("order"));
      const snap = await getDocs(q);
      setLessons(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (e) {
      console.error("Unable to load subject:", e);
      setError("This subject could not be loaded. Check your connection and database permissions.");
    } finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [id]);

  async function handleDelete(lessonId) {
    if (!confirm("Delete this lesson? This cannot be undone.")) return;
    try {
      await deleteDoc(doc(db, "lessons", lessonId));
      await load();
    } catch (e) {
      setError("The lesson could not be deleted. Check that you have permission to manage this subject.");
    }
  }

  if (loading) return <main style={{ padding: 24 }}>Loading subject…</main>;
  if (error) return <main style={{ maxWidth: 900, margin: "0 auto", padding: 24 }}><p role="alert" style={{ color: "#a11b31" }}>{error}</p><button className="secondary" onClick={load}>Try again</button></main>;
  if (!subject) return <main style={{ padding: 24 }}><h2>Subject not found</h2><Link to="/">Return to dashboard</Link></main>;

  const canEdit = profile?.role === "admin" || (profile?.role === "teacher" && subject.teacherId === profile.uid);

  return (
    <main style={{ maxWidth: 960, margin: "0 auto", padding: 24 }}>
      <Link to="/" style={{ fontSize: 13 }}>← Back to subjects</Link>
      <div style={{ display: "flex", alignItems: "center", margin: "16px 0 26px" }}>
        <div>
          <h1>{subject.name}</h1>
          <p style={{ color: "#68758b" }}>Grade {subject.grade}{subject.description ? ` · ${subject.description}` : ""}</p>
        </div>
        {canEdit && <Link to={`/subject/${id}/new`} style={{ marginLeft: "auto" }}><button>+ Add lesson</button></Link>}
      </div>
      <h3 style={{ marginBottom: 14 }}>Course lessons <span style={{ color: "#68758b", fontWeight: 500 }}>({lessons.length})</span></h3>
      {lessons.length === 0 && <p style={{ color: "#68758b", background: "white", padding: 20, borderRadius: 12 }}>No lessons have been published for this subject yet.</p>}
      {lessons.map((l) => (
        <article key={l.id} style={{ background: "white", padding: 20, borderRadius: 8, marginBottom: 12, border: "1px solid #e5e7eb" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <h4>Lesson {l.order}: {l.title}</h4>
            {canEdit && <button className="danger" style={{ marginLeft: "auto", padding: "7px 11px", fontSize: 12 }} onClick={() => handleDelete(l.id)}>Delete</button>}
          </div>
          {l.description && <p style={{ color: "#68758b", fontSize: 14, margin: "8px 0" }}>{l.description}</p>}
          {l.type === "text" && <p style={{ fontSize: 14, whiteSpace: "pre-wrap", marginTop: 12 }}>{l.content}</p>}
          {l.fileUrl && <p style={{ marginTop: 12 }}><a href={l.fileUrl} target="_blank" rel="noreferrer">📎 Open lesson attachment</a></p>}
        </article>
      ))}
    </main>
  );
}
