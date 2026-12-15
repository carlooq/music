import { currentPlayer, savePiano, watchPiano } from "./scores.js";

const shortcuts = "ASDFGHJK";
const pitch = {h:246.94,C:261.63,D:293.66,E:329.63,F:349.23,G:392,A:440,H:493.88,c:523.25,d:587.33,e:659.25,f:698.46};
const refrain = "E E E2 E E E2 E G C D E4 F F F F F E E2";
const score = refrain+" E E D D E2 G2 "+refrain+" G G F D C4";
const lullaby = "E2 E2 E2 G2 F E F2";
const cradle = " D2 G3 F F2 E4";
const wish = "G2 c2 c d c H A2 A2 A2 d2 d e d c H2 G2 G2 e2 e f e d c2 A2 G G A2 d2 H2 c4";
const shepherds = "C h C D E D E F G2 A2 G4";
const glory = "c2 G G A G F E F2 F A G F E D E2 F2 G4 E2 D2 C4";
const songs = [
  {id:"bells", title:"Jingle Bells", level:"Łatwy", keys:"CDEFG", score, beat:.41, lead:2.05, windowSize:.18, precise:.085},
  {id:"lullaby", title:"Lulajże, Jezuniu", level:"Średni", keys:"DEFGAHc",
    score:lullaby+" D2 D2 F2 A2 G4 "+lullaby+cradle+(" G2 G2 c H A2 A3 G F2 F2 A2 A2 G4 "+lullaby+cradle).repeat(2),
    beat:.285, lead:1.88, windowSize:.14, precise:.075},
  {id:"wish", title:"We Wish You a Merry Christmas", level:"Trudny", keys:"GAHcdef",
    score:wish+" G2 c2 c2 c2 H4 H2 c2 H2 A2 G4 G2 e2 d2 c2 G2 G2 G G A2 d2 H2 c4 "+wish,
    beat:.24, lead:1.65, windowSize:.12, precise:.065},
  {id:"bethlehem", title:"Przybieżeli do Betlejem", level:"Ekspert", keys:"hCDEFGAc",
    score:[shepherds,shepherds,glory,glory,shepherds,shepherds,glory,glory].join(" "),
    beat:.215, lead:1.44, windowSize:.105, precise:.055}
];

function melody({keys,score,beat,lead}) {
  let time = lead;
  return score.split(" ").map(token => {
    const duration = Number(token[1] || 1)*beat;
    const note = {lane:keys.indexOf(token[0]), time, duration};
    time += duration;
    return note;
  });
}

export function mountPiano(host, test) {
  let close;
  function select(index) {
    close?.();
    close = mountSong(host,test,index,select);
  }
  host.innerHTML = `<article class="santa-letter">
    <small>Biegun Północny, 16 grudnia 2026 r.</small>
    <h3>Ho, ho, ho! Kochani!</h3>
    <p>W mojej pracowni zrobiło się dziś wyjątkowo muzycznie. Elfy postanowiły przygotować świąteczny koncert, ale okazało się, że nie wszyscy pamiętają, jak gra się na pianinie. Nuty zaczęły spadać z pięciolinii, klawisze czekają na naciśnięcie, a melodia wciąż nie może wybrzmieć do końca!</p>
    <p>Potrzebuję Waszej pomocy. Sprawdźcie swoją muzyczną zręczność, wyczucie rytmu i refleks. Czy uda Wam się zagrać kolędę bez pomyłki?</p>
    <p>Czas rozpocząć świąteczny koncert!</p>
    <p class="santa-sign">Powodzenia!<br><b>Wasz Mikołaj 🎅</b></p>
  </article><button type="button" class="back">🎹 Wybierz utwór</button>`;
  host.querySelector("button").onclick = () => {
    select(0);
    host.closest(".detail")?.scrollTo(0,0);
    host.querySelector(".pk-song").focus({preventScroll:true});
  };
  return () => {
    if (close) close();
    else host.replaceChildren();
  };
}

