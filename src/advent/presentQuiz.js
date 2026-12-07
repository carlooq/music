import { mountTower } from "./tower.js";

const questions = [
  ["W Islandii istnieje tradycja nazywana „świąteczną powodzią książek” – ludzie obdarowują się książkami, a Wigilię spędzają na czytaniu.", true,
    "Ta tradycja nazywa się Jólabókaflóð, czyli „świąteczna powódź książek”. Przed Bożym Narodzeniem islandzkie księgarnie i wydawnictwa przeżywają intensywny okres, a wiele osób właśnie książkę wybiera jako prezent pod choinkę. Wigilijny wieczór często spędza się na czytaniu, najlepiej z kubkiem gorącej czekolady."],
  ["W Japonii unika się wręczania prezentów w liczbie czterech ze względu na skojarzenie tej liczby ze śmiercią.", true,
    "W języku japońskim jedna z wymów liczby cztery – shi – brzmi tak samo jak słowo oznaczające śmierć. Z tego powodu czwórka bywa uznawana za pechową. Unika się jej nie tylko przy wręczaniu prezentów, ale czasem również w numeracji pięter czy pokoi."],
  ["W Chinach przyjęte jest, że prezent należy otworzyć od razu przy osobie, która go wręczyła.", false,
    "W tradycyjnej chińskiej etykiecie często przyjmuje się, że prezentu nie otwiera się od razu przy osobie obdarowującej, chyba że sama do tego zachęci. To sposób na okazanie skromności i uniknięcie skupiania uwagi na wartości podarunku."],
  ["W Chinach podarowanie komuś zegara jest uznawane za życzenie mu długiego i szczęśliwego życia.", false,
    "Wręczanie zegarów jest w Chinach uznawane za nietakt. Wyrażenie oznaczające podarowanie zegara brzmi podobnie do zwrotu odnoszącego się do towarzyszenia komuś w ostatniej drodze. Z tego powodu taki prezent może mieć bardzo nieprzyjemne skojarzenia."],
  ["W Wielkopolsce dzieci mogą czekać na prezenty od Gwiazdora, a na Górnym Śląsku od Dzieciątka.", true,
    "Polska ma całkiem sporą galerię świątecznych postaci! W zależności od regionu prezenty mogą przynosić również Aniołek, Gwiazdka czy Dziadek Mróz. Tradycje różnią się nawet między sąsiednimi miejscowościami."],
  ["W USA wiesza się na choince ozdobę w kształcie jabłka. Kto znajdzie ją jako pierwszy, ma zapewnione szczęście przez cały kolejny rok.", false,
    "Chodzi o ozdobę w kształcie ogórka, znaną jako Christmas pickle. Według popularnej tradycji osoba, która jako pierwsza znajdzie ją na choince, ma mieć szczęście w nadchodzącym roku lub otrzymać dodatkowy prezent. Pochodzenie tego zwyczaju w USA nie jest jednak do końca jasne."],
  ["W portugalskim mieście Braga istnieje zwyczaj nazywany „Bananeiro”. W Wigilię mieszkańcy spotykają się, aby wspólnie zjeść banana i wypić kieliszek wina.", true,
    "Spotkanie odbywa się przy Casa das Bananas, gdzie mieszkańcy i odwiedzający zbierają się w wigilijny dzień. Do banana tradycyjnie podaje się słodkie wino Moscatel. Z niewielkiego lokalnego zwyczaju powstało wydarzenie, które przyciąga tłumy!"],
  ["W Katalonii dzieci opiekują się przed świętami drewnianym pieńkiem, karmią go i przykrywają kocykiem, a w Wigilię uderzają go kijem, żeby „wydał” słodycze i prezenty.", true,
    "To katalońska tradycja Caga Tió. Pieniek ma namalowaną buzię, a dzieci przez kilka dni karmią go i przykrywają kocykiem. W Wigilię uderzają go kijami, śpiewając specjalną piosenkę, aż spod kocyka pojawiają się słodycze i drobne upominki. Tak, naprawdę! XDD"],
  ["W Danii istnieje zwyczaj chowania małego prezentu pod talerzem jednego z gości podczas kolacji wigilijnej. Osoba, która go znajdzie, może zatrzymać go na własność.", false,
    "W Danii istnieje podobna tradycja, ale zamiast prezentu pod talerzem ukrywa się migdał w deserze ryżowym risalamande. Osoba, która go znajdzie, otrzymuje specjalny upominek nazywany mandelgave."],
  ["Na Islandii istnieje legenda o ogromnym świątecznym kocie, który przynosi prezenty dzieciom, jeśli przez cały rok były grzeczne.", false,
    "Aż chciałoby się, żeby tak było! 😂 W rzeczywistości islandzki Jólakötturinn, czyli Świąteczny Kot, to dość mroczna postać z folkloru. Według legendy pożera ludzi, którzy nie dostali na Boże Narodzenie nowych ubrań. Zdecydowanie nie jest to typowy świąteczny pupil!"],
];

