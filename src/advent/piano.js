const keys = ["C","D","E","F","G"];
const shortcuts = ["A","S","D","F","G"];
const frequencies = [261.63,293.66,329.63,349.23,392];
const refrain = "E E E2 E E E2 E G C D E4 F F F F F E E2";
const score = refrain+" E E D D E2 G2 "+refrain+" G G F D C4";
const beat = 0.41;
const lead = 2.05;
const windowSize = .18;

function melody() {
  let time = lead;
  return score.split(" ").map(token => {
    const duration = Number(token[1] || 1)*beat;
    const note = {lane:keys.indexOf(token[0]), time, duration};
    time += duration;
    return note;
  });
}

export function mountPiano(host) {
  host.innerHTML = `<section class="carol-keys">
    <header><span>Punkty <b>0</b></span><strong>Jingle Bells</strong><span>Combo <b>×0</b></span></header>
    <progress value="0" max="1" aria-label="Postęp utworu"></progress>
    <div class="pk-stage">
      <div class="pk-track"></div>
      <div class="pk-feedback"></div>
      <div class="pk-panel">
        <div class="pk-intro"><strong>♪ Jingle Bells</strong>
          <p>Dotknij klawisza, gdy nutka dotrze do złotej linii. Każdą nutę zagraj jednym stuknięciem.</p>
        </div>
        <button class="pk-start" type="button">Zagraj</button>
        <button class="pk-demo" type="button">♫ Posłuchaj melodii</button>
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
  const notes = melody();
  const lanes = keys.map(() => {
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
      oscillator.frequency.value = frequencies[lane]*multiple;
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
    const precise = Math.abs(delta)<=.085;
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
  const buttons = keys.map((name,i)=>{
    const button=document.createElement("button");
    button.type="button";
    button.innerHTML=name+"<small>"+shortcuts[i]+"</small>";
    button.onpointerdown=e=>{if(e.button===0){e.preventDefault();tap(i);}};
    button.onclick=e=>{if(!e.detail)tap(i);};
    get(".pk-keys").append(button);
    return button;
  });
  function finish() {
    cancelAnimationFrame(frame);
    for (const note of notes) note.tile.hidden=true;
    if (mode==="play") {
      intro.innerHTML=`<strong>${total} pkt</strong><p>Trafione nuty ${hits}/${notes.length}<br>Idealne trafienia ${perfect}<br>Najlepsze combo ×${best}</p>`;
      start.textContent="Zagraj ponownie";
    }
    mode="idle";
    feedback.textContent="";
    status.textContent="Wypróbuj klawisze przed startem.";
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
    demo.hidden=pause.hidden=true;
  }
  start.onclick=()=>begin("play");
  demo.onclick=()=>begin("demo");
  pause.onclick=pauseGame;
  function keyboard(e) {
    const lane=shortcuts.indexOf(e.key.toUpperCase());
    if(lane>=0 && !e.repeat && !e.altKey && !e.metaKey && !e.ctrlKey)tap(lane);
  }
  function visibility(){if(document.hidden)pauseGame();}
  document.addEventListener("keydown",keyboard);
  document.addEventListener("visibilitychange",visibility);
  return ()=>{
    cancelAnimationFrame(frame);
    document.removeEventListener("keydown",keyboard);
    document.removeEventListener("visibilitychange",visibility);
    audio?.close();
    host.replaceChildren();
  };
}
