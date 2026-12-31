import {create,step} from './engine.js'

// Each shot holds its own captions. The chase happens between shots 0 and 1.
export const shots=[
  [['Szepczący Las','W tej krainie nawet mosty śpiewały. Wystarczyło przebiec po nich w odpowiednim rytmie.'],
   ['Nutka','Echo! Ostatni na Święcie Melodii przez tydzień zmywa po kolacji!'],
   ['Echo','Chwileczkę, młoda. Przecież to dziś twoja kolej!']],
  [['Echo','Nutka? Dlaczego nikt już nie gra?'],
   ['','Smyczki wciąż tańczyły po strunach. Zamiast dźwięków z instrumentów wyrywały się złote nuty.'],
   ['Nieznajomy','Jeszcze tylko jeden głos…']],
  [['Nutka','Echo! Słyszysz mnie?'],
   ['Nieznajomy','Jak to możliwe? Wciąż potrafisz śpiewać…'],
   ['Echo','Trzymaj się! Nutka!']],
  [['','Kiedy Echo otworzył oczy, w łapce ściskał urwany wisiorek siostry. Cała polana siedziała w milczeniu.'],
   ['Lumi','Echo, spójrz na mnie. To ja, Lumi. Widziałem, dokąd ją zabrał.'],
   ['Echo','Lumi… ja nawet nie słyszę własnych kroków.'],
   ['Lumi','Zobacz, z wiru uciekło kilka nutek. Zbierz je. Może wtedy usłyszymy, jak nas woła.'],
   ['Echo','Znam jej sygnał. Trzy krótkie dźwięki. Czwarty zawsze należał do mnie.']]
]

export function chase(){
  const g=create(0)
  g.traps=[]
  g.notes=g.notes.slice(0,4)
  g.finish=2180
  g.festival=true
  return g
}
export function siblings(){
  const echo=chase(),nutka=chase()
  nutka.x+=242
  nutka.finish+=242
  return {echo,nutka}
}
export function chaseStep(pair,keys){
  const {echo,nutka}=pair
  const gap=runner=>{
    const floor=runner.tiles[runner.support]
    return floor.x+floor.w-runner.x
  }
  if(echo.ground && gap(echo)<51 && !keys.press && !echo.buffer){
    nutka.waiting=true
    return 'wait'
  }
  nutka.waiting=false
  step(nutka,{press:nutka.ground&&gap(nutka)<70,hold:true})
  step(echo,keys)
  if(echo.end==='win')return 'done'
  if(echo.end)return 'retry'
  return echo.ground&&gap(echo)<390?'jump':'run'
}

export function tip(g){
  if(g.end || g.festival)return ''
  if(g.level===0){
    if(g.x<890)return 'Przytrzymaj ekran, żeby skoczyć wyżej.'
    if(g.x>1670&&g.x<2220)return 'Ciernie! Przeskocz nad nimi.'
    if(g.x>g.marker+1050&&g.x<g.marker+1990)return 'Słyszysz? Trzy dźwięki. To Nutka!'
    if(g.x>g.finish-1180&&g.x<g.finish-390)return 'Prowadzi nas do tunelu. Już blisko!'
  }
  if(g.level===1&&g.x<580)return 'Dotknij lewej strony, by zrobić wślizg.'
  if(g.level===2&&g.x<820)return 'W powietrzu dotknij prawej strony drugi raz.'
  if(g.level===3&&g.x<670)return 'Traf w kryształ błyskawicą albo klawiszem F.'
  return ''
}
