import scan from "./kantyczki-1904.jpg";

export function mountCarolLetter(host) {
  host.innerHTML = `<button class="music-toggle" type="button">♫ Włącz muzykę</button>
    <div class="music" aria-hidden="true"></div>
    <article class="santa-letter">
      <h3>Ho, ho, ho! Kochani!</h3>
      <p>Do Wigilii Bożego Narodzenia zostało już tylko 9 dni! W mojej pracowni przygotowania idą pełną parą, elfy uwijają się przy prezentach, a ja, robiąc sobie przerwę w czytaniu listów, znalazłem chwilę na muzyczne poszukiwania.</p>
      <p>I wiecie, na jaką kolędę trafiłem? Na „Skrzypi wóz”! Pewnie dobrze znacie ją w wykonaniu zespołu ENEJ, ale czy wiecie, że można ją znaleźć również pod tytułem „Trzej Królowie jadą”?</p>
      <p>Postanowiłem zajrzeć nieco głębiej do jej historii i dotarłem do śpiewnika <em>Kantyczki</em> Karola Miarki z 1904 roku. W tym starym wydaniu kryje się kilka niespodzianek!</p>
      <p>Dawny tekst zawiera zwrotki, których dziś raczej nie usłyszycie. Jest w nich mowa między innymi o pasterzach grających na lirze i dudkach, a wśród darów wymienione są złoto i mirra. Jest też zwrotka znacznie bardziej zaskakująca - zaczynająca się od słów: „Kiedy dusza z ciałem…”. To już zupełnie inny, nieco poważniejszy finał kolędy, zakończony modlitwą o łaskę w chwili śmierci. Zobaczcie sami!</p>
      <button type="button" class="carol-scan"><img src="${scan}" alt="Kolęda 151, Skrzypi wóz, w lewej kolumnie strony śpiewnika">Powiększ zdjęcie</button>
      <p>Mam nadzieję, że podczas wigilijnego świętowania „Skrzypi wóz” nie tylko zabrzmi z głośników, ale przede wszystkim wspólnie zaśpiewacie tę kolędę! Ciekaw jestem, czy ktoś z Was odważy się sięgnąć również po którąś z dawnych zwrotek. Byłaby to nie lada niespodzianka!</p>
      <p class="santa-sign">Ho, ho, ho!<br><b>Święty Mikołaj 🎅</b></p>
    </article>
    <dialog class="carol-photo" aria-label="Kantyczki z 1904 roku">
      <button type="button" class="back">Zamknij zdjęcie</button>
      <div><img src="${scan}" alt="Strona śpiewnika z tekstem kolędy Skrzypi wóz"></div>
    </dialog>`;
  const photo = host.querySelector(".carol-photo");
  host.querySelector(".carol-scan").onclick = () => photo.showModal();
  photo.querySelector("button").onclick = () => photo.close();
  return () => {
    if (photo.open) photo.close();
    host.replaceChildren();
  };
}
