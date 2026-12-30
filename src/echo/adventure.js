export const recordKey=i=>i===0?'prologue':i
export const trails=['#94faff','#ffac65','#ffdb62','#d897ff']
export const tales=[
  {
    intro:[
      ['Ktoś zapomniał zaśpiewać','Każdego ranka Lira siadała na gałęzi nad domem Echo i gwizdała trzy krótkie dźwięki. Czwarty należał do niego. Tego ranka obudziło go słońce.'],
      ['Puste gniazdo','Echo wdrapał się na gałąź. Na skraju gniazda leżało błękitne piórko. Kiedy go dotknął, usłyszał głos siostry. „Jeśli las ucichnie, szukaj mnie tam, gdzie woda płynie w górę”.'],
      ['Pierwszy szept','Z piórka wysunęła się maleńka złota nuta. Zatrzepotała skrzydłami i pomknęła w stronę Dębu Pamięci. Echo zawiązał szalik i ruszył za nią.']
    ],
    end:['Ślad na korze','Na pniu ktoś wydrapał trzy kreski. Echo dopisał czwartą. Kora rozsunęła się z cichym westchnieniem, a z ciemnego tunelu wypadł dzwoneczek Liry.'],
    relic:'Piórko Liry',thread:'Błękit strumienia',secret:'Gniazdo',
    memory:'Gdy Echo bał się pierwszego skoku, Lira siedziała na drugim brzegu. „Patrz na mnie” - gwizdnęła. I nagle strumień zrobił się bardzo wąski.'
  },{
    intro:[['Dzwonek bez serca','Dzwoneczek milczał. Jego serce tkwiło wśród cierni, a każdy szelest zaciskał je mocniej. Echo przywarł do mokrej ziemi. Tędy mógł przemknąć bezszelestnie.']],
    end:['Rzeka na niebie','Gdy serce wróciło na miejsce, dzwonek zadźwięczał. Krople deszczu zatrzymały się w powietrzu. Jedna po drugiej zaczęły płynąć ku koronom drzew.'],
    relic:'Dzwonek wędrowca',thread:'Miedziany deszcz',secret:'Pierwszy koncert',
    memory:'Lira dostała dzwonek w dniu pierwszego koncertu. Z tremy nie wydobyła z siebie ani jednej nuty. Potrząsnęła więc łapką, a cała polana zaczęła tańczyć.'
  },{
    intro:[['Schody z deszczu','Wysoko nad lasem Lira stała przy wejściu do jaskini. Pod jej stopami pękał ostatni most. Echo odbił się od gałęzi. W połowie skoku dzwonek podarował mu drugie wybicie.']],
    end:['Po drugiej stronie','„To ja zatrzymałam pieśń” - wyszeptała Lira. „Góra pękała od jej siły. Zamknęłam dźwięki w kryształach, ale teraz nie umiem ich wypuścić”.'],
    relic:'Liść podniebnego klonu',thread:'Złoty wiatr',secret:'Na wysokości chmur',
    memory:'Co jesień rodzeństwo puszczało z mostu listki z życzeniami. Ten jeden zawsze wracał. Na spodzie Lira napisała „Chcę usłyszeć, jak śpiewasz sam”.'
  },{
    intro:[['Czwarty dźwięk','W głębi góry lśniły cztery kryształy. Echo położył łapkę na pierwszym. W środku stukały tysiące głosów. „Wypuszczaj je po kolei” - poprosiła Lira. „Ja nadam rytm”.']],
    end:['Las znów śpiewa','Lira zagwizdała trzy krótkie dźwięki. Echo odpowiedział czwartym. Tym razem las śpiewał cicho, a góra pozostała cała. Gdy wracali do domu, zza doliny dobiegł piąty dźwięk. Oboje stanęli. Kto im odpowiedział?'],
    relic:'Serce góry',thread:'Fiolet rezonansu',secret:'Piąty głos',
    memory:'W samym środku kryształu migocze odległa dolina. Na drugim końcu srebrnej rzeki ktoś właśnie zapala latarnię. Trzy razy krótko. Raz długo.'
  }
]

export function rewards(score){
  return [true,score.notes>=Math.ceil(score.total*.7),score.tries===1]
}
export function victory(data,run){
  const score={points:run.collected*10,notes:run.collected,total:run.notes.length,ticks:data.ticks+run.ticks,tries:data.tries}
  const top=[...data.top,score].sort((a,b)=>b.points-a.points||a.tries-b.tries||a.ticks-b.ticks).slice(0,10)
  const unlocked=rewards(score).map((earned,i)=>earned||!!data.unlocked?.[i])
  return {top,last:score,unlocked,ticks:0,tries:0,intro:true}
}
