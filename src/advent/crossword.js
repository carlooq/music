const entries = [
  ["Najlepiej smakuje na zimno, szczególnie na śniadanie.", "PARÓWKA"],
  ["Klub piłkarski z Wiązowny.", "ADVIT"],
  ["Dokończ powiedzenie: „Myślenie…”", "KONIA"],
  ["Zrobione bez pomyślunku.", "FAJANS"],
  ["Sklep budowlany, w którym można śpiewać kolędy od serca do ucha.", "CASTORAMA"],
  ["Niebieski pasażer na gapę, ukryty w Twojej walizce.", "CIAP"],
  ["Świętuje urodziny w marcu. Wystarczy jedno imię.", "MICHALINA", "KRYSTYNA", "TYMOTEUSZ"],
  ["Pacjent, któremu zamiast naprawy zaleca się chwilę wytchnienia.", "KOMPUTEREK"],
  ["Wigilijny przysmak, którego najwięksi fani mają w imionach litery „R*Y*T*S*K”.", "KUTIA"],
  ["Brendel po małej obróbce kuchennej.", "BLENDER"],
  ["Nowy lokator, który jako pierwszy zasłużył na miano domowego pupila.", "KURA"],
  ["Suszona, w kompocie lub na czterech łapach.", "FIGA"],
  ["Jedna z tych ról, w których nie trzeba znać tekstu, ale trzeba odpowiednio wyglądać.", "KUROPATWA"],
  ["Francuska dama, która zadomowiła się w rodzinie.", "MEGANKA"],
  ["Dżentelmen, który zamiast wizytówki zostawia po sobie papierek.", "MISTERRON"],
  ["Towarzyszka grudniowego odliczania, zamknięta w saszetce.", "IRVING"],
  ["Klub, którego nazwa w pewnych ustach brzmi nieco inaczej niż w oryginale.", "BARFELONA"],
  ["Piłkarze z Mediolanu, którym czasem daleko do zachwytów.", "PATAŁACHY"],
  ["Królewskie osiedle bez pałacu.", "MICHAŁÓW"],
  ["Osiedle babć.", "PLANTY"],
  ["Pierwszy człon nazwy bąbelkowego towarzysza świętowania.", "TRELE"],
  ["Częstotliwość, na której można spotkać rodzinne upodobania.", "PLUS"],
  ["Powstają zespołowo, choć każdy wie, za co odpowiada.", "PIEROGI"],
  ["Przynieś, udekoruj i miej nadzieję, że Twoje dzieło zachwyci jury.", "PIERNIKI", "PIERNICZKI"],
  ["Każda litera zrobiła o dwa kroki w alfabecie. Odkryj jedną z rodzinnych ksywek. ŻYNB IYNB", "ZULAGULA"],
  ["Zawsze w torbie nietolerancyjnego.", "LACTOCONTROL"]
];

const phrase = "WIGILIA W GRONIE NAJBLIŻSZYCH";
const order = [19,2,16,24,21,12,26,13,14,1,5,3,23,8,15,11,4,17,10,9,7,22,25,20,6,18];
const letters = phrase.replaceAll(" ", "");
const normalize = value => value.toUpperCase().normalize("NFD").replace(/\p{M}|\s/gu, "").replaceAll("Ł","L");

// Clue column, row and direction (0 across, 1 down).
const layout = [
  [7, 10, 1], [11, 10, 1], [0, 2, 0], [14, 13, 1], [8, 2, 1],
  [14, 12, 0], [7, 21, 0], [1, 1, 1], [4, 12, 1], [5, 4, 1],
  [6, 16, 1], [4, 0, 1], [2, 11, 0], [0, 17, 0], [13, 2, 1],
  [11, 8, 0], [16, 0, 1], [8, 15, 0], [10, 3, 1], [17, 9, 1],
  [0, 7, 0], [1, 14, 0], [9, 14, 1], [3, 4, 1], [10, 17, 0],
  [4, 6, 0]
];
const captions = [
  "Zimna na śniadanie", "Klub z Wiązowny", "Myślenie…", "Bez namysłu",
  "Kolędy w sklepie", "Pasażer w walizce", "Urodziny w marcu", "Pacjent na urlopie",
  "R*Y*T*S*K", "Brendel w kuchni", "Pierwszy pupil", "Owoc lub pupil",
  "Rola bez tekstu", "Dama z Francji", "Zostawia papierek", "Grudniowa saszetka",
  "Klub po naszemu", "Z Mediolanu", "Królewskie osiedle", "Osiedle babć",
  "Bąbelki na start", "Rodzinna fala", "Lepione razem", "Ozdób dla jury",
  "ŻYNB IYNB", "W torbie zawsze"
];

