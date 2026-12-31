export const recordKey=i=>i===0?'prologue':i
export const trails=['#94faff','#ffac65','#ffdb62','#d897ff']
export const tales=[
  {
    intro:[
      ['Święto Melodii','W Szepczącym Lesie muzyka budziła kwiaty i wprawiała w ruch młyny. Na święto Echo i jego młodsza siostra Nutka zawsze ścigali się po śpiewających mostach. Tym razem zwycięzca miał przez tydzień wolne od zmywania.'],
      ['Ostatni głos','Nad polaną pojawił się nieznajomy w pękniętej masce. Jednym ruchem batuty wyrwał z krainy wszystkie nuty. Wraz z muzyką zniknęła radość. Tylko Nutka wciąż mogła śpiewać. Gdy zawołała brata, nieznajomy porwał ją w sam środek wiru.'],
      ['Pierwszy szept','Po Nutce został urwany wisiorek. Lumi, stary przyjaciel Echo i mały duch światła, dostrzegł złote nutki uciekające z wiru. Każda odnaleziona nuta przywracała lasowi odrobinę głosu. Wśród nich Echo szukał trzech krótkich dźwięków. Tak wołała go siostra.']
    ],
    end:['Trzy kreski','Na korze za bramą ktoś wydrapał trzy kreski. Echo dopisał czwartą. Spomiędzy korzeni wysunęło się piórko, którym Nutka tak lubiła łaskotać go po nosie. W głębi tunelu zadźwięczał dzwonek.'],
    relic:'Piórko Nutki',thread:'Błękit strumienia',secret:'Gniazdo',
    memory:'Gdy Echo bał się pierwszego skoku, Nutka usiadła na drugim brzegu. „Patrz na mnie!” - zawołała. Echo do dziś twierdzi, że strumień był wtedy dużo węższy.'
  },{
    intro:[['Dzwonek bez serca','Dzwonek Nutki utkwił w cierniach. Każdy szelest zaciskał je mocniej. „Dobrze, że jeden z nas umie latać” - mruknął Lumi. Echo spojrzał na niego spod oka. „A drugi?” „Drugi będzie się ślizgał”.']],
    end:['Puste miejsce','Gdy Echo uwolnił dzwonek, zagrał w nim dawny koncert. Dyrygent wyczytywał imiona dzieci. Po każdym imieniu rozbrzmiewała melodia. Po jednym rozległ się tylko śmiech. Lumi przygasł. „Pamiętam tego chłopca. Nie miał własnej melodii”.'],
    relic:'Dzwonek wędrowca',thread:'Miedziany deszcz',secret:'Pierwszy koncert',
    memory:'Nutka dostała dzwonek przed pierwszym koncertem. Z tremy nie wydobyła z siebie ani jednej nuty. Potrząsnęła więc łapką, a cała polana zaczęła tańczyć.'
  },{
    intro:[['Schody z deszczu','Dzwonek zadrżał. W odpowiedzi wysoko nad lasem odezwały się trzy krótkie dźwięki. Echo poderwał uszy. „Ona tam jest!” Lumi dogonił go przy urwanym moście. „Odbij się jeszcze raz. Tym razem od własnego echa”.']],
    end:['Druga połowa','Z nieba spłynął liść. Na nim dwoje dzieci narysowało swoje podobizny. Dziewczynka trzymała za rękę chłopca z batutą. Pod rysunkiem widniały słowa „Niech się śmieją. Podzielę się z tobą moją melodią”. Na odwrocie Nutka dopisała „Jestem w górze. Idź za światłem”.'],
    relic:'Liść podniebnego klonu',thread:'Złoty wiatr',secret:'Na wysokości chmur',
    memory:'Co jesień rodzeństwo puszczało z mostu listki z życzeniami. Echo zawsze chciał latać. Nutka co roku pisała „Żeby brat wreszcie nauczył się latać i przestał o tym gadać”.'
  },{
    intro:[['Głosy w kamieniu','W jaskini lśniły cztery kryształy. Za każdym uderzeniem batuty zasysały kolejne dźwięki z doliny. W ostatnim Echo zobaczył twarz siostry. „Rozbij je, zanim zamknie przejście!” - krzyknął Lumi.']],
    end:['Za przełęczą','Kryształy pękły. Las odzyskał głos. Przez krótką chwilę Echo słyszał człowieka w masce. „Mówili, że nie zasługuję na pieśń. Tylko ona została. Oddałbym wszystkie melodie świata, żeby ją odzyskać”. Potem trzy krótkie dźwięki. Echo odpowiedział czwartym. Daleko za przełęczą rozbłysło okno wieży.'],
    relic:'Serce góry',thread:'Fiolet rezonansu',secret:'Obietnica',
    memory:'W sercu góry zachował się cichy głos dorosłej kobiety. „Jeśli kiedyś mnie zabraknie, zaopiekuj się naszą pieśnią”. Ktoś przewinął to wspomnienie tyle razy, że początek niemal zupełnie się zatarł.'
  }
]

export function rewards(score){
  return [true,score.notes>=Math.ceil(score.total*.7),score.tries===1]
}
export function victory(data,run){
  const score={points:run.collected*10,notes:run.collected,total:run.notes.length,ticks:data.ticks+run.ticks,tries:data.tries}
  const top=[...data.top,score].sort((a,b)=>b.points-a.points||a.tries-b.tries||a.ticks-b.ticks).slice(0,10)
  const unlocked=rewards(score).map((earned,i)=>earned||!!data.unlocked?.[i])
  return {top,last:score,unlocked,ticks:0,tries:0,intro:true,festival:true}
}