function mountSong(host,test,number,select) {
  const song = songs[number];
  const {title,keys,lead,windowSize} = song;
  const notes = melody(song);
  const options = songs.map((item,i)=>`<option value="${i}" ${number===i?"selected":""}>${i+1}. ${item.title} · ${item.level}</option>`).join("");

  host.innerHTML = `<section class="carol-keys" style="--lanes:${keys.length}">
    <header><span>Punkty <b>0</b></span><strong>${title}</strong><span>Combo <b>×0</b></span></header>
    <progress value="0" max="1" aria-label="Postęp utworu"></progress>
    <div class="pk-stage">
      <div class="pk-track"></div>
      <div class="pk-feedback"></div>
      <div class="pk-panel">
        <select class="pk-song" aria-label="Wybierz utwór">${options}</select>
        <div class="pk-intro"><strong>${song.level} · ${notes.length} nut</strong>
          <p>Dotknij klawisza, gdy nutka dotrze do złotej linii. Każdą nutę zagraj jednym stuknięciem.</p>
        </div>
        <button class="pk-retry" type="button" hidden>Ponów zapis</button>
        <button class="pk-start" type="button">Zagraj</button>
        <button class="pk-demo" type="button">♫ Posłuchaj melodii</button>
        <button class="pk-ranking" type="button">🏆 Ranking</button>
      </div>
      <div class="pk-board" hidden>
        <div><strong>Ranking · Top 20</strong><button type="button">Wróć</button></div>
        <select aria-label="Klasyfikacja"><option value="total">Łącznie · wszystkie utwory</option>${options}</select>
        <small></small><ol></ol>
      </div>
    </div>
    <div class="pk-keys"></div>
    <footer><span role="status">Wypróbuj klawisze przed startem.</span><button type="button" class="pk-pause" hidden>Pauza</button></footer>
  </section>`;
  const get = selector => host.querySelector(selector);
  const panel = get(".pk-panel"), intro = get(".pk-intro"), start = get(".pk-start");
  const demo = get(".pk-demo"), pause = get(".pk-pause"), feedback = get(".pk-feedback");
  const status = get("footer span"), progress = get("progress");
  const [points,chain] = host.querySelectorAll("header b");
  const chooser=get(".pk-song"), ranking=get(".pk-ranking"), board=get(".pk-board");
  const filter=get(".pk-board select"), list=get(".pk-board ol"), retry=get(".pk-retry");
  const idleText="Wypróbuj klawisze przed startem.";
  let stop, uid, round=0;
  chooser.onchange=()=>select(Number(chooser.value));
  function loadRanking() {
    stop?.();
    const id=filter.value==="total"?"total":songs[Number(filter.value)].id;
    get(".pk-board small").textContent=id==="total"?"Suma rekordów ze wszystkich utworów.":"Najlepszy wynik każdego gracza.";
    list.textContent="Ładowanie wyników…";
    stop=watchPiano(test,id,rows=>{
      list.replaceChildren();
      let place=0;
      rows.forEach((row,i)=>{
        if (!i || rows[i-1].score!==row.score) place=i+1;
        const li=document.createElement("li");
        li.value=place;
        li.textContent=row.name+" · "+row.score+" pkt";
        if(row.uid===currentPlayer())li.className="pk-me";
        list.append(li);
      });
      if(!rows.length)list.textContent="Brak wyników. Zagraj pierwszą rundę!";
    },()=>{list.textContent="Nie udało się pobrać wyników.";});
  }
  ranking.onclick=()=>{
    panel.hidden=true;
    board.hidden=false;
    loadRanking();
    get(".pk-board button").focus({preventScroll:true});
  };
  filter.onchange=loadRanking;
  get(".pk-board button").onclick=()=>{
    stop?.();
    stop=null;
    board.hidden=true;
    panel.hidden=false;
    ranking.focus({preventScroll:true});
  };
  async function submit() {
    const current=round;
    retry.hidden=true;
    if(!uid){status.textContent="Zaloguj się, aby zapisywać wyniki.";return;}
    status.textContent="Zapisywanie wyniku…";
    try {
      const record=await savePiano(uid,total,test,song.id);
      if(current===round)status.textContent="Twój rekord utworu: "+record+" pkt";
    } catch {
      if(current!==round)return;
      status.textContent="Nie udało się zapisać wyniku.";
      retry.hidden=false;
    }
  }
  retry.onclick=submit;
  const lanes = [...keys].map(() => {
    const lane = document.createElement("div");
    get(".pk-track").append(lane);
    return lane;
  });
  for (const note of notes) {
    note.tile = document.createElement("span");
    note.tile.textContent = "♪";
    note.tile.hidden = true;
    lanes[note.lane].append(note.tile);
  }
  let audio, frame, origin, elapsed=0, mode="idle", pausedMode;
  let index=0, total=0, combo=0, best=0, hits=0, perfect=0, feedbackUntil=0;
  function enableAudio() {
    try {
      audio ??= new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state !== "running") audio.resume().catch(()=>{status.textContent="Włącz dźwięk w przeglądarce.";});
      return true;
    } catch {
      status.textContent="Przeglądarka nie obsługuje dźwięku pianina.";
      return false;
    }
  }
  function play(lane,duration) {
    const t = audio.currentTime;
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(.14,t+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration+.38);
    gain.connect(audio.destination);
    for (const [multiple,level] of [[1,1],[2,.33],[3,.12],[4,.06]]) {
      const oscillator = audio.createOscillator(), volume = audio.createGain();
      oscillator.frequency.value = pitch[keys[lane]]*multiple;
      volume.gain.value = level;
      oscillator.connect(volume).connect(gain);
      oscillator.start(t);
      oscillator.stop(t+duration+.4);
    }
    const key = buttons[lane];
    key.getAnimations().forEach(animation=>animation.cancel());
    key.animate([{background:"#ffcf67",transform:"translateY(3px)"},{background:"#fff9e7",transform:"none"}],{duration:210});
  }
  function update(text,time) {
    points.textContent = total;
    chain.textContent = "×"+combo;
    feedback.textContent = text;
    feedbackUntil = time+.35;
  }
  function consume() {
    notes[index++].tile.hidden = true;
    progress.value = index/notes.length;
  }
  function expire(time) {
    while (index<notes.length && time>notes[index].time+windowSize) {
      combo=0;
      consume();
      update("Pominięta nuta",time);
    }
  }
  function tap(lane) {
    if (mode==="paused" || mode==="demo" || !enableAudio()) return;
    if (mode!=="play") {play(lane,.45);return;}
    const time = audio.currentTime-origin;
    expire(time);
    const note = notes[index];
    if (!note) return;
    const delta = time-note.time;
    if (lane!==note.lane || delta < -windowSize) {
      play(lane,.18);
      combo=0;
      update(delta < -windowSize?"Za wcześnie":"Inny klawisz",time);
      return;
    }
    const precise = Math.abs(delta)<=song.precise;
    hits++;
    if (precise) perfect++;
    combo++;
    best=Math.max(combo,best);
    const earned = (precise?100:60)+Math.min(50,(combo-1)*5);
    total+=earned;
    play(lane,note.duration);
    consume();
    update((precise?"Idealnie!":"Dobrze!")+" +"+earned,time);
  }
  const buttons = [...keys].map((name,i)=>{
    const button=document.createElement("button");
    button.type="button";
    button.innerHTML=name.toUpperCase()+(name==="h"?"₃":name===name.toLowerCase()?"₅":"")+"<small>"+shortcuts[i]+"</small>";
    button.onpointerdown=e=>{if(e.button===0){e.preventDefault();tap(i);}};
    button.onclick=e=>{if(!e.detail)tap(i);};
    get(".pk-keys").append(button);
    return button;
  });
  function finish() {
    cancelAnimationFrame(frame);
    for (const note of notes) note.tile.hidden=true;
    status.textContent=idleText;
    if (mode==="play") {
      intro.innerHTML=`<strong>${total} pkt</strong><p>Trafione nuty ${hits}/${notes.length}<br>Idealne trafienia ${perfect}<br>Najlepsze combo ×${best}</p>`;
      start.textContent="Zagraj ponownie";
      if(total>0)submit();
    } else {
      intro.innerHTML=originalIntro;
      start.textContent="Zagraj";
    }
    mode="idle";
    feedback.textContent="";
    chooser.hidden=ranking.hidden=false;
    panel.hidden=false;
    pause.hidden=true;
    demo.hidden=false;
  }
  function tick() {
    const time=audio.currentTime-origin;
    if (mode==="demo") {
      while(index<notes.length && time>=notes[index].time) {
        const note=notes[index];
        play(note.lane,note.duration);
        consume();
      }
    } else expire(time);
    if(time>=feedbackUntil) feedback.textContent="";
    for(let i=index;i<notes.length;i++) {
      const note=notes[i], remaining=note.time-time;
      if(remaining>lead) break;
      note.tile.hidden=false;
      note.tile.style.top=(90-remaining/lead*90)+"%";
    }
    if(index===notes.length && time>notes.at(-1).time+.8){finish();return;}
    frame=requestAnimationFrame(tick);
  }
  function begin(nextMode) {
    if(!enableAudio()) return;
    if(mode==="paused") {
      mode=pausedMode;
      origin=audio.currentTime-elapsed;
    } else {
      round++;
      retry.hidden=true;
      uid=currentPlayer();
      mode=nextMode;
      origin=audio.currentTime;
      index=total=combo=best=hits=perfect=0;
      progress.value=0;
      update("",0);
    }
    panel.hidden=true;
    pause.hidden=false;
    pause.textContent=mode==="demo"?"Zatrzymaj":"Pauza";
    status.textContent=mode==="demo"?"Odsłuch melodii":"Graj na złotej linii";
    tick();
  }
  function pauseGame() {
    if(mode==="demo"){finish();return;}
    if(mode!=="play")return;
    elapsed=audio.currentTime-origin;
    pausedMode=mode;
    mode="paused";
    cancelAnimationFrame(frame);
    intro.innerHTML="<strong>Pauza</strong>";
    start.textContent="Wznów";
    panel.hidden=false;
    chooser.hidden=ranking.hidden=demo.hidden=pause.hidden=true;
  }
  const originalIntro=intro.innerHTML;
  start.onclick=()=>begin("play");
  demo.onclick=()=>begin("demo");
  pause.onclick=pauseGame;
  function keyboard(e) {
    const lane=shortcuts.indexOf(e.key.toUpperCase());
    if(board.hidden && lane>=0 && lane<keys.length && e.target.tagName!=="SELECT" && !e.repeat && !e.altKey && !e.metaKey && !e.ctrlKey)tap(lane);
  }
  function visibility(){if(document.hidden)pauseGame();}
  document.addEventListener("keydown",keyboard);
  document.addEventListener("visibilitychange",visibility);
  return ()=>{
    cancelAnimationFrame(frame);
    round++;
    stop?.();
    document.removeEventListener("keydown",keyboard);
    document.removeEventListener("visibilitychange",visibility);
    audio?.close();
    host.replaceChildren();
  };
}
