import { doc, getDoc, increment, runTransaction } from "firebase/firestore";
import { auth, db } from "../firebase-config.js";
import coinArt from "../assets/icons/icon-hitcoin.png";
import diamondArt from "../assets/icons/card-diamentowa.webp";

const gifts = [
  { key: "coins", label: "300 Hitcoinów", field: "hitcoin", amount: 300, art: coinArt },
  { key: "xp", label: "500 XP", field: "xp", amount: 500 },
  { key: "card", label: "Diamentowa karta", art: diamondArt },
];
const receiptField = "advent2026SantaGifts";

function rewardFor(gift, songs) {
  if (gift.key !== "card") return { label: gift.label };
  const diamonds = songs.filter(song => song.id && song.isDiamond);
  if (!diamonds.length) throw new Error("Pula diamentowych kart jest niedostępna. Spróbuj ponownie za chwilę.");
  const song = diamonds[Math.floor(Math.random() * diamonds.length)];
  return { id: song.id, label: [song.artist, song.title].filter(Boolean).join(" - ") || gift.label };
}

async function claim(ref, gift, songs) {
  return runTransaction(db, async tx => {
    const data = (await tx.get(ref)).data();
    if (!data) throw new Error("Brak profilu gracza.");
    const existing = data[receiptField]?.[gift.key];
    if (existing) return { ...existing, alreadyClaimed: true };
    const reward = rewardFor(gift, songs);
    const updates = { [receiptField + "." + gift.key]: reward };
    if (gift.key === "card") {
      updates["cardCollection." + reward.id] = increment(1);
      if (!data.cardCollection?.[reward.id]) updates["cardsByRarity.diamentowa"] = increment(1);
    } else {
      updates[gift.field] = increment(gift.amount);
    }
    tx.update(ref, updates);
    return reward;
  });
}

export function mountSantaGifts(host, { preview, getSongs }) {
  host.innerHTML = `<article class="santa-letter">
    <small>Biegun Północny, 6 grudnia 2026 r.</small>
    <h3>Kochani!</h3>
    <p>Wpadłem do Was w nocy. Miałem zostawić jedną paczkę, ale elfy zapakowały trzy i na każdej napisały „dla Ciebie”. No i jak miałem którąś zabrać z powrotem?</p>
    <p>Wybierz wstążkę, która najbardziej Ci się podoba, i pociągnij. A potem otwórz dwie pozostałe. Tylko ostrożnie z ostatnią paczką, bo w środku jest coś z Twojej muzycznej kolekcji… albo coś, czego jeszcze w niej brakuje!</p>
    <p class="santa-sign">Wesołych mikołajek!<br><b>Twój Mikołaj</b></p>
    <button class="back unwrap-letter">Zajrzyj pod choinkę</button></article>
    <section class="gift-scene" hidden><h3 tabindex="-1">Pod choinką</h3>
    <p class="gift-count"></p><div class="gift-row"></div><p role="status"></p></section>`;
  const find = selector => host.querySelector(selector);
  const scene = find(".gift-scene"), row = find(".gift-row"), status = find('[role="status"]');
  const buttons = new Map();
  let active = true;
  function reveal(gift, receipt, animate) {
    const button = buttons.get(gift.key);
    button.disabled = true;
    button.classList.add("unwrapped");
    if (animate) button.classList.add("unwrapping");
    button.querySelector("strong").textContent = gift.label;
    button.querySelector("small").textContent = gift.key === "card" ? receipt.label : "Odebrano";
  }
  function count() {
    find(".gift-count").textContent = "Otwarte prezenty: " + row.querySelectorAll(".unwrapped").length + " z 3";
  }
  find(".unwrap-letter").onclick = async () => {
    find(".santa-letter").hidden = true;
    scene.hidden = false;
    scene.querySelector("h3").focus();
    const user = auth.currentUser;
    const ref = user && !user.isAnonymous ? doc(db, "userStats", user.uid) : null;
    for (const [index, gift] of gifts.entries()) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "wrapped-gift " + gift.key;
      button.innerHTML = `<span class="parcel" aria-hidden="true"><i class="parcel-base"></i><i class="parcel-lid"></i><i class="parcel-prize"></i><i class="parcel-stars">✦ ❄ ✧</i></span><strong>Prezent ${index + 1}</strong><small>Rozpakuj</small>`;
      const prize = button.querySelector(".parcel-prize");
      if (gift.art) {
        const image = new Image();
        image.alt = ""; image.src = gift.art; prize.append(image);
      } else prize.textContent = "XP";
      row.append(button);
      buttons.set(gift.key, button);
      button.disabled = !preview;
      button.onclick = async () => {
        if (!preview && (!ref || auth.currentUser?.uid !== user.uid)) {
          status.textContent = "Zaloguj się i otwórz okienko ponownie, aby odebrać prezenty.";
          return;
        }
        button.disabled = true;
        button.querySelector("small").textContent = "Rozpakowywanie…";
        try {
          const songs = gift.key === "card" ? getSongs() : [];
          const receipt = preview ? rewardFor(gift, songs) : await claim(ref, gift, songs);
          if (!active) return;
          reveal(gift, receipt, true); count();
          status.textContent = (preview ? "Podgląd prezentu: " : "Odebrano: ") + receipt.label;
        } catch (error) {
          if (!active) return;
          button.disabled = false;
          button.querySelector("small").textContent = "Spróbuj ponownie";
          status.textContent = error.message.startsWith("Pula ") ? error.message : "Nie udało się potwierdzić odbioru. Spróbuj ponownie.";
        }
      };
    }
    count();
    if (preview) { status.textContent = "Podgląd administratora. Prezenty możesz otworzyć na próbę."; return; }
    if (!ref) { status.textContent = "Zaloguj się na konto gracza, aby odebrać prezenty."; return; }
    try {
      const receipts = (await getDoc(ref)).data()?.[receiptField] || {};
      if (!active) return;
      for (const gift of gifts) if (receipts[gift.key]) reveal(gift, receipts[gift.key], false);
      count();
    } catch { if (active) status.textContent = "Stan prezentów zostanie sprawdzony przy odbiorze."; }
    if (active) for (const button of buttons.values()) button.disabled = button.classList.contains("unwrapped");
  };
  return () => { active = false; host.replaceChildren(); };
}

