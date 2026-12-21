import React, {useState} from "react";
import {arrayUnion, collection, doc, getDocsFromServer, runTransaction} from "firebase/firestore";
import {db} from "./firebase-config.js";
import {rollRarity} from "./songsDb.js";
import {christmasPlan} from "./christmasPlan.js";
import rows from "./christmas2026.json";

async function importChristmas() {
  const snap = await getDocsFromServer(collection(db, "songs"));
  const pool = snap.docs.map(d => ({...d.data(), id:d.id}));
  const {add, tag, conflicts} = christmasPlan(pool, rows);
  if (conflicts.length) throw new Error("Niejednoznaczne dopasowanie - " + conflicts.join(", "));
  const create = add.map(row => ({
    ref:doc(db,"songs","christmas2026_"+row.videoId),
    data:{...row, categories:["swiateczne"], rarity:rollRarity(), isDiamond:false, addedAt:Date.now()}
  }));
  if (create.length || tag.length) {
    await runTransaction(db, async tx => {
      // Stable IDs and transaction reads prevent duplicate cards in parallel imports.
      const current = await Promise.all(create.map(entry => tx.get(entry.ref)));
      if (current.some(d => d.exists())) throw new Error("Biblioteka zmieniła się. Odśwież panel.");
      create.forEach(({ref,data}) => tx.set(ref,data));
      tag.forEach(id => tx.update(doc(db,"songs",id),{categories:arrayUnion("swiateczne")}));
    });
  }
  return {added:add.length, tagged:tag.length};
}

export default function ChristmasImport({pool, refresh}) {
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const [done,setDone] = useState(false);
  if (!pool?.length) return null;
  const {add,tag,conflicts} = christmasPlan(pool, rows);
  if (!message && !add.length && !tag.length && !conflicts.length) return null;
  async function submit() {
    setBusy(true);
    setMessage("Sprawdzam bieżącą bibliotekę…");
    try {
      const result = await importChristmas();
      setDone(true);
      setMessage("Gotowe. Dodano "+result.added+" nowych kart. Przypisano kategorię do "+result.tagged+" istniejących.");
      refresh();
    } catch (e) {
      setMessage("Import nie został potwierdzony. "+e.message);
    } finally { setBusy(false); }
  }
  return <section className="rounded-2xl p-4 text-sm" style={{background:"#102735",border:"1px solid #347584"}}>
    <strong>🎄 Świąteczne · {rows.length} utworów</strong>
    <p role="status" className="my-2">{message || ("Nowe karty: "+add.length+" • Tylko dopisanie kategorii: "+tag.length+". Utwory z tej kategorii są dostępne po jej wybraniu od 22 grudnia.")}</p>
    {!done && <button type="button" className="px-4 py-2 rounded-xl font-bold" style={{background:"#92ffdd",color:"#102735"}} disabled={busy} onClick={submit}>Importuj bez duplikatów</button>}
  </section>;
}
