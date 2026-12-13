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

export function mountCrossword(host, key) {
  let stored = [];
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(data)) stored = data;
  } catch {}
  const answers = entries.map((entry,i) => entry.slice(1).includes(stored[i]) ? stored[i] : "");
  host.innerHTML = `<section class="cw">
    <div class="cw-top"><b>✦ Hasło główne</b><span></span></div>
    <div class="cw-secret"></div>
    <form>
      <label for="cw-answer"></label>
      <div class="cw-entry"><input id="cw-answer" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false" required>
      <button class="back">Sprawdź</button></div>
      <p role="status"></p>
      <div class="cw-nav"><button type="button" class="back">‹ Poprzednie</button><button type="button" class="back">Następne ›</button></div>
    </form>
    <div class="cw-board" aria-label="Wybierz hasło"></div>
  </section>`;
  const get = selector => host.querySelector(selector);
  const input = get("input"), status = get("[role=status]"), board = get(".cw-board");
  const rows = entries.map(([clue], i) => {
    const row = document.createElement("button");
    row.type = "button";
    row.onclick = () => select(i);
    board.append(row);
    return row;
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
  let current = 0;
  function paint() {
    const count = answers.filter(Boolean).length;
    get(".cw-top span").textContent = count + " / 26";
    order.forEach((number, position) => {
      const index = number-1;
      const row = rows[index], answer = answers[index];
      const word = answer || entries[index][1];
      const highlight = word.indexOf(letters[position]);
      slots[position].textContent = answer ? letters[position] : "·";
      // Read the central column from top to bottom, keeping the original clue numbers.
      row.style.order = position;
      row.style.setProperty("--start", 10 - (number === 7 ? word.length : highlight));
      row.classList.toggle("solved", !!answer);
      row.setAttribute("aria-label", number+". "+entries[index][0]+(answer?" "+answer:""));
      row.innerHTML = "<small>"+number+"</small>";
      for (let j=0; j<word.length; j++) {
        const cell = document.createElement("span");
        if (j === highlight) cell.className = "gold";
        cell.textContent = answer[j] || "";
        row.append(cell);
      }
      if (number === 7) row.insertAdjacentHTML("beforeend", '<span class="gold">'+(answer?"Ż":"★")+'</span>');
    });
    if (count === entries.length) {
      get("form").hidden = true;
      get(".cw-secret").setAttribute("aria-label",phrase);
      get(".cw-top b").textContent = "🎄 Brawo! Krzyżówka rozwiązana!";
      rows.forEach(row => row.disabled = true);
      host.closest("dialog")?.scrollTo(0,0);
    }
  }
  function select(index, feedback="") {
    current = index;
    const [clue,...options] = entries[index];
    const lengths = [...new Set(options.map(word=>word.length))].sort((a,b)=>a-b);
    get("label").textContent = (index+1)+". "+clue;
    input.placeholder = lengths.join(" lub ")+" liter";
    input.value = answers[index];
    input.disabled = !!answers[index];
    get(".cw-entry button").disabled = !!answers[index];
    status.textContent = feedback || (answers[index]?"✓ Rozwiązane":index===6?"Za to hasło otrzymasz bonusową literę.":"Złote pola odsłaniają hasło główne.");
    rows.forEach((row,i)=>row.classList.toggle("active",i===index));
    const top = rows[index].offsetTop;
    board.scrollTop = Math.max(0,top-board.clientHeight/2);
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
    select(index,"✓ "+match+" · Odkrywasz literę "+letters[order.indexOf(current+1)]+"!");
    input.focus({preventScroll:true});
  };
  paint();
  if (answers.includes("")) {
    select(answers.indexOf(""));
    requestAnimationFrame(() => {
      if (board.isConnected) board.scrollTop = Math.max(0,rows[current].offsetTop-board.clientHeight/2);
    });
  }
  return () => host.replaceChildren();
}