const apologyGift = { key: "apology16", label: "200 Hitcoinów", field: "hitcoin", amount: 200 };

export function mountApology(host, preview) {
  host.innerHTML = `<article class="santa-letter">
    <small>Biegun Północny, 16 grudnia 2026 r.</small>
    <h3>Ho, ho, ho! Kochani! 🎅</h3>
    <p>Muszę się Wam do czegoś przyznać. Dziś przy kolacji jeden z elfów zapytał mnie, co przygotowałem dla Was na 16 grudnia. Już miałem odpowiedzieć, kiedy przypomniałem sobie, że… ojej!</p>
    <p>Miałem dziś tyle na głowie, że choć dwa razy sprawdziłem listę prezentów i trzy razy policzyłem renifery, zupełnie zapomniałem o Waszym okienku. Przepraszam Was, Kochani! Wiem, że czekaliście na niespodziankę.</p>
    <p>Na pocieszenie zapakowałem dla każdego z Was po <b>200 Hitcoinów</b>. Paczuszka czeka pod listem. Pociągnijcie za wstążkę!</p>
    <p>A na jutro nastawiłem sobie budzik. Elfom wydało się to mało przekonujące, więc jeden z nich już stoi pod moimi drzwiami z trąbką. 😂</p>
    <p class="santa-sign">Ściskam Was mocno!<br><b>Wasz Mikołaj 🎅</b></p>
  </article>
  <button type="button" class="wrapped-gift coins" style="width:100%">
    <span class="parcel" aria-hidden="true"><i class="parcel-base"></i><i class="parcel-lid"></i><i class="parcel-prize"><img alt=""></i><i class="parcel-stars">✦ ❄ ✧</i></span>
    <strong>Otwórz prezent</strong><small>200 Hitcoinów</small>
  </button>
  <div role="status" style="text-align:center"></div>`;
  const button = host.querySelector("button");
  const label = button.querySelector("strong");
  const status = host.querySelector('[role="status"]');
  button.querySelector("img").src = coinArt;
  let active = true;
  button.onclick = async () => {
    if (!active || button.disabled) return;
    const user = auth.currentUser;
    if (!preview && (!user || user.isAnonymous)) {
      status.textContent = "Zaloguj się na konto gracza, aby odebrać prezent.";
      return;
    }
    button.disabled = true;
    label.textContent = "Rozpakowywanie…";
    try {
      const result = preview ? null : await claim(doc(db, "userStats", user.uid), apologyGift);
      if (!active) return;
      button.classList.add("unwrapped");
      if (!result?.alreadyClaimed) button.classList.add("unwrapping");
      label.textContent = preview ? "Podgląd prezentu" : "Odebrano";
      status.textContent = preview ? "Podgląd administratora. Saldo bez zmian." :
        result.alreadyClaimed ? "Ten prezent jest już na Twoim koncie." : "Na Twoje konto trafiło 200 Hitcoinów!";
    } catch {
      if (!active) return;
      button.disabled = false;
      label.textContent = "Spróbuj ponownie";
      status.textContent = "Nie udało się potwierdzić odbioru prezentu.";
    }
  };
  return () => { active = false; host.replaceChildren(); };
}
