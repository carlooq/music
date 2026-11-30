import { doc, increment, runTransaction } from "firebase/firestore";
import { auth, db } from "../firebase-config.js";
import coin from "../assets/icons/icon-hitcoin.png";

async function claimGift(uid) {
  const account = doc(db, "userStats", uid);
  return runTransaction(db, async tx => {
    const stats = await tx.get(account);
    if (!stats.exists()) throw new Error("Missing player profile");
    if (stats.get("advent2026LetterGift")) return false;
    tx.update(account, { hitcoin: increment(100), advent2026LetterGift: true });
    return true;
  });
}

export function mountLetter(host) {
  host.innerHTML = `<button type="button" class="santa-envelope" aria-label="Otwórz list od Mikołaja">
    <span class="santa-post">Poczta Bieguna Północnego</span><span class="santa-seal" aria-hidden="true">❄</span>
    <strong>Otwórz list</strong></button>
    <article class="santa-letter" hidden>
      <small>Biegun Północny, 1 grudnia 2026 r.</small>
      <h3>Kochani Gracze Hitsteriady!</h3>
      <p>Słyszycie tę melodię? Puściłem ją dziś w warsztacie i jeden z elfów od razu zawołał: „Przecież to Santazia!”. Może też ją pamiętacie? A jeśli słyszycie ją pierwszy raz, mam nadzieję, że od tego grudnia będzie się Wam kojarzyć ze świętami.</p>
      <p>W tym roku otwieramy Santazię na nowo, tym razem w Hitsteriadzie! Razem z elfami przygotowaliśmy dla Was 24 okienka. Za jednymi czekają piosenki, za innymi trochę zabawy, a za kilkoma schowałem prezenty. Który elf pakował które okienko, tego nawet ja już nie pamiętam.</p>
      <p>Pierwszy prezent zostawiłem w tej kopercie: <b>100 Hitcoinów</b> na dobry początek grudnia. Zajrzyjcie jutro. Sanie już czekają!</p>
      <p class="santa-sign">Do usłyszenia!<br><b>Wasz Mikołaj</b></p>
    </article>
    <div class="santa-receipt" hidden><img alt=""><span role="status"></span></div>
    <button class="back santa-retry" type="button" hidden>Spróbuj ponownie</button>`;
  const get = selector => host.querySelector(selector);
  const envelope=get(".santa-envelope"), letter=get(".santa-letter"), receipt=get(".santa-receipt"), retry=get(".santa-retry");
  const status=receipt.querySelector("span");
  receipt.querySelector("img").src=coin;
  let disposed=false, pending=false;
  async function deliver(){
    if(pending) return;
    retry.hidden=true;
    const user=auth.currentUser;
    if(!user || user.isAnonymous){
      status.textContent="Zaloguj się na konto gracza i otwórz list, aby odebrać prezent.";
      return;
    }
    pending=true;
    status.textContent="Odbieranie prezentu…";
    try {
      const first=await claimGift(user.uid);
      if(!disposed) status.textContent=first ? "+100 Hitcoinów! Prezent trafił na Twoje konto." : "Prezent z tego listu jest już odebrany.";
    } catch {
      if(!disposed){status.textContent="Nie udało się potwierdzić odbioru prezentu.";retry.hidden=false;}
    } finally {pending=false;}
  }
  envelope.onclick=()=>{
    envelope.hidden=true;letter.hidden=false;receipt.hidden=false;
    letter.tabIndex=-1;letter.focus({preventScroll:true});deliver();
  };
  retry.onclick=deliver;
  return ()=>{disposed=true;host.replaceChildren();};
}
