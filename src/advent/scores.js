import { collection, doc, limit, onSnapshot, orderBy, query, runTransaction } from "firebase/firestore";
import { auth, db } from "../firebase-config.js";

const field = "advent2026LivePairsBestMoves";
export const currentPlayer = () => auth.currentUser?.uid;

function watchBest(key, direction, onRows, onError) {
  const top = query(collection(db, "userStats"), orderBy(key, direction), limit(20));
  return onSnapshot(top, snap => onRows(snap.docs.map(row => ({
    name: row.get("username") || "Gracz", score: row.get(key), uid: row.id
  }))), onError);
}

async function saveBest(uid, score, key, better) {
  if (!uid || currentPlayer() !== uid) throw new Error("account changed");
  const ref = doc(db, "userStats", uid);
  return runTransaction(db, async tx => {
    const snap = await tx.get(ref);
    const previous = snap.get(key);
    if (Number.isInteger(previous) && !better(score, previous)) return previous;
    if (!snap.exists()) throw new Error("missing player profile");
    tx.update(ref, { [key]: score });
    return score;
  });
}

export function watchScores(onRows, onError) {
  return watchBest(field, "asc", rows => onRows(rows.map(r => ({...r, moves:r.score}))), onError);
}
export const saveScore = (uid, moves) => saveBest(uid, moves, field, (a,b) => a < b);
const flight = "advent2026LiveSantaBest";
export const watchFlights = (onRows, onError) => watchBest(flight, "desc", onRows, onError);
export const saveFlight = (uid, points) => saveBest(uid, points, flight, (a,b) => a > b);

const tower = "advent2026LiveGiftTowerBest";
export const watchTowers = (onRows, onError) => watchBest(tower, "desc", onRows, onError);
export const saveTower = (uid, levels) => saveBest(uid, levels, tower, (a,b) => a > b);

const jumpField = test => test ? "advent2026TestSkiHalfMeters" : "advent2026LiveSkiHalfMeters";
export const watchJumps = (test,onRows,onError) => watchBest(jumpField(test),"desc",onRows,onError);
export const saveJump = (uid,halfMeters,test) => saveBest(uid,halfMeters,jumpField(test),(a,b)=>a>b);

const tilesField = test => test ? "advent2026Test2048" : "advent2026Live2048";
export const watchTiles = (test,onRows,onError) => watchBest(tilesField(test),"desc",onRows,onError);
export const saveTiles = (uid,points,test) => saveBest(uid,points,tilesField(test),(a,b)=>a>b);

const ninjaField = test => test ? "advent2026TestNinja" : "advent2026LiveNinja";
export const watchNinja = (test,rows,error) => watchBest(ninjaField(test),"desc",rows,error);
export const saveNinja = (uid,points,test) => saveBest(uid,points,ninjaField(test),(a,b)=>a>b);

const invadersField = test => test ? "advent2026TestInvaders" : "advent2026LiveInvaders";
export const watchInvaders = (test,rows,error) => watchBest(invadersField(test),"desc",rows,error);
export const saveInvaders = (uid,points,test) => saveBest(uid,points,invadersField(test),(a,b)=>a>b);

const pianoField = (test, song) => `advent2026${test ? "Test" : "Live"}Piano_${song}`;
export const watchPiano = (test,song,rows,error) => watchBest(pianoField(test,song),"desc",rows,error);

export function savePiano(uid,points,test,song) {
  if (!uid || currentPlayer() !== uid) throw new Error("account changed");
  const ref = doc(db,"userStats",uid);
  const key = pianoField(test,song), sum = pianoField(test,"total");
  return runTransaction(db, async tx => {
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error("missing player profile");
    const previous = snap.get(key) ?? 0;
    if (points > previous) {
      tx.update(ref,{[key]:points, [sum]:(snap.get(sum) ?? 0) + points - previous});
    }
    return Math.max(previous,points);
  });
}

const workshopField = test => test ? "advent2026TestWorkshop" : "advent2026LiveWorkshop";
export const watchWorkshop = (test,rows,error) => watchBest(workshopField(test),"desc",rows,error);
export const saveWorkshop = (uid,points,test) => saveBest(uid,points,workshopField(test),(a,b)=>a>b);

const polarField = test => test ? "advent2026TestPolar" : "advent2026LivePolar";
export const watchPolar = (test,rows,error) => watchBest(polarField(test),"desc",rows,error);
export const savePolar = (uid,points,test) => saveBest(uid,points,polarField(test),(a,b)=>a>b);

const iceField = test => test ? "advent2026TestRicochet" : "advent2026LiveRicochet";
export const watchIce = (test,rows,error) => watchBest(iceField(test),"desc",rows,error);
export const saveIce = (uid,points,test) => saveBest(uid,points,iceField(test),(a,b)=>a>b);

const bellsField = test => test ? "advent2026TestBells" : "advent2026LiveBells";
export const watchBells = (test,rows,error) => watchBest(bellsField(test),"desc",rows,error);
export const saveBells = (uid,points,test) => saveBest(uid,points,bellsField(test),(a,b)=>a>b);

const ornamentsField = test => test ? "advent2026TestOrnaments" : "advent2026LiveOrnaments";
export const watchOrnaments = (test,rows,error) => watchBest(ornamentsField(test),"desc",rows,error);
export const saveOrnaments = (uid,points,test) => saveBest(uid,points,ornamentsField(test),(a,b)=>a>b);

const lessonField = (test, language) => `advent2026${test ? "Test" : "Live"}Lesson_${language}`;
export const watchLesson = (test, language, rows, error) =>
  watchBest(lessonField(test, language), "desc", rows, error);
export const saveLesson = (uid, score, test, language) =>
  saveBest(uid, score, lessonField(test, language), (next, best) => next > best);
