import { currentPlayer, saveLesson, watchLesson } from "./scores.js";
import courses from "./languages.json";

const flags = ["🇬🇧", "🇪🇸", "🇵🇹", "🇩🇪", "🇮🇹"];
function shuffle(items) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function lesson(course) {
  const selected = shuffle(course.rows);
  const ten = selected.slice(0, 10);
  // Keep the five-language greeting optional. Include a solo question in every language.
  if (course.name === "Zaawansowany") {
    const missing = flags.filter(flag => !ten.some(([text]) => text.startsWith(flag)));
    for (const flag of missing) {
      const replacement = selected.find(([text]) => text.startsWith(flag));
      const extra = ten.findIndex(([text]) => {
        const lang = flags.find(f => text.startsWith(f));
        return lang && ten.filter(([q]) => q.startsWith(lang)).length > 1;
      });
      ten[extra] = replacement;
    }
  }
  return shuffle(ten).map(([prompt, choices, key]) => ({
    prompt, options: shuffle(choices), answer: choices[key]
  }));
}

const owl = `<svg class="lex-owl" viewBox="0 0 120 108" aria-hidden="true">
 <path fill="#eaaf55" d="M37 89h16v13H37zm30 0h16v13H67z"/>
 <path fill="#218e8b" d="M23 27Q6 63 17 86L6 95Q25 99 34 85Q60 107 86 85Q95 99 114 95L103 86Q114 63 97 27Z"/>
 <ellipse cx="60" cy="68" rx="33" ry="29" fill="#9be6c5"/>
 <path fill="#e33d59" d="M79 72l18 25-16 7-13-25z"/>
 <rect x="22" y="65" width="76" height="13" rx="7" fill="#ff516b"/>
 <path fill="#f3ffea" d="M60 34C22 3 6 65 43 65Q59 65 60 59Q68 67 83 63C116 49 85 10 60 34"/>
 <g fill="#12223f"><circle cx="44" cy="47" r="10"/><circle cx="76" cy="47" r="10"/></g>
 <g fill="white"><circle cx="47" cy="44" r="3"/><circle cx="79" cy="44" r="3"/></g>
 <path fill="#ffc34f" d="M51 53q9-9 18 0l-9 10z"/>
 <path fill="#f04665" d="M26 27Q39 -15 85 9L108 29 82 20 91 28Z"/>
 <rect x="22" y="21" width="75" height="11" rx="6" fill="white"/><circle cx="107" cy="29" r="9" fill="white"/>
 </svg>`;

