import { currentPlayer, saveScore, watchScores } from "./scores.js";

const symbols = [
  ["🎄","Choinka"], ["🌟","Gwiazda"], ["🕯️","Świeca"], ["🔔","Dzwonek"],
  ["🎁","Prezent"], ["⛄","Bałwan"], ["❄️","Śnieżynka"], ["🦌","Renifer"],
  ["🛷","Sanki"], ["🎅","Mikołaj"], ["🧦","Skarpeta"], ["🍪","Piernik"],
  ["🧤","Rękawiczki"], ["🧣","Szalik"], ["🎀","Kokarda"], ["⛸️","Łyżwa"],
  ["🍊","Pomarańcza"], ["🏠","Domek"]
];
function shuffleDeck() {
  const deck = [...symbols, ...symbols];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function mountPairs(host) {
  host.innerHTML = `<p>Znajdź 18 par. Odkrycie dwóch kart to jeden ruch.</p>
    <p class="pair-count" aria-live="polite"></p><div class="pair-board"></div>
    <p class="pair-result" role="status"></p><button class="pair-again back" hidden>Zagraj ponownie</button>
    <button class="pair-retry back" hidden>Ponów zapis</button>
    <details class="pair-ranking"><summary>Ranking · najmniej ruchów</summary><ol></ol></details>`;
  const get = selector => host.querySelector(selector);
  const board = get(".pair-board"), result = get(".pair-result");
  const again = get(".pair-again"), retry = get(".pair-retry");
  let deck, first, moves, pairs, timer, uid, busy, disposed = false;
  function count() {
    get(".pair-count").textContent = "Ruchy: " + moves + "   ·   Pary: " + pairs + "/18";
  }
  async function finish() {
    const score = moves;
    retry.hidden = true;
    again.hidden = true;
    result.textContent = "Wszystkie pary odkryte! Ruchy: " + score + ".";
    if (uid) {
      try {
        const best = await saveScore(uid, score);
        if (disposed) return;
        result.textContent += " Twój rekord: " + best + ".";
      } catch {
        if (disposed) return;
        result.textContent += " Zapis nie powiódł się.";
        retry.hidden = false;
      }
    } else result.textContent += " Zaloguj się, aby zapisywać wyniki.";
    again.hidden = false;
  }
  function hide(card) {
    card.disabled = false;
    card.textContent = "✧";
    card.setAttribute("aria-label", "Zakryta karta " + (Number(card.dataset.index) + 1));
  }
  function flip(card) {
    if (busy || card.disabled) return;
    const symbol = deck[card.dataset.index];
    card.disabled = true;
    card.textContent = symbol[0];
    card.setAttribute("aria-label", symbol[1]);
    if (!first) { first = card; return; }
    const previous = first;
    first = null;
    moves++;
    if (deck[previous.dataset.index] === symbol) {
      pairs++;
      previous.classList.add("matched");
      card.classList.add("matched");
      if (pairs === symbols.length) finish();
    } else {
      busy = true;
      timer = setTimeout(() => { hide(previous); hide(card); busy = false; }, 850);
    }
    count();
  }
  function start() {
    uid = currentPlayer();
    deck = shuffleDeck();
    first = null; moves = 0; pairs = 0; busy = false;
    board.replaceChildren();
    result.textContent = "";
    again.hidden = retry.hidden = true;
    deck.forEach((_, i) => {
      const card = document.createElement("button");
      card.type = "button";
      card.dataset.index = i;
      hide(card);
      card.onclick = () => flip(card);
      board.append(card);
    });
    count();
  }
  start();
  again.onclick = start;
  retry.onclick = finish;
  const list = get(".pair-ranking ol");
  list.textContent = "Ładowanie wyników…";
  const unsubscribe = watchScores(rows => {
    list.replaceChildren();
    let place = 0;
    rows.forEach((row, i) => {
      if (!i || rows[i-1].moves !== row.moves) place = i+1;
      const li = document.createElement("li");
      li.value = place;
      li.textContent = row.name + " · " + row.moves;
      list.append(li);
    });
    if (!rows.length) list.textContent = "Pierwszy wynik czeka na Ciebie.";
  }, () => { list.textContent = "Nie udało się pobrać rankingu."; });
  return () => { disposed = true; clearTimeout(timer); unsubscribe(); host.replaceChildren(); };
}
