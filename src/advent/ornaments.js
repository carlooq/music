import { hint, board, dt, levels, launch, step, strike } from "./baubles.js";
import { painter } from "./ornamentArt.js";
import { currentPlayer, saveOrnaments, watchOrnaments } from "./scores.js";

export function mountOrnaments(host, test) {
  host.innerHTML = `<article class="santa-letter">
 <small>Biegun Północny, 21 grudnia 2026 r.</small>
 <h3>Ho, ho, ho! Kochani!</h3>
 <p>Czapka odzyskana! Tylko że kiedy elf zeskoczył z dzwonnicy, z jego buta wypadła śnieżka. Odbiła się od jednej bombki, potem od drugiej i… zagrała trzy pierwsze nuty „Jingle Bells”.</p>
 <p>Od rana próbujemy dograć resztę. Rudolf trafił raz, za to w mój kubek z kakao. 😂</p>
 <p>Teraz Wy dyrygujecie! Rozświetlcie złote gwiazdki, a gdy spotkacie bałwana, zagrajcie na jego guzikach! Spróbujcie zagrać jak najwięcej nut jedną śnieżką!</p>
 <p class="santa-sign">Czekam na bis!<br><b>Wasz Mikołaj 🎅</b></p>
 </article><button class="back">Rozpoczynam koncert</button>`;
  let dispose;
  host.querySelector("button").onclick = () => {
    dispose = start(host, test);
    host.closest(".detail")?.scrollTo(0, 0);
  };
  return () => {
    dispose?.();
    host.replaceChildren();
  };
}