export function mountLanguages(host, test = false) {
  host.innerHTML = `<article class="santa-letter">
    <small>Biegun Północny, 23 grudnia 2026 r.</small>
    <h3>Ho, ho, ho! Kochani Uczestnicy! 🎅</h3>
    <p>Wygląda na to, że nasz kalendarz adwentowy Santazia powoli dobiega końca! Chciałem Wam bardzo podziękować, że przez te ostatnie dni tak chętnie zaglądaliście do kolejnych okienek, podejmowaliście wyzwania i byliście częścią tej świątecznej przygody. Elfy donoszą mi, że nie brakowało zaangażowania, a ja z przyjemnością obserwowałem Wasze postępy!</p>
    <p>Mam też pewne poufne informacje z elfiej centrali… Podobno całkiem sporo czasu spędzacie na nauce języków z pewną zieloną sową! 🦉 Bardzo mnie to cieszy! Nauka nowych słów, poznawanie języków i zdobywanie wiedzy to przecież świetna sprawa. Warto rozwijać swoje umiejętności – nawet wtedy, gdy dookoła tyle świątecznych pokus!</p>
    <p>Dlatego przygotowałem dla Was coś specjalnego…</p>
    <p>Dziś w Santazii czeka na Was wyjątkowy świąteczny collab – językowa lekcja w wydaniu Hitsteriady! 🎄 Takiego połączenia nie znajdziecie w żadnej aplikacji. Tylko u nas możecie sprawdzić swoją znajomość języków w świątecznym wydaniu!</p>
    <p>Wybierzcie swój język, zmierzcie się ze świątecznymi zagadkami i sprawdźcie, ile punktów uda Wam się zdobyć. A jeśli ktoś ma ochotę na prawdziwe językowe wyzwanie, czeka również poziom zaawansowany – ze wszystkimi językami!</p>
    <p>Nie zapomnijcie, że to już jedna z ostatnich okazji, by zajrzeć do naszego kalendarza. Korzystajcie, bawcie się dobrze i pokażcie, na co Was stać!</p>
    <p>Ściskam Was mocno i życzę mnóstwa świątecznej radości!</p>
    <p class="santa-sign">Wasz Święty Mikołaj 🎅</p>
    <p>P.S. Elfy twierdzą, że znają już wszystkie świąteczne słówka. Mikołaj nie byłby tego taki pewien… XD</p>
  </article><button class="back">Rozpocznij lekcję →</button>`;

  const find = sel => host.querySelector(sel);
  const codes = ["en", "es", "pt", "de", "it", "mixed"];
  const rankButton = '<button class="lex-rank">🏆 Ranking' + (test ? " testowy" : "") + '</button>';
  let course, round, index, score, uid, result, unsubscribe;
  function ranking(selected, back) {
    screen(`<small>TOP 20 · ${test ? "TRYB TESTOWY" : "SANTAZIA"}</small>
      <h3>🏆 Ranking</h3>
      <select aria-label="Wybierz ranking">${courses.map((c,i) =>
        `<option value="${codes[i]}">${flags[i] || "🌍"} ${c.name}</option>`).join("")}</select>
      <div class="lex-table" aria-live="polite"></div>
      <button class="lex-back">← Wróć</button>`);
    const table = find(".lex-table"), select = find("select");
    select.selectedIndex = courses.indexOf(selected);
    function load() {
      unsubscribe?.();
      const code = select.value;
      table.textContent = "Wczytuję wyniki…";
      unsubscribe = watchLesson(test, code, rows => {
        if (select.value !== code) return;
        table.replaceChildren();
        if (!rows.length) table.textContent = "Brak wyników. Zagraj jako pierwszy!";
        let place = 1;
        rows.forEach((row,i) => {
          if (i && rows[i-1].score !== row.score) place = i+1;
          const line = document.createElement("div");
          const me = row.uid === currentPlayer();
          if (me) line.className = "lex-me";
          for (const value of [place+".", row.name+(me?" (Ty)":""), row.score+"/10"]) {
            const cell = document.createElement("span");
            cell.textContent = value;
            line.append(cell);
          }
          table.append(line);
        });
      }, () => {
        if (select.value === code) table.textContent = "Nie udało się pobrać wyników.";
      });
    }
    select.onchange = load;
    find(".lex-back").onclick = back;
    load();
  }
  function record() {
    const attempt = {message: "Zapisuję wynik…"};
    result = attempt;
    if (!uid) {
      attempt.message = "Zaloguj się, aby zapisywać wyniki.";
      return;
    }
    function show(message) {
      attempt.message = message;
      if (result === attempt && find(".lex-record")) find(".lex-record").textContent = message;
    }
    saveLesson(uid, score, test, codes[courses.indexOf(course)])
      .then(best => show("Twój rekord • "+best+"/10"))
      .catch(() => show("Nie udało się zapisać wyniku."));
  }
  function screen(content) {
    unsubscribe?.();
    unsubscribe = null;
    host.innerHTML = '<section class="lex">'+content+'</section>';
    host.closest(".detail")?.scrollTo(0,0);
  }
  function choose() {
    screen(`<header>${owl}<div><small>SANTAZIA · 23 XII</small><h3>Wybierz lekcję</h3></div></header>
      <p>10 pytań • 1 punkt za trafienie</p>
      <div class="lex-grid">${courses.map((c,i)=>`<button data-course="${i}"><span>${flags[i] || "🌍"}</span>${c.name}${i===5?"<em>5 języków</em>":""}</button>`).join("")}</div>${rankButton}`);
    find(".lex-rank").onclick = () => ranking(course || courses[0], choose);
    host.querySelectorAll("[data-course]").forEach((btn,i) => {
      btn.onclick = () => { course = courses[i]; start(); };
    });
  }
  function start() {
    uid = currentPlayer();
    result = null;
    round = lesson(course);
    score = index = 0;
    question();
  }
  function question() {
    const {prompt, options, answer} = round[index];
    screen(`<div class="lex-meta"><small>${course.name} · ${index+1}/10</small><b>★ ${score} pkt</b></div>
      <progress value="${index+1}" max="10"></progress>
      <header>${owl}<h3>${prompt}</h3></header>
      <div class="lex-options"></div><div role="status"></div>
      <button class="lex-next" hidden>${index===9?"Zobacz wynik":"Dalej →"}</button>`);
    const status = find("[role=status]"), next = find(".lex-next");
    options.forEach((value,i) => {
      const btn = document.createElement("button");
      btn.innerHTML = "<b>"+"ABC"[i]+"</b><span></span>";
      btn.querySelector("span").textContent = value.replaceAll(" – ","\n");
      find(".lex-options").append(btn);
      btn.onclick = () => {
        if (!next.hidden) return;
        host.querySelectorAll(".lex-options button").forEach(b=>b.disabled=true);
        const ok = value === answer;
        if (ok) score++;
        if (index === round.length-1) record();
        btn.className = ok ? "lex-good" : "lex-bad";
        find(".lex-meta b").textContent = "★ "+score+" pkt";
        status.textContent = ok ? "✓ Dobra odpowiedź! +1 pkt" : "✕ Błędna odpowiedź. Poprawna to "+ "ABC"[options.indexOf(answer)]+" - "+answer;
        next.hidden = false;
        next.scrollIntoView({block:"nearest"});
      };
    });
    next.onclick = () => { if (++index < round.length) question(); else finish(); };
  }
  function finish() {
    screen(`${owl}<small>${course.name}</small><h3>${score===10?"Wszystko poprawnie!":"Lekcja ukończona!"}</h3>
      <strong>${score} / 10 pkt</strong>
      <p class="lex-record" role="status"></p>${rankButton}
      <button class="lex-next">Zagraj ponownie</button><button class="lex-back">Wybierz inny język</button>`);
    find(".lex-record").textContent = result.message;
    find(".lex-rank").onclick = () => ranking(course, finish);
    find(".lex-next").onclick = start;
    find(".lex-back").onclick = choose;
  }
  find(".back").onclick = choose;
  return () => { unsubscribe?.(); host.replaceChildren(); };
}