export function mountCrossword(host, key) {
  let stored = [];
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(data)) stored = data;
  } catch {}
  const answers = entries.map((entry,i) => entry.slice(1).includes(stored[i]) ? stored[i] : "");
  host.innerHTML = `<section class="cw">
    <div class="cw-tools">
      <button class="cw-toggle" type="button" aria-expanded="false" aria-controls="cw-secret">✦ Hasło główne</button>
      <span class="cw-count"></span>
      <button type="button" class="back cw-zoom">＋ Powiększ</button>
    </div>
    <div class="cw-secret" id="cw-secret" hidden></div>
    <div class="cw-scroll"><div class="cw-board overview" aria-label="Krzyżówka panoramiczna"></div></div>
    <form>
      <label for="cw-answer"></label>
      <div class="cw-pattern" aria-hidden="true"></div>
      <div class="cw-entry"><input id="cw-answer" enterkeyhint="done" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false" required>
      <button class="back">Sprawdź</button></div>
      <p role="status"></p>
      <div class="cw-nav"><button type="button" class="back">‹ Poprzednie</button><button type="button" class="back">Następne ›</button></div>
    </form>
  </section>`;
  const get = selector => host.querySelector(selector);
  const input = get("input"), status = get("[role=status]"), board = get(".cw-board");
  const viewport = get(".cw-scroll");
  const cells = new Map();
  const clues = [];
  let current = 0;
  function buttonAt(x,y) {
    const button = document.createElement("button");
    button.type = "button";
    button.style.gridArea = (y+1)+" / "+(x+1);
    board.append(button);
    return button;
  }
  const paths = layout.map(([x,y,down],i) => {
    const clue = buttonAt(x,y);
    clues.push(clue);
    clue.className = "cw-clue";
    clue.innerHTML = "<span>"+captions[i]+"</span><b>"+(i+1)+(down?" ↓":" →")+"</b>";
    clue.setAttribute("aria-label", (i+1)+". "+entries[i][0]+(down?" Pionowo":" Poziomo"));
    clue.onclick = () => select(i);
    return Array.from(entries[i][1], (letter,j) => {
      const col = x + (down ? 0 : j+1), row = y + (down ? j+1 : 0);
      const id = row*19+col;
      if (!cells.has(id)) {
        const button = buttonAt(col,row);
        const owners = [];
        button.tabIndex = -1;
        button.onclick = () => {
          const index = owners.indexOf(current);
          select(owners[(index+1)%owners.length]);
        };
        cells.set(id,{button,owners,letter});
      }
      const cell = cells.get(id);
      cell.owners.push(i);
      if (j === entries[i][1].indexOf(letters[order.indexOf(i+1)])) cell.button.classList.add("gold");
      return cell;
    });
  });
  const slots = [];
  for (const word of phrase.split(" ")) {
    const group = document.createElement("span");
    for (const letter of word) {
      const tile = document.createElement("b");
      group.append(tile);
      slots.push(tile);
    }
    get(".cw-secret").append(group);
  }
  function paint() {
    const count = answers.filter(Boolean).length;
    get(".cw-count").textContent = count + " / 26";
    order.forEach((number,position) => {
      slots[position].textContent = answers[number-1] ? letters[position] : "·";
    });
    clues.forEach((clue,i) => clue.classList.toggle("solved",!!answers[i]));
    for (const {button,owners,letter} of cells.values()) {
      button.textContent = owners.some(i=>answers[i]) ? letter : "";
      button.setAttribute("aria-label","Hasło "+owners.map(i=>i+1).join(" lub ")+" "+button.textContent);
    }
    if (count === entries.length) {
      get("form").hidden = true;
      get(".cw-secret").setAttribute("aria-label",phrase);
      toggle.textContent = "🎄 Brawo!";
      toggle.disabled = true;
      showSecret(true);
      board.classList.add("overview");
      zoom.textContent = "＋ Powiększ";
      board.querySelectorAll("button").forEach(button=>{button.disabled=true;button.classList.remove("active");});
      host.closest("dialog")?.scrollTo(0,0);
    }
  }
  const toggle = get(".cw-toggle");
  function showSecret(visible) {
    get(".cw-secret").hidden = !visible;
    toggle.setAttribute("aria-expanded", String(visible));
  }
  toggle.onclick = () => showSecret(get(".cw-secret").hidden);
  function center() {
    if (board.classList.contains("overview")) return;
    const clue = clues[current];
    viewport.scrollLeft = clue.offsetLeft - viewport.clientWidth*.18;
    viewport.scrollTop = clue.offsetTop - viewport.clientHeight*.18;
  }
  const zoom = get(".cw-zoom");
  zoom.onclick = () => {
    const overview = board.classList.toggle("overview");
    zoom.textContent = overview ? "＋ Powiększ" : "Cała plansza";
    if (!overview) center();
  };
  function showPattern() {
    const draft = input.value.toUpperCase().replace(/\s/g,"");
    get(".cw-pattern").textContent = paths[current].map(({button},j)=>button.textContent || draft[j] || "·").join(" ");
  }
  input.oninput = showPattern;
  function select(index, feedback="") {
    current = index;
    const [clue,...options] = entries[index];
    const lengths = [...new Set(options.map(word=>word.length))].sort((a,b)=>a-b);
    get("label").textContent = (index+1)+(layout[index][2]?" ↓ ":" → ")+clue;
    input.placeholder = lengths.join(" lub ")+" liter";
    input.value = answers[index];
    input.disabled = !!answers[index];
    get(".cw-entry button").disabled = !!answers[index];
    status.textContent = feedback || (answers[index]?"✓ Rozwiązane":index===6?"Za to hasło otrzymasz bonusową literę.":"Złote pola odsłaniają hasło główne.");
    clues.forEach((clue,i)=>clue.classList.toggle("active",i===index));
    for (const {button,owners} of cells.values()) button.classList.toggle("active",owners.includes(index));
    showPattern();
    center();
  }
  const [prev,next] = host.querySelectorAll(".cw-nav button");
  prev.onclick = () => select((current+entries.length-1)%entries.length);
  next.onclick = () => select((current+1)%entries.length);
  get("form").onsubmit = event => {
    event.preventDefault();
    if (answers[current]) return;
    const guess = normalize(input.value);
    const match = entries[current].slice(1).find(word=>normalize(word)===guess);
    if (!match) {
      status.textContent = "✗ To hasło nie pasuje. Spróbuj jeszcze raz.";
      input.select();
      return;
    }
    answers[current] = match;
    try { localStorage.setItem(key,JSON.stringify(answers)); } catch {}
    paint();
    if (answers.every(Boolean)) return;
    let index = current;
    do { index = (index+1)%entries.length; } while (answers[index]);
    const gridWord = entries[current][1];
    const note = match === gridWord ? "Odkrywasz literę "+letters[order.indexOf(current+1)]+"!" : "Na planszy pasuje "+gridWord+".";
    select(index,"✓ "+match+" · "+note);
    input.focus({preventScroll:true});
  };
  paint();
  if (answers.includes("")) {
    select(answers.indexOf(""));
  }
  // Mobile keyboards can shrink the visual viewport without resizing the page.
  const visual = globalThis.visualViewport;
  const dialog = host.closest("dialog");
  function fit() {
    if (!dialog || !visual || visual.scale !== 1) return;
    dialog.style.setProperty("--cw-height", visual.height+"px");
    dialog.style.setProperty("--cw-top", visual.offsetTop+"px");
    center();
  }
  visual?.addEventListener("resize", fit);
  visual?.addEventListener("scroll", fit);
  fit();
  return () => {
    visual?.removeEventListener("resize", fit);
    visual?.removeEventListener("scroll", fit);
    dialog?.style.removeProperty("--cw-height");
    dialog?.style.removeProperty("--cw-top");
    host.replaceChildren();
  };
}
