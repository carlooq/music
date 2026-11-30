import { collection, doc, limit, onSnapshot, orderBy, query, runTransaction } from "firebase/firestore";
import { auth, db } from "../firebase-config.js";

const field = "advent2026PairsBestMoves";
export const currentPlayer = () => auth.currentUser?.uid;

export function watchScores(onRows, onError) {
  const top = query(collection(db, "userStats"), orderBy(field, "asc"), limit(20));
  return onSnapshot(top, snap => onRows(snap.docs.map(row => ({
    name: row.get("username") || "Gracz", moves: row.get(field), uid: row.id
  }))), onError);
}

export async function saveScore(uid, moves) {
  if (!uid || currentPlayer() !== uid) throw new Error("account changed");
  const ref = doc(db, "userStats", uid);
  return runTransaction(db, async tx => {
    const snap = await tx.get(ref);
    const previous = snap.get(field);
    if (Number.isInteger(previous) && previous <= moves) return previous;
    if (!snap.exists()) throw new Error("missing player profile");
    tx.update(ref, { [field]: moves });
    return moves;
  });
}