export function mountPresentDay(host) {
  let stopTower;
  function menu() {
    stopTower?.();
    stopTower = undefined;
    host.innerHTML = `<article class="santa-letter">
      <p>🎁 Zanim przejdziemy do kolejnej świątecznej gry, mamy dla Was kilka zagadek! Tym razem sprawdzimy, ile wiecie o prezentach i bożonarodzeniowych zwyczajach z różnych stron świata.</p>
      <p>Przygotowaliśmy stwierdzenia, które mogą brzmieć znajomo, dziwnie, a czasem wręcz niewiarygodnie. Waszym zadaniem będzie zdecydować: prawda czy fałsz?</p>
      <p>Nie dajcie się zwieść pozorom – niektóre historie naprawdę potrafią zaskoczyć! 😉</p>
    </article><div class="duet-menu"><button class="back quiz">🎁 Prezentowe prawda czy fałsz?</button><button class="back tower">Wieża prezentów</button></div>`;
    host.querySelector(".quiz").onclick = startQuiz;
    host.querySelector(".tower").onclick = () => {
      host.innerHTML = '<div class="tower-slot"></div>';
      stopTower = mountTower(host.firstElementChild);
      addBack();
    };
  }
  function addBack() {
    const button = document.createElement("button");
    button.className = "back";
    button.textContent = "← Wybór zabawy";
    button.onclick = () => { menu(); host.querySelector(".quiz").focus(); };
    host.append(button);
  }
  function startQuiz() {
    let index = 0, points = 0;
    function ask() {
      const [statement, truth, explanation] = questions[index];
      const last = index === questions.length - 1;
      host.innerHTML = `<section class="duet-quiz"><small>🎁 Prezentowe prawda czy fałsz? · ${index + 1} / ${questions.length}</small>
        <h3 tabindex="-1"></h3><div class="duet-options"><button class="back">Prawda</button><button class="back">Fałsz</button></div>
        <div role="status"></div><button class="back next" hidden>${last ? "Zobacz wynik" : "Następne pytanie"}</button></section>`;
      addBack();
      const heading = host.querySelector("h3");
      heading.textContent = statement;
      heading.focus();
      const buttons = [...host.querySelectorAll(".duet-options button")];
      const next = host.querySelector(".next");
      let answered = false;
      buttons.forEach((button, i) => {
        button.onclick = () => {
          if (answered) return;
          answered = true;
          const correct = (i === 0) === truth;
          if (correct) points++;
          const rightButton = buttons[truth ? 0 : 1];
          for (const option of buttons) option.disabled = true;
          rightButton.classList.add("correct");
          rightButton.append(" · ✓ Poprawna odpowiedź");
          if (!correct) {
            button.classList.add("incorrect");
            button.append(" · ✗ Błędna odpowiedź");
          }
          const status = host.querySelector('[role="status"]');
          const verdict = document.createElement("strong"), note = document.createElement("p");
          verdict.textContent = (correct ? "Dobra odpowiedź! " : "Błędna odpowiedź. Poprawna odpowiedź: ") + (truth ? "PRAWDA" : "FAŁSZ");
          note.textContent = (truth ? "Ciekawostka: " : "Wyjaśnienie: ") + explanation;
          status.append(verdict, note);
          next.hidden = false;
        };
      });
      next.onclick = () => {
        if (!answered) return;
        if (!last) { index++; ask(); return; }
        host.innerHTML = `<section class="duet-quiz"><h3 tabindex="-1">Twój wynik: ${points} / ${questions.length}</h3><button class="back again">Zagraj ponownie</button></section>`;
        host.querySelector("h3").focus();
        host.querySelector(".again").onclick = startQuiz;
        addBack();
      };
    }
    ask();
  }
  menu();
  return () => { stopTower?.(); host.replaceChildren(); };
}
