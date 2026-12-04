import { useEffect, useState } from "react";
import { collection, getDocs, doc, updateDoc, addDoc, deleteDoc } from "firebase/firestore";
import { db } from "../firebase";

export default function Admin() {
  const [users, setUsers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [name, setName] = useState("");
  const [grade, setGrade] = useState(1);
  const [teacherId, setTeacherId] = useState("");
  const [desc, setDesc] = useState("");

  async function loadAll() {
    const u = await getDocs(collection(db, "users"));
    setUsers(u.docs.map((d) => ({ id: d.id, ...d.data() })));
    const s = await getDocs(collection(db, "subjects"));
    setSubjects(s.docs.map((d) => ({ id: d.id, ...d.data() })));
  }

  useEffect(() => { loadAll(); }, []);

  async function changeRole(uid, role) {
    await updateDoc(doc(db, "users", uid), { role });
    loadAll();
  }

  async function changeGrade(uid, g) {
    await updateDoc(doc(db, "users", uid), { grade: Number(g) });
    loadAll();
  }

  async function createSubject(e) {
    e.preventDefault();
    await addDoc(collection(db, "subjects"), {
      name, grade: Number(grade), teacherId: teacherId || null,
      description: desc, createdAt: new Date().toISOString(),
    });
    setName(""); setDesc(""); setTeacherId("");
    loadAll();
  }

  async function deleteSubject(id) {
    if (!confirm("Delete this subject?")) return;
    await deleteDoc(doc(db, "subjects", id));
    loadAll();
  }

  const teachers = users.filter((u) => u.role === "teacher");

  return (
    <div style={{ maxWidth: 1000, margin: "0 auto", padding: 24 }}>
      <h1 style={{ marginBottom: 20 }}>Admin Panel</h1>

      <h3 style={{ marginBottom: 10 }}>Create Subject</h3>
      <form onSubmit={createSubject} style={{ background: "white", padding: 16, borderRadius: 8, marginBottom: 30, display: "flex", gap: 10, flexWrap: "wrap" }}>
        <input placeholder="Subject name" value={name} onChange={(e) => setName(e.target.value)} required />
        <select value={grade} onChange={(e) => setGrade(e.target.value)}>
          {[1,2,3,4,5,6].map((g) => <option key={g} value={g}>Grade {g}</option>)}
        </select>
        <select value={teacherId} onChange={(e) => setTeacherId(e.target.value)}>
          <option value="">No teacher</option>
          {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <input placeholder="Description (optional)" value={desc} onChange={(e) => setDesc(e.target.value)} />
        <button type="submit">Create</button>
      </form>

      <h3 style={{ marginBottom: 10 }}>Subjects ({subjects.length})</h3>
      <table style={{ marginBottom: 30 }}>
        <thead><tr><th>Name</th><th>Grade</th><th>Teacher</th><th></th></tr></thead>
        <tbody>
          {subjects.map((s) => (
            <tr key={s.id}>
              <td>{s.name}</td>
              <td>{s.grade}</td>
              <td>{users.find((u) => u.id === s.teacherId)?.name || "—"}</td>
              <td><button className="danger" style={{ padding: "4px 8px", fontSize: 12 }} onClick={() => deleteSubject(s.id)}>Delete</button></td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3 style={{ marginBottom: 10 }}>Users ({users.length})</h3>
      <table>
        <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Grade</th></tr></thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <td>{u.name}</td>
              <td>{u.email}</td>
              <td>
                <select value={u.role} onChange={(e) => changeRole(u.id, e.target.value)}>
                  {["admin", "teacher", "student", "parent"].map((r) => <option key={r}>{r}</option>)}
                </select>
              </td>
              <td>
                {u.role === "student" ? (
                  <select value={u.grade || 1} onChange={(e) => changeGrade(u.id, e.target.value)}>
                    {[1,2,3,4,5,6].map((g) => <option key={g}>{g}</option>)}
                  </select>
                ) : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
