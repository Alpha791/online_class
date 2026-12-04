import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { collection, addDoc, getDocs, query, where } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "../firebase";

export default function CreateLesson() {
  const { id: subjectId } = useParams();
  const nav = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("text");
  const [content, setContent] = useState("");
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setErr(""); setBusy(true);
    try {
      const snap = await getDocs(query(collection(db, "lessons"), where("subjectId", "==", subjectId)));
      const order = snap.size + 1;

      let fileUrl = null;
      if (file) {
        const storageRef = ref(storage, `lessons/${subjectId}/${Date.now()}_${file.name}`);
        await uploadBytes(storageRef, file);
        fileUrl = await getDownloadURL(storageRef);
      }

      await addDoc(collection(db, "lessons"), {
        subjectId,
        title,
        description,
        type,
        content: type === "text" ? content : "",
        fileUrl,
        order,
        createdAt: new Date().toISOString(),
      });

      nav(`/subject/${subjectId}`);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ maxWidth: 600, margin: "0 auto", padding: 24 }}>
      <h2 style={{ marginBottom: 16 }}>New Lesson</h2>
      <form onSubmit={handleSubmit} style={{ background: "white", padding: 20, borderRadius: 8, display: "flex", flexDirection: "column", gap: 12 }}>
        <input placeholder="Lesson title" value={title} onChange={(e) => setTitle(e.target.value)} required />
        <input placeholder="Short description" value={description} onChange={(e) => setDescription(e.target.value)} />
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option value="text">Text content</option>
          <option value="file">File upload (PDF/image/video)</option>
        </select>
        {type === "text" && (
          <textarea placeholder="Lesson content…" rows={8} value={content} onChange={(e) => setContent(e.target.value)} />
        )}
        {type === "file" && (
          <input type="file" onChange={(e) => setFile(e.target.files[0])} />
        )}
        <div style={{ display: "flex", gap: 10 }}>
          <button type="submit" disabled={busy}>{busy ? "Saving…" : "Create lesson"}</button>
          <button type="button" className="secondary" onClick={() => nav(`/subject/${subjectId}`)}>Cancel</button>
        </div>
        {err && <p style={{ color: "#dc2626" }}>{err}</p>}
      </form>
    </div>
  );
}
