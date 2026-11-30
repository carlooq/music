import artwork from "./record-shop-puzzle.webp";

const side = 5;
function mixedTiles(random = Math.random) {
  const tiles = Array.from({length:side * side}, (_, i) => i);
  // One random cycle gives every tile a new position at the start.
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(random() * i);
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }
  return tiles;
}

export function mountPuzzle(host) {
  host.innerHTML = `<section class="shop-puzzle"><p>Ułóż świąteczny sklep z płytami. Wybierz dwa fragmenty, aby zamienić je miejscami.</p>
    <div class="puzzle-tools"><span class="puzzle-status" role="status"></span><button class="back puzzle-peek" aria-pressed="false">Pokaż wzór</button></div>
    <div class="puzzle-stage"><div class="puzzle-board" role="group" aria-label="Puzzle, pięć rzędów po pięć pól"></div>
    <img class="puzzle-picture" hidden alt="Wzór: Mikołaj w świątecznym sklepie z płytami"></div>
    <button class="back puzzle-replay" hidden>Ułóż ponownie</button></section>`;
  const get = selector => host.querySelector(selector);
  const board = get(".puzzle-board"), picture = get(".puzzle-picture");
  const status = get(".puzzle-status"), peek = get(".puzzle-peek"), replay = get(".puzzle-replay");
  picture.src = artwork;
  let tiles, selected, moves;
  const buttons = Array.from({length:side*side}, (_, slot) => {
    const button = document.createElement("button");
    button.type = "button";
    button.style.backgroundImage = 'url("' + artwork + '")';
    button.setAttribute("aria-label", "Rząd " + (1 + Math.floor(slot/side)) + ", pole " + (1 + slot%side));
    button.onclick = () => {
      if (!picture.hidden) return;
      if (selected === null) selected = slot;
      else {
        if (selected !== slot) {
          [tiles[selected], tiles[slot]] = [tiles[slot], tiles[selected]];
          moves++;
        }
        selected = null;
      }
      draw();
    };
    board.append(button);
    return button;
  });
  function draw() {
    const correct = tiles.reduce((sum,id,i) => sum + Number(id===i),0);
    buttons.forEach((b,i) => {
      const tile = tiles[i];
      b.style.backgroundPosition = (tile%side)*25+"% "+Math.floor(tile/side)*25+"%";
      b.setAttribute("aria-pressed", String(selected===i));
    });
    status.textContent = "Na miejscu: "+correct+"/25 · Ruchy: "+moves;
    if (correct === tiles.length) {
      status.textContent = "Obraz ułożony! Liczba ruchów: "+moves;
      board.hidden = true; picture.hidden = false; peek.hidden = true; replay.hidden = false;
      replay.focus({preventScroll:true});
    }
  }
  function start() {
    tiles = mixedTiles(); selected = null; moves = 0;
    board.hidden = false; picture.hidden = true; peek.hidden = false; replay.hidden = true;
    peek.textContent = "Pokaż wzór"; peek.setAttribute("aria-pressed","false");
    draw();
  }
  peek.onclick = () => {
    const showing = picture.hidden;
    board.hidden = showing; picture.hidden = !showing;
    peek.textContent = showing ? "Wróć do puzzli" : "Pokaż wzór";
    peek.setAttribute("aria-pressed",String(showing));
  };
  replay.onclick = () => {start();buttons[0].focus();};
  start();
  return () => host.replaceChildren();
}
