import {buildRun,step} from './engine.js'

// A separate set of short stages. Palette indices only select landscape and pace.
export const lessons={
  river:{level:0,title:'Kładka nad młynem',friend:'Nutka',path:[[850,400,85],[860,364,0]],
    surfaces:[[0],[2]],cue:'Skacz z krawędzi. Poczekam po drugiej stronie.',action:'jump'},
  tunnel:{level:1,title:'Skrót pod sceną',friend:'Nutka',path:[[1320,400,0,-900]],
    surfaces:[[2]],cue:'Latarnia opadła. Prześlizgnij się pod nią.',action:'slide'},
  wind:{level:2,title:'Zerwany most',friend:'Nutka',path:[[870,400,310],[880,358,0]],
    surfaces:[[1],[0]],cue:'Tu musisz odbić się drugi raz. Patrz.',action:'double'},
  rescue:{level:3,title:'Uwięzione światło',friend:'Lumi',path:[[1630,400,0]],crystals:[1010],
    surfaces:[[3]],cue:'Echo! Jestem w krysztale. Strzel w pęknięcie!',action:'fire'},
  pursuit:{level:3,title:'W ślad za głosem',friend:'Lumi',path:[[1420,400,292,-682],[1640,360,0,-1080]],
    surfaces:[[1],[3]],crystals:[2350],cue:'Szybko! Zanim ślad zgaśnie!',action:'combine'}
}
export const instructions={
  jump:'Przytrzymaj prawą stronę lub spację, żeby skoczyć.',
  again:'Puść i skocz ponownie w powietrzu (prawa strona lub spacja).',
  slide:'Dotknij lewej strony lub wciśnij ↓, żeby zrobić wślizg.',
  fire:'Dotknij błyskawicy lub naciśnij F, żeby strzelić.'
}
export function rehearsal(id){
  const lesson=lessons[id]
  function runner(){
    const g=buildRun(lesson.level,lesson,lesson.surfaces)
    g.festival=true
    g.lesson=id
    if(id==='tunnel')g.traps[0].skin='lantern'
    if(id==='pursuit'){
      for(const t of g.traps)t.kind=t.skin='vine'
      // The trail drops under the thorns, arcs over the gap and leads into the dark.
      g.notes=[[682,390],[1150,360],[1480,265],[1610,120],[1740,162],[2120,323],[2792,350],[3040,322]]
        .map(([x,y])=>({x,y}))
    }
    return g
  }
  const echo=runner(),nutka=lesson.friend==='Nutka'?runner():null
  if(nutka){
    nutka.x+=225
    nutka.finish=echo.finish+35
  }
  return {echo,nutka,lesson,done:new Set(),wait:null}
}
function guide(g){
  const floor=g.tiles[g.support]
  const edge=floor.x+floor.w-g.x
  const gap=g.tiles[g.support+1]?.x-floor.x-floor.w
  const obstacle=g.traps.find(t=>t.x>g.x&&t.x-g.x<107)
  if(g.ground&&obstacle&&!g.slide)return 'slide'
  if(g.ground&&gap>0&&edge<47)return 'jump'
  if(!g.ground&&g.extra&&gap>200&&g.vy>=-40&&g.x<g.tiles[g.support+1].x)return 'again'
  if(g.crystals.some(t=>!t.broken&&t.x>g.x&&t.x-g.x<326)&&!g.shots.length&&!g.cooldown)return 'fire'
}
function command(action){
  return action==='fire'?'fire':action==='slide'?'duck':'press'
}
export function practice(pair,keys){
  const {echo:g,nutka,lesson,done}=pair
  const action=guide(g)
  const assist=lesson.action!=='combine'||pair.assisted
  g.events.length=0
  pair.wait=null
  // Finish the demonstration while Echo is waiting at the edge.
  if(nutka&&!nutka.end&&(!nutka.waiting||nutka.x-g.x<370)){
    const next=guide(nutka)
    step(nutka,next?{hold:true,[command(next)]:true}:{hold:true})
    nutka.waiting=!!nutka.end
  }
  if(assist&&action&&!keys[command(action)]){
    pair.wait=action
    // Stop the guide on the landing instead of letting her run off camera.
    if(nutka&&nutka.ground&&nutka.x-g.x>460)nutka.waiting=true
    return 'wait'
  }
  step(g,assist?{...keys,hold:true}:keys)
  for(const event of g.events)done.add(event)
  if(g.end==='win'){
    const needed=lesson.action!=='combine'?[lesson.action]:['slide','double','break']
    return needed.every(a=>done.has(a))&&g.crystals.every(t=>t.broken)?'done':'retry'
  }
  return g.end?'retry':'running'
}
export function guidance(pair){
  if(pair.wait)return instructions[pair.wait]
  const g=pair.echo
  if(g.lesson==='pursuit'){
    if(g.x<700)return 'Pod cierniami! Lewa strona.'
    if(g.x<1640)return 'Przepaść! Skocz dwa razy po prawej.'
    if(g.x<2370&&!g.crystals[0].broken)return 'Rozbij kryształ błyskawicą!'
    if(g.x<2850)return 'Jeszcze jeden wślizg!'
    return 'Widzę ślady Nutki!'
  }
  if(g.lesson==='rescue'&&pair.done.has('break'))return 'Już jestem. Teraz posłuchaj.'
  if(g.lesson!=='rescue'&&pair.done.has(pair.lesson.action))return g.ground?'Słyszysz dzwon? Jeszcze zdążymy.':'…'
  return pair.lesson.cue
}
