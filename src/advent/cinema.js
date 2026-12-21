const film = (video, options, correct) => ({
  video, options, correct, prompt: "Z jakiego filmu pochodzi odtwarzany utwór?"
});
const questions = [
  film("5kHH6LJpEbQ", ["Ekspres polarny", "Kevin sam w domu", "Holiday", "Grinch"], 1),
  {
    prompt: "🎵 Który z tych utworów świątecznych powstał najwcześniej?",
    options: ["Last Christmas – Wham!", "All I Want for Christmas Is You – Mariah Carey", "Wonderful Christmastime – Paul McCartney", "Do They Know It’s Christmas? – Band Aid"],
    correct: 2, note: "Wonderful Christmastime (1979)."
  },
  film("3Avycrez66o", ["Opowieść wigilijna", "Listy do M.", "Ekspres polarny", "Świąteczna gorączka"], 2),
  {
    prompt: "🎵 Która z tych artystek NIE nagrała własnej wersji „Santa Baby”?",
    options: ["Madonna", "Taylor Swift", "Kylie Minogue", "Brenda Lee"], correct: 3
  },
  film("MMvfOUer3Vo", ["Kevin sam w domu", "Fantastyczne zwierzęta", "Holiday", "Harry Potter"], 3),
  {
    prompt: "🎵 Która z tych piosenek została nagrana przez wokalistkę, gdy miała zaledwie 13 lat?",
    options: ["Jingle Bell Rock", "Rockin’ Around the Christmas Tree", "Last Christmas", "Santa Baby"],
    correct: 1, note: "Brenda Lee nagrała utwór w 1958 roku, mając 13 lat."
  },
  film("nBCkXe3ZfoI", ["Listy do M.", "Tamte święta", "Holiday", "Klaus"], 1),
  {
    prompt: "🎵 Która z tych piosenek powstała najwcześniej?",
    options: ["White Christmas", "Santa Claus Is Comin’ to Town", "Jingle Bell Rock", "Rockin’ Around the Christmas Tree"],
    correct: 1, note: "Santa Claus Is Comin’ to Town (1934)."
  },
  film("3Hj3U18FHgQ", ["Kevin sam w domu", "Grinch", "Ekspres polarny", "Opowieść wigilijna"], 1),
  {
    prompt: "🎵 Kto napisał „White Christmas”?",
    options: ["George Gershwin", "Irving Berlin", "Frank Sinatra", "Bing Crosby"], correct: 1
  },
  film("lH1kOYnVFws", ["Listy do M.", "Opowieść wigilijna", "Holiday", "To właśnie miłość"], 0),
  {
    prompt: "🎵 Kto jako pierwszy nagrał „White Christmas”?",
    options: ["Frank Sinatra", "Michael Bublé", "Bing Crosby", "Elvis Presley"],
    correct: 2, note: "Bing Crosby (1942)."
  },
  film("SvtaNQw4sGA", ["To właśnie miłość", "Holiday", "Listy do M.", "Ekspres polarny"], 1)
];

// Prepare a silent, paused player so playVideo runs directly in the tap handler.
function listen(area, id) {
  const button = area.querySelector("button");
  const help = area.querySelector("a");
  const music = area.querySelector(".music");
  const manual = area.querySelector(".cinema-manual");
  const frame = document.createElement("iframe");
  frame.title = "Fragment muzyczny";
  frame.tabIndex = -1;
  frame.allow = "autoplay; encrypted-media";
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  const params = new URLSearchParams({
    enablejsapi:"1", origin:location.origin, playsinline:"1", autoplay:"0", controls:"1", end:"30"
  });
  frame.src = "https://www.youtube.com/embed/" + id + "?" + params;
  music.append(frame);

  let player, poll, timer, disposed = false, started = false, ready = false;
  function label(text, active = false) {
    button.disabled = !ready;
    button.textContent = text;
    button.setAttribute("aria-pressed", String(active));
  }
  function reveal(show) {
    music.classList.toggle("manual-start", show);
    music.setAttribute("aria-hidden", String(!show));
    frame.tabIndex = show ? 0 : -1;
  }
  function fallback() {
    if (disposed || started) return;
    clearTimeout(timer);
    manual.hidden = music.classList.contains("manual-start");
    label(ready ? "▶ Spróbuj ponownie" : "Ładowanie trwa dłużej…");
  }
  manual.onclick = () => {
    manual.hidden = true;
    reveal(true);
    help.hidden = false;
  };
  function state(value) {
    if (disposed) return;
    if (value === 1) {
      if (player?.isMuted?.()) {
        player.pauseVideo();
        started = false;
        fallback();
        return;
      }
      started = true;
      clearTimeout(timer);
      manual.hidden = help.hidden = true;
      reveal(false);
      label("■ Zatrzymaj fragment", true);
    } else if (value === 0 || (value === 2 && started)) {
      started = false;
      label("▶ Odtwórz ponownie");
    }
  }
  function attach() {
    if (!window.YT?.Player || disposed) return;
    clearInterval(poll);
    player = new window.YT.Player(frame, {events:{
      onReady(e) {
        if (disposed) return;
        clearTimeout(timer);
        ready = true;
        manual.hidden = true;
        label("▶ Odtwórz fragment");
        state(e.target.getPlayerState());
      },
      onStateChange(e) { state(e.data); },
      onAutoplayBlocked: fallback,
      onError() {
        if (disposed) return;
        started = false;
        fallback();
        help.hidden = false;
      }
    }});
  }
  button.onclick = () => {
    if (disposed || !ready) return;
    if (started) {
      player.pauseVideo();
      state(2);
      return;
    }
    clearTimeout(timer);
    timer = setTimeout(fallback, 6000);
    label("Uruchamianie…");
    player.unMute();
    // Reload with the same end point on replays, including after a manual pause.
    if (player.getCurrentTime() > 0 || player.getPlayerState() === 0) {
      player.loadVideoById({videoId:id, startSeconds:0, endSeconds:30});
    } else {
      player.playVideo();
    }
  };
  label("Ładowanie fragmentu…");
  timer = setTimeout(fallback, 8000);
  poll = setInterval(attach, 150);
  attach();
  return () => {
    if (disposed) return;
    disposed = true;
    clearInterval(poll);
    clearTimeout(timer);
    player?.destroy();
    frame.remove();
    area.hidden = true;
  };
}