function start(host, test) {
  host.innerHTML = `<section class="ice ornaments">
 <header><span>PUNKTY<b></b></span><span>PLANSZA<b></b></span><span>STRZAŁY<b></b></span><span>CELE<b></b></span><button aria-label="Dźwięk" aria-pressed="true">♫</button><button aria-label="Pauza">II</button></header>
 <div class="ice-board"><canvas width="720" height="1080" aria-label="Celuj palcem lub strzałkami. Puść palec lub naciśnij spację, aby strzelić."></canvas>
 <div class="ice-cover"><div class="ice-menu"><small></small><h3></h3><span></span><span role="status"></span>
 <button class="ice-go"></button><div><button class="ranking">Ranking${test ? " testowy" : ""}</button><button class="again">Od początku</button></div></div>
 <div class="ice-more" hidden><strong>Najlepsi dyrygenci</strong><div><ol></ol></div><button>Wróć</button></div></div></div></section>`;
  const q = (sel) => host.querySelector(sel),
    cv = q("canvas"),
    paint = painter(cv);
  const [points, stage, ammo, left] = host.querySelectorAll("header b");
  const [sound, pause] = host.querySelectorAll("header button");
  const [info, status] = host.querySelectorAll(".ice-menu span");
  const go = q(".ice-go"),
    cover = q(".ice-cover");
  let s,
    mode,
    prior,
    frame,
    clock,
    acc = 0,
    held = null,
    audio,
    muted = false,
    stop,
    uid,
    disposed = false;
  function unlock() {
    if (muted) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audio ??= new AC();
      if (audio.state === "suspended") audio.resume().catch(() => {});
    } catch {}
  }
  function note(n, delay = 0) {
    if (!audio || muted) return;
    const t = audio.currentTime + delay;
    const osc = audio.createOscillator(),
      gain = audio.createGain();
    osc.frequency.value = 523.25 * 2 ** (n / 12);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.105, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(t);
    osc.stop(t + 0.6);
  }
  sound.onclick = () => {
    muted = !muted;
    sound.textContent = muted ? "×" : "♫";
    sound.setAttribute("aria-pressed", String(!muted));
    if (muted) audio?.suspend().catch(() => {});
    else {
      unlock();
      note(7);
    }
  };
  function setup(i, base) {
    s = {
      ...board(i),
      i,
      base,
      score: base,
      combo: 0,
      angle: 0,
      fx: [],
      trail: [],
      time: 0,
      caption: "Przeciągnij, by celować • Puść, by strzelić",
    };
    status.textContent = "";
  }
  function render() {
    if (mode === "aim") s.caption = hint(s);
    points.textContent = s.score;
    stage.textContent = s.i + 1 + "/" + levels;
    ammo.textContent = s.shots;
    left.textContent = s.goals;
    paint(s, mode === "aim");
  }
  function show(kind, title, desc, action) {
    mode = kind;
    held = null;
    cancelAnimationFrame(frame);
    cover.hidden = false;
    q("small").textContent =
      "CZĘŚĆ " + (s.i + 1) + " / " + levels + " • " + s.name.toUpperCase();
    q("h3").textContent = title;
    info.textContent = desc;
    go.textContent = action;
    q(".again").hidden = kind !== "lost";
    render();
  }
  function resume(next = "aim") {
    mode = next;
    cover.hidden = true;
    acc = 0;
    clock = performance.now();
    frame = requestAnimationFrame(loop);
  }
  go.onclick = () => {
    unlock();
    if (mode === "paused") {
      resume(prior);
      return;
    }
    if (mode === "intro" || mode === "complete") {
      uid = currentPlayer();
      setup(0, 0);
    } else if (mode === "lost") setup(s.i, s.base);
    else setup(s.i + 1, s.score);
    note(0);
    resume();
  };
  q(".again").onclick = () => {
    setup(0, 0);
    uid = currentPlayer();
    resume();
  };
  function suspend() {
    if (!cover.hidden) return;
    prior = mode;
    show(
      "paused",
      "Przerwa",
      s.tip +
        "\nMiętowa bombka uruchamia sąsiednie, różowa daje dodatkowy strzał.",
      "Wznów",
    );
  }
  pause.onclick = suspend;
  function burst(x, y, count) {
    for (let j = 0; j < count; j++) {
      const a = j * 2.4,
        r = 35 + Math.random() * 125;
      s.fx.push({
        x,
        y,
        vx: r * Math.cos(a),
        vy: r * Math.sin(a) - 42,
        size: 2 + (j % 4),
        life: 0.5 + Math.random() * 0.55,
        color: ["#ffdb64", "#fff", "#78ffdf", "#ff79ac"][j % 4],
      });
    }
  }
  function hit(p, value) {
    const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
    note(scale[(s.combo - 1) % scale.length], (s.combo % 4) * 0.025);
    burst(p.x, p.y, 8);
    s.fx.push({
      x: p.x,
      y: p.y,
      vx: 0,
      vy: -52,
      life: 0.72,
      label: p.type === "pink" ? "+1 ❄" : "+" + value,
    });
    s.caption =
      "Seria " +
      s.combo +
      "  •  mnożnik ×" +
      Math.min(s.combo, 8) +
      (p.type === "pink" ? "  •  +1 strzał" : "");
  }
  function finish() {
    const final = s.i === levels - 1;
    if (s.goals)
      show(
        "lost",
        "Koniec śnieżek",
        "Pozostałe cele: " +
          s.goals +
          ". Przy powtórce wracasz do " +
          s.base +
          " pkt.",
        "Powtórz planszę",
      );
    else
      show(
        final ? "complete" : "won",
        final ? "Brawo, maestro!" : "Brawo!",
        "Premia za zapas śnieżek: " +
          s.shots * 100 +
          " pkt\nŁącznie: " +
          s.score +
          " pkt" +
          (final ? "" : "\n\n" + board(s.i + 1).tip),
        final ? "Zagraj ponownie" : "Dalej • " + board(s.i + 1).name,
      );
    if (!uid || !s.score) return;
    const run = s;
    status.textContent = "Zapisuję wynik…";
    saveOrnaments(uid, s.score, test)
      .then((best) => {
        if (!disposed && run === s)
          status.textContent = "Twój rekord • " + best + " pkt";
      })
      .catch(() => {
        if (!disposed && run === s)
          status.textContent = "Nie udało się zapisać wyniku.";
      });
  }
  function advance() {
    const b = s.ball;
    const p = step(b, s);
    s.phase = b.phase + b.age;
    if (b.warp) {
      b.warp = false;
      s.trail = [];
      burst(b.x, b.y, 14);
      note(17);
    }

    if (p) strike(s, p, b, hit);
    s.trail.push({ x: b.x, y: b.y });
    if (s.trail.length > 12) s.trail.shift();
    if (!s.goals) {
      mode = "finale";
      s.end = s.time + 2.2;
      s.score += s.shots * 100;
      s.caption = s.boss
        ? "Bałwan zagrał ostatnią nutę!"
        : "Wszystkie gwiazdki rozświetlone!";
      [4, 4, 4, 4, 4, 4, 4, 7, 0, 2, 4].forEach((n, j) =>
        note(
          n,
          [0, 0.14, 0.28, 0.56, 0.7, 0.84, 1.12, 1.26, 1.4, 1.54, 1.68][j],
        ),
      );
      burst(b.x, b.y, 45);
      return;
    }
    if (b.y > 545 || b.age > 8) {
      s.ball = null;
      s.trail = [];
      if (!s.shots) {
        finish();
        return;
      }
      mode = "aim";
    }
  }
  function loop(now) {
    const delta = Math.min(0.08, (now - clock) / 1000);
    clock = now;
    s.time += delta;
    if (mode === "aim") s.phase += delta;
    if (mode === "flight") {
      acc += delta;
      while (acc >= dt && mode === "flight") {
        acc -= dt;
        advance();
      }
      if (!cover.hidden) return;
    } else if (mode === "finale") {
      if (s.time >= s.end) {
        finish();
        return;
      }
      if (!s.nextBurst || s.time > s.nextBurst) {
        burst(55 + Math.random() * 250, 70 + Math.random() * 330, 40);
        s.nextBurst = s.time + 0.29;
      }
      stepSlow(s.ball, delta * 0.18);
    }
    for (const v of s.fx) {
      v.life -= delta;
      v.x += delta * v.vx;
      v.y += delta * v.vy;
      if (!v.label) v.vy += delta * 110;
    }
    s.fx = s.fx.filter((v) => v.life > 0);
    render();
    frame = requestAnimationFrame(loop);
  }
  function stepSlow(b, d) {
    b.x += b.vx * d;
    b.y += b.vy * d;
    b.vy += 445 * d;
  }
  function fire() {
    if (mode !== "aim") return;
    unlock();
    s.ball = launch(s.angle, s);
    s.turn++;
    s.shots--;
    s.combo = 0;
    acc = 0;
    mode = "flight";
    s.caption = "♪  " + s.name;
    note(-12);
  }
  const limit = (a) => Math.max(-1.38, Math.min(1.38, a));
  function aim(e) {
    const r = cv.getBoundingClientRect();
    s.angle = limit(
      Math.atan2(
        ((e.clientX - r.left) * 360) / r.width - 180,
        Math.max(1, ((e.clientY - r.top) * 540) / r.height - 40),
      ),
    );
  }
  cv.onpointerdown = (e) => {
    if (mode !== "aim" || held !== null || e.button !== 0) return;
    unlock();
    held = e.pointerId;
    cv.setPointerCapture(held);
    aim(e);
  };
  cv.onpointermove = (e) => {
    if (held === e.pointerId) aim(e);
  };
  cv.onpointerup = (e) => {
    if (held === e.pointerId) {
      held = null;
      aim(e);
      fire();
    }
  };
  cv.onlostpointercapture = cv.onpointercancel = (e) => {
    if (held === e.pointerId) held = null;
  };
  cv.oncontextmenu = (e) => e.preventDefault();
  function keys(e) {
    if (!cover.hidden) return;
    if (e.code === "KeyP") {
      suspend();
      return;
    }
    if (!["ArrowLeft", "ArrowRight", "Space"].includes(e.code)) return;
    e.preventDefault();
    if (mode !== "aim") return;
    if (e.code === "Space") {
      if (!e.repeat) fire();
    } else
      s.angle = limit(s.angle + (e.code === "ArrowRight" ? 0.025 : -0.025));
  }
  q(".ranking").onclick = () => {
    q(".ice-menu").hidden = true;
    q(".ice-more").hidden = false;
    const list = q("ol");
    list.textContent = "Ładowanie…";
    stop = watchOrnaments(
      test,
      (rows) => {
        list.replaceChildren();
        if (!rows.length) list.textContent = "Zagraj o pierwszy wynik!";
        for (const row of rows) {
          const li = document.createElement("li");
          li.textContent = row.name + " • " + row.score + " pkt";
          list.append(li);
        }
      },
      () => (list.textContent = "Nie udało się pobrać rankingu."),
    );
  };
  q(".ice-more button").onclick = () => {
    stop?.();
    stop = null;
    q(".ice-menu").hidden = false;
    q(".ice-more").hidden = true;
  };
  function visibility() {
    if (document.hidden) suspend();
  }
  document.addEventListener("keydown", keys);
  document.addEventListener("visibilitychange", visibility);
  window.addEventListener("blur", suspend);
  setup(0, 0);
  show(
    "intro",
    "Bombkowa symfonia",
    "Traf wszystkie złote gwiazdki. Przesuń palec, żeby wycelować, i puść, aby strzelić.\n\nMiętowa bombka rozbija sąsiednie. Różowa daje dodatkową śnieżkę. Im dłuższa seria, tym więcej punktów!",
    "Zagraj",
  );
  return () => {
    disposed = true;
    cancelAnimationFrame(frame);
    stop?.();
    audio?.close();
    document.removeEventListener("keydown", keys);
    document.removeEventListener("visibilitychange", visibility);
    window.removeEventListener("blur", suspend);
  };
}
