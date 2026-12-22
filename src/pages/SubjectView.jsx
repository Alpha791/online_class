import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { collection, getDocs, query, where, orderBy, doc, getDoc, deleteDoc, addDoc, updateDoc } from "firebase/firestore";
import { ref, uploadBytes, getBlob } from "firebase/storage";
import { db, storage } from "../firebase";
import { useAuth } from "../context/AuthContext";

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = filename || "classroom-file";
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export default function SubjectView() {
  const { id } = useParams();
  const { profile } = useAuth();
  const [subject, setSubject] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [files, setFiles] = useState({});
  const [marks, setMarks] = useState({});
  const [feedback, setFeedback] = useState({});
  const [busy, setBusy] = useState({});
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
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setLessons(rows);
      if (profile?.role === "teacher" || profile?.role === "admin") {
        const ss = await getDocs(query(collection(db, "submissions"), where("subjectId", "==", id)));
        setSubmissions(ss.docs.map((d) => ({ id: d.id, ...d.data() })));
      } else if (profile?.role === "student") {
        const ss = await getDocs(query(collection(db, "submissions"), where("subjectId", "==", id), where("studentId", "==", profile.uid)));
        setSubmissions(ss.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    } catch (e) {
      console.error("Unable to load classroom:", e);
      setError(e.code === "permission-denied"
        ? "Firebase blocked this classroom request. Check that the latest Firestore and Storage security rules are published."
        : "This classroom could not be loaded. Check your connection and try again.");
    } finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [id, profile?.uid, profile?.role]);

  async function handleDelete(lessonId) {
    if (!confirm("Delete this lesson or homework? This cannot be undone.")) return;
    try { await deleteDoc(doc(db, "lessons", lessonId)); await load(); }
    catch { setError("This item could not be deleted. Only its assigned teacher or an administrator can manage it."); }
  }

  async function submitHomework(lesson) {
    const answer = (answers[lesson.id] || "").trim();
    const file = files[lesson.id];
    if (!answer && !file) { setError("Write an answer or attach your completed work before submitting."); return; }
    setBusy((v) => ({ ...v, [lesson.id]: true })); setError("");
    try {
      let storagePath = null;
      if (file) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        storagePath = `submissions/${profile.uid}/${id}/${lesson.id}_${Date.now()}_${safeName}`;
        await uploadBytes(ref(storage, storagePath), file, { contentType: file.type || "application/octet-stream" });
      }
      const existing = submissions.find((s) => s.lessonId === lesson.id);
      const payload = {
        lessonId: lesson.id, subjectId: id, studentId: profile.uid,
        studentName: profile.name || profile.email || "Learner",
        answer, storagePath, fileName: file?.name || null,
        status: "submitted", submittedAt: new Date().toISOString(),
      };
      if (existing && existing.status !== "graded") {
        await updateDoc(doc(db, "submissions", existing.id), payload);
      } else if (!existing) {
        const created = await addDoc(collection(db, "submissions"), { ...payload, grade: null, feedback: "", gradedAt: null, gradedBy: null });
        setSubmissions((v) => [...v, { id: created.id, ...payload, grade: null, feedback: "" }]);
      } else {
        setError("This work has already been marked. Contact your teacher if a correction is required.");
        return;
      }
      await load();
      setAnswers((v) => ({ ...v, [lesson.id]: "" }));
      setFiles((v) => ({ ...v, [lesson.id]: null }));
    } catch (e) {
      console.error("Submission failed:", e);
      setError(e.code === "permission-denied" ? "Submission was blocked by Firebase security rules. Confirm the latest rules are published." : e.message || "Your work could not be submitted.");
    } finally { setBusy((v) => ({ ...v, [lesson.id]: false })); }
  }

  async function markSubmission(submission) {
    const raw = marks[submission.id] ?? submission.grade ?? "";
    const score = Number(raw);
    const assignment = lessons.find((l) => l.id === submission.lessonId);
    if (!Number.isFinite(score) || score < 0 || score > Number(assignment?.points || 100)) {
      setError(`Enter a mark between 0 and ${assignment?.points || 100}.`); return;
    }
    setBusy((v) => ({ ...v, [submission.id]: true })); setError("");
    try {
      await updateDoc(doc(db, "submissions", submission.id), {
        grade: score, feedback: (feedback[submission.id] ?? submission.feedback ?? "").trim(),
        status: "graded", gradedAt: new Date().toISOString(), gradedBy: profile.uid,
      });
      await load();
    } catch (e) {
      setError(e.code === "permission-denied" ? "Only the assigned teacher or an administrator can mark this work. Check the published Firestore rules." : "The mark could not be saved.");
    } finally { setBusy((v) => ({ ...v, [submission.id]: false })); }
  }

  async function downloadFile(path, name) {
    try { const blob = await getBlob(ref(storage, path)); saveBlob(blob, name); }
    catch (e) { setError(e.code === "storage/unauthorized" ? "You do not have permission to access this file." : "The file could not be downloaded."); }
  }

  if (loading) return <main style={{ padding: 24 }}>Loading classroom…</main>;
  if (error && !subject) return <main style={{ padding: 24 }}><p role="alert">{error}</p><button className="secondary" onClick={load}>Try again</button></main>;
  if (!subject) return <main style={{ padding: 24 }}><h2>Subject not found</h2><Link to="/">Return to dashboard</Link></main>;

  const canEdit = profile?.role === "admin" || (profile?.role === "teacher" && subject.teacherId === profile.uid);
  const homework = lessons.filter((l) => l.type === "homework");
  const ordinaryLessons = lessons.filter((l) => l.type !== "homework");

  return (
    <main style={{ maxWidth: 960, margin: "0 auto", padding: 24 }}>
      <Link to="/" style={{ fontSize: 13 }}>← Back to subjects</Link>
      <div style={{ display: "flex", alignItems: "center", gap: 16, margin: "16px 0 26px", flexWrap: "wrap" }}>
        <div><h1>{subject.name}</h1><p style={{ color: "#9aa8bd" }}>Grade {subject.grade}{subject.description ? ` · ${subject.description}` : ""}</p></div>
        {canEdit && <Link to={`/subject/${id}/new`} style={{ marginLeft: "auto" }}><button>+ Create lesson / homework</button></Link>}
      </div>
      {error && <p role="alert" style={{ background: "#4b1f2b", color: "#fecdd3", padding: 12, borderRadius: 10 }}>{error}</p>}
      <h3 style={{ marginBottom: 14 }}>Homework <span style={{ color: "#9aa8bd", fontWeight: 500 }}>({homework.length})</span></h3>
      {homework.length === 0 && <p style={{ color: "#9aa8bd", padding: 18, background: "#141e30", borderRadius: 12 }}>No homework has been assigned yet.</p>}
      {homework.map((h) => {
        const mine = submissions.find((s) => s.lessonId === h.id);
        const classSubmissions = submissions.filter((s) => s.lessonId === h.id);
        const due = h.dueDate ? new Date(h.dueDate) : null;
        return <article key={h.id} style={{ background: "#141e30", border: "1px solid #2c3c54", borderRadius: 14, padding: 20, marginBottom: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <div><h3 style={{ margin: "0 0 6px" }}>{h.title}</h3>{h.description && <p style={{ margin: 0 }}>{h.description}</p>}</div>
            {canEdit && <button className="danger" onClick={() => handleDelete(h.id)}>Delete</button>}
          </div>
          <p style={{ whiteSpace: "pre-wrap", marginTop: 14 }}>{h.content}</p>
          <p style={{ color: "#9aa8bd", fontSize: 13 }}>Total marks: {h.points || 100}{due && ` · Due: ${due.toLocaleString()}`}</p>
          {(h.filePath || h.fileUrl) && <p>{h.filePath ? <button className="secondary" onClick={() => downloadFile(h.filePath, h.title + "-attachment")}>Download assignment attachment</button> : <a href={h.fileUrl} target="_blank" rel="noreferrer">Open assignment attachment ↗</a>}</p>}
          {profile?.role === "student" && <section style={{ borderTop: "1px solid #33445e", marginTop: 16, paddingTop: 16 }}>
            <h4>Your submission</h4>
            {mine?.status === "graded" ? <p><strong>Marked: {mine.grade}/{h.points || 100}</strong><br/>{mine.feedback || "No written feedback from the teacher."}</p> : <>
              {mine && <p style={{ color: "#fbbf24" }}>Previously submitted — you may update your work until it is marked.</p>}
              <textarea rows={5} placeholder="Write your answer here…" value={answers[h.id] ?? mine?.answer ?? ""} onChange={(e) => setAnswers((v) => ({ ...v, [h.id]: e.target.value }))} />
              <input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx" onChange={(e) => setFiles((v) => ({ ...v, [h.id]: e.target.files?.[0] || null }))} />
              {mine?.storagePath && <p style={{ fontSize: 13 }}>Previous attachment: {mine.fileName || "Submitted file"}</p>}
              <button disabled={!!busy[h.id]} onClick={() => submitHomework(h)}>{busy[h.id] ? "Submitting…" : mine ? "Update submission" : "Submit homework"}</button>
            </>}
            {mine?.status === "graded" && <p style={{ color: "#86efac" }}>Your teacher has returned your result.</p>}
          </section>}
          {canEdit && <section style={{ borderTop: "1px solid #33445e", marginTop: 16, paddingTop: 16 }}>
            <h4>Learner submissions ({classSubmissions.length})</h4>
            {classSubmissions.length === 0 && <p>No learners have submitted this homework yet.</p>}
            {classSubmissions.map((s) => <div key={s.id} style={{ border: "1px solid #33445e", borderRadius: 10, padding: 14, marginTop: 10 }}>
              <strong>{s.studentName || "Learner"}</strong><p style={{ fontSize: 12, margin: "4px 0 10px" }}>Submitted: {s.submittedAt ? new Date(s.submittedAt).toLocaleString() : "—"} · {s.status || "submitted"}</p>
              <p style={{ whiteSpace: "pre-wrap" }}>{s.answer || "No written answer."}</p>
              {s.storagePath && <button className="secondary" onClick={() => downloadFile(s.storagePath, s.fileName || "learner-work")}>Download learner work</button>}
              <div style={{ display: "grid", gridTemplateColumns: "minmax(90px,140px) 1fr", gap: 10, marginTop: 12 }}>
                <input aria-label="Mark" type="number" min="0" max={h.points || 100} placeholder={`/${h.points || 100}`} value={marks[s.id] ?? s.grade ?? ""} onChange={(e) => setMarks((v) => ({ ...v, [s.id]: e.target.value }))}/>
                <input aria-label="Feedback" placeholder="Feedback for learner (optional)" value={feedback[s.id] ?? s.feedback ?? ""} onChange={(e) => setFeedback((v) => ({ ...v, [s.id]: e.target.value }))}/>
              </div>
              <button style={{ marginTop: 10 }} disabled={!!busy[s.id]} onClick={() => markSubmission(s)}>{busy[s.id] ? "Saving…" : s.status === "graded" ? "Update result" : "Save mark and return"}</button>
            </div>)}
          </section>}
        </article>;
      })}
      <h3 style={{ margin: "28px 0 14px" }}>Course lessons <span style={{ color: "#9aa8bd", fontWeight: 500 }}>({ordinaryLessons.length})</span></h3>
      {ordinaryLessons.length === 0 && <p style={{ color: "#9aa8bd", padding: 18, background: "#141e30", borderRadius: 12 }}>No lessons have been published for this subject yet.</p>}
      {ordinaryLessons.map((l) => <article key={l.id} style={{ background: "#141e30", padding: 20, borderRadius: 12, marginBottom: 12, border: "1px solid #2c3c54" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}><h4>Lesson {l.order}: {l.title}</h4>{canEdit && <button className="danger" style={{ marginLeft: "auto", padding: "7px 11px", fontSize: 12 }} onClick={() => handleDelete(l.id)}>Delete</button>}</div>
        {l.description && <p>{l.description}</p>}
        {l.content && <p style={{ whiteSpace: "pre-wrap" }}>{l.content}</p>}
        {(l.filePath || l.fileUrl) && <p>{l.filePath ? <button className="secondary" onClick={() => downloadFile(l.filePath, l.title + "-attachment")}>Download lesson attachment</button> : <a href={l.fileUrl} target="_blank" rel="noreferrer">Open lesson attachment ↗</a>}</p>}
      </article>)}
    </main>
  );
}
