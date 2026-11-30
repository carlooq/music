import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { onAuthStateChanged } from "firebase/auth";
import { collection, doc, onSnapshot, orderBy, query, updateDoc } from "firebase/firestore";
import { auth, db } from "../firebase-config.js";
import scene from "./tree.webp";

const field = "advent2026Tree";
const finishes = [
  ["złota", "#e7ae4b"], ["rubinowa", "#d34b61"], ["turkusowa", "#23b7bb"], ["fioletowa", "#aa77de"],
  ["srebrna", "#c5cfdf"], ["szmaragdowa", "#239767"], ["szafirowa", "#3968c5"],
  ["różowa", "#e774aa"], ["miedziana", "#cc804a"], ["lodowa", "#8bdced"]
];
const motifs = [
  ["notes", "Nutki", "♫"], ["snow", "Śnieżynka", "❄︎"], ["stars", "Gwiazdki", "✦"],
  ["heart", "Serce", "♥"], ["diamond", "Romby", "❖"], ["plain", "Gładka", ""]
];
const motifFor = key => motifs.find(([id]) => id === key) || motifs[0];
function Bauble({ motif, large = false }) {
  const [id,, symbol] = motifFor(motif);
  return <span aria-hidden="true" className={"bauble motif-" + id + (large ? " large" : "")}>{symbol}</span>;
}
const branches = [[48,26],[60,40],[36,46],[55,56],[26,63],[71,66],[42,72],[60,80],[21,81]];
const validId = value => /^[\w-]{11}$/.test(value);
function Tree({ getSongs }) {
  const [user,setUser] = useState(auth.currentUser);
  const [rows,setRows] = useState([]);
  const [selected,select] = useState(null);
  const [page,setPage] = useState(0);
  const [editing,edit] = useState(false);
  const [term,search] = useState("");
  const [song,pick] = useState(null);
  const [color,tint] = useState(0);
  const [motif,setMotif] = useState("notes");
  const [busy,saving] = useState(false);
  const [error,setError] = useState("");
  const [readError,setReadError] = useState(false);
  const [ready,setReady] = useState(false);
  useEffect(() => onAuthStateChanged(auth, u => {setUser(u);edit(false);}), []);
  useEffect(() => onSnapshot(query(collection(db,"userStats"),orderBy(field+".videoId")), snap => {
    setRows(snap.docs.map(d => ({...d.get(field), uid:d.id, nick:d.get("username") || "Gracz"}))
      .filter(r => validId(r.videoId)).sort((a,b) => a.uid.localeCompare(b.uid)));
    setReadError(false);setReady(true);
  }, () => {setReadError(true);setReady(true);}), []);
  const mine = rows.find(row => row.uid === user?.uid);
  const pages = Math.max(1,Math.ceil(rows.length/branches.length));
  const shown = Math.min(page,pages-1);
  const visible = rows.slice(shown*branches.length,(shown+1)*branches.length);
  const chosen = rows.find(row => row.uid === selected);
  const results = editing && term.trim() ? getSongs().filter(s => validId(s.videoId) &&
    (s.artist+" "+s.title).toLocaleLowerCase("pl").includes(term.trim().toLocaleLowerCase("pl"))).slice(0,8) : [];
  function begin() {
    pick(mine || null);tint(finishes[mine?.color] ? mine.color : 0);setMotif(motifFor(mine?.motif)[0]);search("");setError("");edit(true);
  }
  async function save() {
    if (!song || !user || busy) return;
    saving(true);setError("");
    try {
      await updateDoc(doc(db,"userStats",user.uid),{[field]:{color,motif,title:song.title,artist:song.artist,videoId:song.videoId}});
      select(user.uid);
      const ids = [...new Set([...rows.map(r=>r.uid),user.uid])].sort((a,b)=>a.localeCompare(b));
      setPage(Math.floor(ids.indexOf(user.uid)/branches.length));edit(false);
    } catch {setError("Nie udało się zapisać bombki. Spróbuj ponownie.");}
    finally {saving(false);}
  }
  return <section className="tree-event">
    <p>Każda bombka to utwór od kogoś z Hitsteriady. Dotknij ozdoby, żeby poznać jego wybór.</p>
    <div className="tree-scene" style={{backgroundImage:"url("+scene+")"}}>
      {visible.map((row,i)=><button type="button" className="tree-ornament" aria-label={"Bombka gracza "+row.nick}
        aria-pressed={selected===row.uid} key={row.uid} onClick={()=>select(row.uid)}
        style={{left:branches[i][0]+"%",top:branches[i][1]+"%","--lacquer":finishes[row.color]?.[1] || finishes[0][1]}}>
        <Bauble motif={row.motif}/></button>)}
    </div>
    {pages>1 && <nav className="tree-pages"><button disabled={!shown} onClick={()=>{setPage(shown-1);select(null);}}>←</button>
      <span>{shown+1} / {pages}</span><button disabled={shown===pages-1} onClick={()=>{setPage(shown+1);select(null);}}>→</button></nav>}
    {readError ? <p role="status">Nie udało się pobrać bombek.</p> : ready && !rows.length && <p>Na choince jest miejsce na pierwszą bombkę.</p>}
    {chosen && <div className="tree-note"><small>Poleca {chosen.nick}</small><strong>{chosen.artist} · {chosen.title}</strong>
      <a href={"https://www.youtube.com/watch?v="+chosen.videoId} target="_blank" rel="noopener noreferrer">Posłuchaj ↗</a></div>}
    {!editing && (user && !user.isAnonymous ? <button className="back" onClick={begin} disabled={!ready || readError}>{mine?"Zmień swoją bombkę":"Zawieś swoją bombkę"}</button> :
      <p>Zaloguj się, żeby zawiesić swoją bombkę.</p>)}
    {editing && <div className="tree-editor">
      <div className="bauble-preview" style={{"--lacquer":finishes[color][1]}}><Bauble motif={motif} large/><div>Twoja bombka<small>{finishes[color][0]} · {motifFor(motif)[1]}</small></div></div>
      <fieldset><legend>Kolor bombki</legend>{finishes.map(([name,hex],i)=><button type="button" key={name}
        aria-label={name} aria-pressed={color===i} disabled={busy} onClick={()=>tint(i)} style={{"--lacquer":hex}}>{color===i?"✓":""}</button>)}</fieldset>
      <fieldset className="motif-choices" style={{"--lacquer":finishes[color][1]}}><legend>Wzór</legend>
        {motifs.map(([id,label])=><button type="button" key={id} disabled={busy} aria-label={label} title={label}
          aria-pressed={motif===id} onClick={()=>setMotif(id)}><Bauble motif={id}/></button>)}</fieldset>
      <label>Znajdź utwór w Hitsteriadzie<input value={term} disabled={busy} placeholder="Tytuł lub wykonawca" onChange={e=>search(e.target.value)}/></label>
      {term.trim() && <div className="tree-results">{results.length ? results.map((s,i)=><button disabled={busy} key={s.videoId+i}
        onClick={()=>{pick(s);search("");}}>{s.artist} · {s.title}</button>) : "Brak pasujących utworów."}</div>}
      {song && <p>Twój wybór: <strong>{song.artist} · {song.title}</strong></p>}
      {error && <p role="alert">{error}</p>}
      <button className="back" disabled={busy || !song} onClick={save}>{busy?"Zapisywanie…":mine?"Zapisz zmiany":"Zawieś bombkę"}</button>
      <button className="back" disabled={busy} onClick={()=>edit(false)}>Anuluj</button>
    </div>}
  </section>;
}
export function mountTree(host,getSongs) {
  const root=createRoot(host);
  root.render(<Tree getSongs={getSongs}/>);
  return ()=>root.unmount();
}
