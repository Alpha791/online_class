import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { collection, getDocs, query, where, orderBy, doc, getDoc, deleteDoc } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";

export default function SubjectView() {
  const { id } = useParams();
  const { profile } = useAuth();
  const nav = useNavigate();
  const [subject, setSubject] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const s = await getDoc(doc(db, "subjects", id));
    setSubject(s.exists() ? { id: s.id, ...s.data() } : null);
    const q = query(collection(db, "lessons"), where("subjectId", "==", id), orderBy("order"));
    const snap = await getDocs(q);
    setLessons(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    setLoading(false);
  }

  useEffect(() => { load(); }, [id]);

  async function handleDelete(lessonId) {
    if (!confirm("Delete this lesson?")) return;
    await deleteDoc(doc(db, "lessons", lessonId));
    load();
  }

  if (loading) return <div style={{ padding: 24 }}>Loading…</div>;
  if (!subject) return <div style={{ padding: 24 }}>Subject not found.</div>;

  const canEdit = profile?.role === "admin" || profile?.role === "teacher";

  return (
    <div style={{ maxWidth: 960, margin: "0 auto", padding: 24 }}>
      <Link to="/" style={{ fontSize: 13 }}>← Back</Link>
      <div style={{ display: "flex", alignItems: "center", margin: "12px 0 24px" }}>
        <div>
          <h1>{subject.name}</h1>
          <p style={{ color: "#666" }}>Grade {subject.grade} {subject.description && `— ${subject.description}`}</p>
        </div>
        {canEdit && (
          <Link to={`/subject/${id}/new`} style={{ marginLeft: "auto" }}>
            <button>+ New lesson</button>
          </Link>
        )}
      </div>

      {lessons.length === 0 && <p style={{ color: "#999" }}>No lessons yet.</p>}
      {lessons.map((l) => (
        <div key={l.id} style={{ background: "white", padding: 16, borderRadius: 8, marginBottom: 10, border: "1px solid #e5e7eb" }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <h4>Lesson {l.order}: {l.title}</h4>
            {canEdit && (
              <button className="danger" style={{ marginLeft: "auto", padding: "4px 10px", fontSize: 12 }} onClick={() => handleDelete(l.id)}>
                Delete
              </button>
            )}
          </div>
          {l.description && <p style={{ color: "#666", fontSize: 14, margin: "6px 0" }}>{l.description}</p>}
          {l.type === "text" && <p style={{ fontSize: 14, whiteSpace: "pre-wrap", marginTop: 8 }}>{l.content}</p>}
          {l.fileUrl && (
            <p style={{ marginTop: 8 }}>
              <a href={l.fileUrl} target="_blank" rel="noreferrer">📎 Open attachment</a>
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
