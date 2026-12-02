import { mountPairs } from "./pairs.js";

const questions = [
  ["Rudolf i… Jak ma na imię ukochana czerwononosego renifera?", ["Clarice","Vixen","Holly","Noelle"],0],
  ["Kermit i… Która z Muppetów jest zakochana w Kermicie?", ["Miss Piggy","Minnie","Sally","Betty"],0],
  ["Jack Skellington i… Kto jest jego ukochaną w „Miasteczku Halloween”?", ["Emily","Sally","Victoria","Lucy"],1],
  ["Wham! to duet George’a Michaela i…", ["Andrew Ridgeleya","Paula McCartneya","Phila Collinsa","Eltona Johna"],0],
  ["Harry i… Jak ma na imię drugi włamywacz z „Kevina samego w domu”?", ["Buzz","Marley","Marv","Fuller"],2],
  ["Buddy i… W kim zakochuje się bohater filmu „Elf”?", ["Karen","Jovie","Holly","Sarah"],1],
  ["Mikołaj i… Jak nazywamy jego żonę?", ["Pani Mikołajowa","Pani Zima","Królowa Śniegu","Śnieżynka"],0],
  ["Jamie i… Komu oświadcza się pisarz w filmie „To właśnie miłość”?", ["Natalie","Sarah","Aurelia","Juliet"],2],
  ["Ebenezer Scrooge i… Jak nazywał się jego zmarły wspólnik?", ["Fred","Jacob Marley","Bob Cratchit","Tiny Tim"],1],
  ["Bing Crosby i… Kto zaśpiewał z nim „Peace on Earth/Little Drummer Boy”?", ["Frank Sinatra","Dean Martin","David Bowie","Elvis Presley"],2],
];

export function mountDuetsDay(host) {
  let stopPairs;
  function menu() {
    stopPairs?.(); stopPairs = undefined;
    host.innerHTML = '<div class="duet-menu"><button class="back memory">Świąteczne pary · gra pamięciowa</button><button class="back quiz">Dokończ świąteczny duet! · Quiz ABCD</button></div><div class="duet-body"></div>';
    const body = host.querySelector(".duet-body");
    host.querySelector(".memory").onclick = () => {
      host.querySelector(".duet-menu").hidden = true;
      stopPairs = mountPairs(body);
      addBack();
    };
    host.querySelector(".quiz").onclick = startQuiz;
  }
  function addBack() {
    const back = document.createElement("button");
    back.className = "back"; back.textContent = "← Wybór zabawy"; back.onclick = menu;
    host.append(back);
  }
  function startQuiz() {
    let index = 0, points = 0;
    function ask() {
      const [prompt, options, correct] = questions[index];
      host.innerHTML = '<section class="duet-quiz"><small></small><h3 tabindex="-1"></h3><div class="duet-options"></div><p role="status"></p><button class="back next" hidden></button></section>';
      const get = selector => host.querySelector(selector);
      get("small").textContent = "Dokończ świąteczny duet! · "+(index+1)+" / "+questions.length;
      get("h3").textContent = prompt; get("h3").focus({preventScroll:true});
      const group = get(".duet-options"), next = get(".next");
      next.textContent = index===questions.length-1 ? "Zobacz wynik" : "Następne pytanie";
      let answered = false;
      options.forEach((option,i) => {
        const button = document.createElement("button");button.className="back";
        button.textContent = String.fromCharCode(65+i)+". "+option;
        button.onclick = () => {
          if(answered)return;
          answered=true;if(i===correct)points++;
          Array.from(group.children).forEach((el,j)=>{el.disabled=true;el.classList.toggle("correct",j===correct);});
          get('[role="status"]').textContent = i===correct ? "Zgadza się! +1 punkt" : "Poprawna odpowiedź: "+options[correct]+".";
          next.hidden=false;next.focus({preventScroll:true});
        };
        group.append(button);
      });
      next.onclick = () => {
        if(!answered)return;
        if(++index<questions.length){ask();return;}
        host.innerHTML = '<section class="duet-quiz"><h3 tabindex="-1"></h3><h4>Czy wiesz, że…?</h4><p>W 1977 roku Bing Crosby i David Bowie spotkali się przy nagraniu świątecznego programu telewizyjnego. Wspólnie wykonali „Peace on Earth/Little Drummer Boy”. Gdy Crosby śpiewał melodię o małym doboszu, Bowie dołączył z drugą melodią, „Peace on Earth”.</p><button class="back again">Zagraj ponownie</button></section>';
        get("h3").textContent="Twój wynik: "+points+" / "+questions.length;
        get("h3").focus({preventScroll:true});get(".again").onclick=startQuiz;addBack();
      };
    }
    ask();
  }
  menu();return ()=>{stopPairs?.();host.replaceChildren();};
}
