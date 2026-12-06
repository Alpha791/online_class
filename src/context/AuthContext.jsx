import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../firebase";

const Ctx = createContext();
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  async function refreshProfile() {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      setProfile(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const snapshot = await getDoc(doc(db, "users", currentUser.uid));
      setProfile(snapshot.exists() ? { uid: currentUser.uid, ...snapshot.data() } : null);
    } catch (error) {
      console.error("Unable to load the signed-in user's profile:", error);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!active) return;

      setUser(currentUser);
      setLoading(true);

      if (!currentUser) {
        setProfile(null);
        setLoading(false);
        return;
      }

      try {
        const snapshot = await getDoc(doc(db, "users", currentUser.uid));
        if (!active) return;
        setProfile(snapshot.exists() ? { uid: currentUser.uid, ...snapshot.data() } : null);
      } catch (error) {
        console.error("Unable to load the signed-in user's profile:", error);
        if (active) setProfile(null);
      } finally {
        if (active) setLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return (
    <Ctx.Provider value={{ user, profile, loading, refreshProfile }}>
      {children}
    </Ctx.Provider>
  );
}
