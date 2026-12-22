import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { collection, addDoc, getDocs, query, where, doc, getDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "../firebase";
import { useAuth } from "../context/AuthContext";

export default function CreateLesson() {
  const { id: subjectId } = useParams();
  const nav = useNavigate();
  const { profile } = useAuth();
  const [subject, setSubject] = useState(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("text");
  const [content, setContent] = useState("");
  const [file, setFile] = useState(null);
  const [dueDate, setDueDate] = useState("");
  const [points, setPoints] = useState("100");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    let active = true;
    getDoc(doc(db, "subjects", subjectId)).then((snap) => {
      if (!active) return;
      if (!snap.exists()) { setErr("This subject does not exist."); return; }
      const data = { id: snap.id, ...snap.data() };
      setSubject(data);
      if (profile?.role !== "admin" && !(profile?.role === "teacher" && data.teacherId === profile.uid)) {
        setErr("You do not have permission to create work for this subject.");
      }
    }).catch((e) => { if (active) setErr(e.message || "Unable to verify subject permissions."); });
    return () => { active = false; };
  }, [subjectId, profile]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!subject || (profile?.role !== "admin" && !(profile?.role === "teacher" && subject.teacherId === profile.uid))) {
      setErr("Only the assigned teacher can publish lessons or homework for this subject.");
      return;
    }
    if (type === "text" && !content.trim()) { setErr("Enter the lesson content."); return; }
    if (type === "homework" && !content.trim()) { setErr("Enter the homework instructions."); return; }
    setErr(""); setBusy(true);
    try {
      const snap = await getDocs(query(collection(db, "lessons"), where("subjectId", "==", subjectId)));
      const order = snap.size + 1;
      let fileUrl = null;
      let filePath = null;
      if (file) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        filePath = `lessons/${subjectId}/${Date.now()}_${safeName}`;
        const storageRef = ref(storage, filePath);
        await uploadBytes(storageRef, file, { contentType: file.type || "application/octet-stream" });
        fileUrl = await getDownloadURL(storageRef);
      }
      await addDoc(collection(db, "lessons"), {
        subjectId, title: title.trim(), description: description.trim(),
        type, content: content.trim(), fileUrl, filePath, order,
        points: type === "homework" ? Number(points) : null,
        dueDate: type === "homework" && dueDate ? new Date(dueDate).toISOString() : null,
        createdBy: profile.uid, createdAt: new Date().toISOString(),
      });
      nav(`/subject/${subjectId}`, { replace: true });
    } catch (e) {
      console.error("Unable to publish classroom work:", e);
      setErr(e.code === "permission-denied"
        ? "Firebase denied this action. Confirm that you are the assigned teacher and that the latest Firestore and Storage rules have been published."
        : e.message || "The work could not be saved. Please try again.");
    } finally { setBusy(false); }
  }

  return (
    <main style={{ maxWidth: 680, margin: "0 auto", padding: 24 }}>
      <button type="button" className="secondary" onClick={() => nav(`/subject/${subjectId}`)}>← Back to subject</button>
      <h2 style={{ margin: "18px 0 6px" }}>Create classroom work</h2>
      <p style={{ color: "#9aa8bd", marginBottom: 18 }}>{subject?.name || "Loading subject…"}</p>
      <form onSubmit={handleSubmit} style={{ background: "white", padding: 22, borderRadius: 14, display: "flex", flexDirection: "column", gap: 12 }}>
        <label>Work type</label>
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option value="text">Lesson / class notes</option>
          <option value="homework">Homework assignment</option>
          <option value="file">Lesson material / file</option>
        </select>
        <label>Title</label>
        <input placeholder="e.g. Introduction to Algebra" value={title} onChange={(e) => setTitle(e.target.value)} required />
        <label>Short description</label>
        <input placeholder="Optional summary" value={description} onChange={(e) => setDescription(e.target.value)} />
        <label>{type === "homework" ? "Homework instructions" : "Lesson content"}</label>
        <textarea placeholder="Write the lesson or explain what learners must do…" rows={8} value={content} onChange={(e) => setContent(e.target.value)} required={type !== "file"} />
        {type === "homework" && <>
          <label>Submission deadline</label>
          <input type="datetime-local" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          <label>Total marks</label>
          <input type="number" min="1" max="1000" value={points} onChange={(e) => setPoints(e.target.value)} required />
        </>}
        <label>Attachment (optional)</label>
        <input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.mp4,.doc,.docx" onChange={(e) => setFile(e.target.files?.[0] || null)} />
        <button type="submit" disabled={busy || !subject || !!err}>{busy ? "Publishing…" : type === "homework" ? "Publish homework" : "Publish lesson"}</button>
        {err && <p role="alert" style={{ color: "#f87171" }}>{err}</p>}
      </form>
    </main>
  );
}
