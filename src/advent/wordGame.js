export function mountWordGame(host, storageKey) {
  host.innerHTML = `<section class="parcel-word">
    <div class="pw-paper">
      <span class="pw-bow" aria-hidden="true"></span>
      <p>Odgadnij ukryte słowo. Każda próba ma pozycję według podobieństwa znaczeń. Im bliżej <b>#1</b>, tym lepiej.</p>
    </div>
    <form><label for="pw-guess">Twoje słowo</label>
      <div class="pw-entry"><input id="pw-guess" name="guess" maxlength="96" autocomplete="off" autocapitalize="none" spellcheck="false" required>
      <button>Sprawdź</button></div>
    </form>
    <p class="pw-msg" role="status" aria-live="polite"></p>
    <div class="pw-stats"><span>Próby <b class="pw-count">0</b></span><span>Najlepsza pozycja <b class="pw-best">·</b></span></div>
    <ol class="pw-list" aria-label="Historia prób, od najnowszej"></ol></section>`;
  const find = selector => host.querySelector(selector);
  const form = find("form"), input = find("input"), submit = find("form button");
  const list = find(".pw-list"), status = find(".pw-msg");
  const controller = new AbortController();
  const guesses = new Map();
  let best = Infinity, busy = false;

  function record(word, rank) {
    guesses.set(word, rank);
    best = Math.min(best, rank);
    const li = document.createElement("li"), name = document.createElement("span"), place = document.createElement("b");
    name.textContent = word;
    place.textContent = "#" + rank.toLocaleString("pl-PL");
    li.append(name, place);
    list.prepend(li);
    find(".pw-count").textContent = guesses.size;
    find(".pw-best").textContent = "#" + best.toLocaleString("pl-PL");
    if (rank === 1) {
      form.hidden = true;
      status.classList.add("pw-won");
      status.textContent = "Paczka otwarta! Twoje słowo zajmuje pierwsze miejsce.";
    }
  }
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
    for (const [word, rank] of saved) {
      if (typeof word === "string" && Number.isSafeInteger(rank) && rank >= 1 && !guesses.has(word)) record(word, rank);
    }
  } catch { /* Private browsing can disable local storage. */ }

  form.onsubmit = async event => {
    event.preventDefault();
    if (busy || best === 1) return;
    const word = input.value.trim().normalize("NFC").toLocaleLowerCase("pl");
    if (!/^[\p{L}]+(?:[-’'][\p{L}]+)*$/u.test(word)) {
      status.textContent = "Wpisz jedno słowo."; input.focus(); return;
    }
    if (guesses.has(word)) {
      status.textContent = "To słowo jest już w historii: #" + guesses.get(word).toLocaleString("pl-PL") + ".";
      input.select(); return;
    }
    busy = true; submit.disabled = true; input.readOnly = true; status.textContent = "Sprawdzam pozycję…";
    try {
      const response = await fetch("/api/advent-word", {
        method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({word}), signal:controller.signal
      });
      const result = await response.json();
      if (!response.ok || !Number.isSafeInteger(result.rank) || result.rank < 1) throw new Error();
      if (controller.signal.aborted) return;
      record(word, result.rank);
      try { localStorage.setItem(storageKey, JSON.stringify([...guesses])); } catch {}
      input.value = "";
      if (result.rank !== 1) status.textContent = word + " · pozycja #" + result.rank.toLocaleString("pl-PL");
    } catch {
      if (!controller.signal.aborted) status.textContent = "Nie udało się sprawdzić słowa. Spróbuj ponownie.";
    } finally {
      if (!controller.signal.aborted) {
        busy = false; submit.disabled = false; input.readOnly = false;
        if (best !== 1) input.focus({preventScroll:true});
      }
    }
  };
  return () => { controller.abort(); host.replaceChildren(); };
}
