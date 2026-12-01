export function mountFlightLetter(host, mountFlight) {
  host.innerHTML = `<article class="santa-letter">
    <small>Biegun Północny, 2 grudnia 2026 r.</small>
    <h3>Kochani Gracze Hitsteriady!</h3>
    <p>Pamiętacie, jak zakończyłem wczorajszy list? „Sanie już czekają!” No to najwyższa pora, żeby ruszyły w drogę! 🛷</p>
    <p>Zanim oddam Wam lejce, posłuchajcie, dokąd kiedyś dotarł dźwięk dzwoneczków od sań. Aż w kosmos!</p>
    <p>16 grudnia 1965 roku, podczas misji Gemini VI-A, Wally Schirra i Tom Stafford zrobili mały żart. Schirra zagrał na kieszonkowej harmonijce „Jingle Bells”, a Stafford wtórował mu na dzwoneczkach. To właśnie te dwa instrumenty jako pierwsze zabrzmiały w kosmosie. 🎶</p>
    <p>A teraz Wasza kolej! Lejce w dłonie i zobaczymy, jak daleko dolecicie. Tylko uważajcie na kominy. Wiem z doświadczenia, że z bliska wyglądają na większe! 😉</p>
    <p class="santa-sign">Szerokiego nieba!<br><b>Wasz Mikołaj</b></p>
  </article><button type="button" class="back">Wsiadam do sań 🛷</button>`;
  let stopFlight;
  host.querySelector("button").onclick = () => {
    stopFlight = mountFlight(host);
    host.querySelector(".flight-cover button")?.focus();
  };
  return () => {
    if (stopFlight) stopFlight();
    else host.replaceChildren();
  };
}