export function mountCinema(host) {
  host.innerHTML = `<article class="santa-letter">
    <small>Biegun Północny, 22 grudnia 2026 r.</small>
    <h3>Ho, ho, ho! Kochani…</h3>
    <p>Święta są już naprawdę blisko, a Mikołaj z uwagą przygląda się temu, co dzieje się w Santazii. Widzę Wasze zaangażowanie, regularne odwiedzanie kalendarza, podejmowanie kolejnych wyzwań i pomysłowość, z jaką podchodzicie do przygotowanych zadań. Muszę przyznać, że niejednokrotnie pozytywnie mnie zaskoczyliście!</p>
    <p>A skoro do rozdania prezentów pozostało już niewiele czasu, nie mogło zabraknąć jeszcze jednego wyzwania!</p>
    <p>Tym razem zabieram Was w muzyczno-filmową podróż. Przygotowałem quiz, w którym znajdziecie znajome melodie, ciekawostki, nieoczywiste odpowiedzi i kilka pułapek. Sprawdzimy, czy rozpoznajecie świąteczne filmowe przeboje, znacie historię kultowych piosenek i potraficie odróżnić prawdę od muzycznych mitów.</p>
    <p>Ale to nie wszystko! Do gry dołącza również świąteczna playlista! Możecie wykorzystać ją do rozgrywek w kategorii świątecznej i sprawdzić, kto najlepiej radzi sobie z bożonarodzeniowymi hitami. Niech muzyka gra!</p>
    <p>Nie dajcie się zwieść pierwszym skojarzeniom. Czasem najbardziej oczywista odpowiedź wcale nie jest właściwa!</p>
    <p>Dajcie z siebie wszystko – finał jest już naprawdę blisko, a prezenty czekają! 🎁</p>
    <p>Powodzenia!</p>
    <p class="santa-sign">Wasz<br><b>Mikołaj</b></p>
  </article><button class="back">🎬 Rozpocznij quiz</button>`;
  let score = 0, index = 0, stop;
  const q = selector => host.querySelector(selector);
  const total = questions.length;
  function display() {
    host.closest(".detail")?.scrollTo(0,0);
    const item = questions[index];
    if (!item) {
      host.innerHTML = `<section class="cinema"><small>✦ KONIEC SEANSU ✦</small>
        <h3>${score === total ? "Komplet punktów!" : "Twój wynik"}</h3>
        <strong class="cinema-result">${score} / ${total}</strong>
        <p>Masz ochotę na bis? W treningu lub grze ze znajomymi wybierz kategorię „Świąteczne”.</p>
        <button class="cinema-next">Zagraj ponownie</button></section>`;
      q("button").onclick = () => { score = index = 0; display(); };
      return;
    }
    host.innerHTML = `<section class="cinema">
      <small>PYTANIE ${index+1} / ${total} <b>★ ${score} PKT</b></small>
      <progress value="${index+1}" max="${total}"></progress>
      <h3>${item.prompt}</h3>
      ${item.video ? `<div class="cinema-audio"><button aria-pressed="false">▶ Odtwórz fragment</button>
        <button class="cinema-manual" hidden>Pokaż odtwarzacz w quizie i stuknij ▶ (tytuł może zdradzić odpowiedź)</button>
        <div class="music" aria-hidden="true"></div>
        <a hidden target="_blank" rel="noopener" href="https://youtu.be/${item.video}">Brak dźwięku? Otwórz w YouTube (może zdradzić odpowiedź)</a></div>` : ""}
      <div class="cinema-options">${item.options.map((v,i)=>`<button><b>${"ABCD"[i]}</b>${v}</button>`).join("")}</div>
      <div role="status"></div><button hidden class="cinema-next">${index+1===total?"Zobacz wynik":"Następne pytanie →"}</button>
    </section>`;
    if (item.video) stop = listen(q(".cinema-audio"), item.video);
    const options = host.querySelectorAll(".cinema-options button");
    options.forEach((button,i) => {
      button.onclick = () => {
        if (button.disabled) return;
        options.forEach(b => b.disabled = true);
        stop?.(); stop = null;
        const right = i === item.correct;
        if (right) score++;
        q("small b").textContent = "★ "+score+" PKT";
        button.className = right ? "correct" : "incorrect";
        const status = q("[role=status]");
        status.textContent = (right ? "✓ Dobra odpowiedź! " : "✕ Błędna odpowiedź. ") +
          (right ? (item.note || "") : "Poprawna odpowiedź to " + "ABCD"[item.correct] + " – " +
            (item.note && index !== 5 ? item.note : item.options[item.correct] + ". " + (item.note || "")));
        const next = q(".cinema-next");
        next.hidden = false;
        next.onclick = () => { stop?.(); stop = null; index++; display(); };
        next.scrollIntoView({block:"nearest"});
      };
    });
  }
  host.querySelector("button").onclick = display;
  return () => { stop?.(); host.replaceChildren(); };
}
