const format = value => value.toLocaleString("pl-PL");
const palette = ["#103f46","#fff2cb","#ff7469"];
const festive = (data) => ({...data, palette});
const games = [
  ["SantaBest","Flappy Mikołaj"],
  ["PairsBestMoves","Świąteczne pary","ruchów"],
  ["Invaders","Piernikowi Najeźdźcy"],
  ["GiftTowerBest","Wieża prezentów","pięter"],
  ["SkiHalfMeters","Skocznia","m"],
  ["2048","Świąteczne 2048"],
  ["Ninja","Piernikowe Ninja"],
  ["Piano_total","Pianino"],
  ["Workshop","Pakownia Mikołaja"],
  ["Ricochet","Śnieżny rykoszet"],
  ["Bells","Dzwonnica elfów"],
  ["Ornaments","Bombkowa symfonia"]
];
const languages = {en:"Angielski",es:"Hiszpański",pt:"Portugalski",de:"Niemiecki",it:"Włoski",mixed:"Zaawansowany"};
const months = ["Styczeń","Luty","Marzec","Kwiecień","Maj","Czerwiec","Lipiec","Sierpień","Wrzesień","Październik","Listopad","Grudzień"];

export function annualCards(stats, user, {ranks,playlist}, original, now = Date.now()) {
  const created = Date.parse(user.metadata?.creationTime);
  const start = Date.parse("2026-01-01T00:00:00+01:00");
  const end = Date.parse("2027-01-01T00:00:00+01:00");
  const wholeAccount = created >= start && created < end && now < end;
  const history = {...stats.seasonHistory};
  const current = stats.seasonProgress;
  if (current?.seasonKey) history[current.seasonKey] = current;
  // Season zero pools all results before September. Only include it when the
  // account itself dates from 2026. Never label that aggregate as August.
  const seasons = Object.entries(history).filter(([key,s]) =>
    /^2026-(0[1-9]|1[0-2])$/.test(key) && (key!=="2026-08" || created>=start) && s?.gamesPlayed>0);
  const monthly = seasons.filter(([key])=>key>="2026-09").sort((a,b)=>b[1].gamesPlayed-a[1].gamesPlayed);
  const total = field => wholeAccount ? stats[field]||0 : seasons.reduce((sum,[,s])=>sum+(s[field]||0),0);
  const played=total("gamesPlayed"), won=total("gamesWon"), guesses=total("guessesCorrect");
  const scope=wholeAccount?"Twój rok 2026":"Sezony 2026";
  const first=original[0], last=original[original.length-1];
  const cards=[{...first,tag:"Wigilia · 24 XII 2026",title:"Twój rok w\nHitsteriadzie",note:"Od pierwszych nut po ostatnie okienko Santazii. Zaczynamy!"}];
  if(played) cards.push({
    tag:scope,title:"Rozegrane\npartie",hero:format(played),art:"rings",palette:["#ffcb64","#251539","#f75272"],
    note:"Wygrane: "+format(won)+" ("+Math.round(won*100/played)+"%). Poprawne odgadnięcia: "+format(guesses)+"."
  });
  if(monthly.length) cards.push({
    tag:"Sezony miesięczne · 2026", title:"Kiedy grasz\nnajczęściej?",
    artists:monthly.map(([key,s])=>({name:months[Number(key.slice(5))-1],correct:s.gamesPlayed})),
    note:"Liczba partii w poszczególnych miesiącach. Sezony miesięczne ruszyły we wrześniu.",
    palette:["#a8e7ff","#101536","#fb759c"]
  });
  const standings=Object.entries(ranks?.seasons || {}).map(([key,{own,place}])=>{
    const n=Number(key.slice(5))-8;
    const label=n===0?"Sezon 0":"S"+n+" · "+months[n+7];
    return [label,format(own.gamesWon||0)+" wygr.",place];
  });
  if(standings.length) cards.push({
    tag:"Ranking wygranych", title:"Twoje miejsca",
    records:standings, palette:["#ffd65a","#1b1031","#ff6683"],
    note:"Miejsca według liczby wygranych. Trwający sezon może jeszcze zmienić kolejność."
  });
  if(!ranks) cards.push(festive({tag:"Rankingi",title:"Brak połączenia z rankingiem",
    note:"Nie udało się pobrać miejsc. Otwórz Replay ponownie, żeby spróbować jeszcze raz."}));

  // Older accounts may only have aggregate playlist counters.
  const aggregate=(!playlist || !playlist.games) && stats.playlistGamesPlayed>0;
  const daily=aggregate ? {games:stats.playlistGamesPlayed,points:stats.playlistTotalScore||0} : playlist;
  if(daily?.games) {
    const rows=[
      ["Ukończone playlisty",format(daily.games)],
      ["Suma punktów",format(daily.points)],
      ["Średni wynik",(daily.points/daily.games).toLocaleString("pl-PL",{maximumFractionDigits:2})+"/10"]
    ];
    if(!aggregate)rows.push(["Komplet 10/10",format(daily.perfect)]);
    cards.push({tag:aggregate?"Całe konto":"2026", title:"Playlista dnia", records:rows,
      palette:["#b195ff","#140e2e","#baff47"]});
  }
  for (const card of original.slice(1,-1)) {
    if(card.tag==="Przy stole") continue;
    cards.push({...card,tag:(wholeAccount?"2026":"Całe konto")+" · "+card.tag});
  }

  const records = [];
  for(const [key,name,unit="pkt"] of games) {
    const raw=stats["advent2026Live"+key];
    if(Number.isFinite(raw)) records.push([name,format(unit==="m"?raw/2:raw)+" "+unit,ranks?.places["advent2026Live"+key]??null]);
  }
  const lessons=Object.entries(languages).flatMap(([code,name])=>{
    const value=stats["advent2026LiveLesson_"+code];
    return Number.isFinite(value)?[[name,value+"/10",ranks?.places["advent2026LiveLesson_"+code]??null]]:[];
  });
  const gameCount=records.length+Number(lessons.length>0);
  function pages(rows,title) {
    for(let i=0;i<rows.length;i+=5) cards.push(festive({
      tag:"Santazia · "+(rows.length>5?(i/5+1)+" / "+Math.ceil(rows.length/5):"2026"),
      title,records:rows.slice(i,i+5),
      palette:i%2?["#fbd687","#281333","#be2749"]:palette
    }));
  }
  pages(records,"Twoje rekordy");
  pages(lessons,"Lekcja językowa");
  const gifts=stats.advent2026SantaGifts||{};
  const coins=(stats.advent2026LetterGift?100:0)+(gifts.coins?300:0)+(gifts.apology16?200:0);
  const rewards=[];
  if(coins) rewards.push(["Hitcoiny","+"+coins]);
  if(gifts.xp) rewards.push(["XP","+500"]);
  if(gifts.card) rewards.push(["Diamentowa karta","×1"]);
  if(rewards.length) cards.push(festive({
    tag:"Santazia · 2026",title:"Pod choinką",records:rewards,
    note:gifts.card?.label?"Twoja diamentowa karta: "+gifts.card.label:"Prezenty odebrane w kalendarzu adwentowym."
  }));
  cards.push(festive({tag:"24 grudnia · Santazia",title:"Dziękuję za\nwspólną grę!",art:"vinyl",hero:"Wesołych Świąt!",note:"Niech dziś przy stole wybrzmią Wasze ulubione melodie. Do usłyszenia! Twój Mikołaj 🎅"}));
  cards.push({...last,tag:scope+" · Santazia",annual:true,star:wholeAccount?last.star:null,decade:wholeAccount?last.decade:null,
    summary:[
      ["Rozegrane gry",format(played)],["Wygrane",format(won)],
      ["Odgadnięcia",format(guesses)],["Minigry z wynikiem",String(gameCount)],
      ["Playlista dnia · pkt",playlist?.games?format(playlist.points):aggregate && wholeAccount?format(daily.points):playlist && !aggregate?"0":"—"],["Hitcoiny z prezentów",format(coins)]
    ]});
  return cards;
}
