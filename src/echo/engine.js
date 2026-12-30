// Fixed 120 Hz simulation. All world distances are independent of screen size.
export const HZ = 120
export const routes = [
  { title: 'Pierwszy szept', speed: 265,
    story: 'Las zamilkł. Lumi znalazła pierwsze nuty między korzeniami. Zbierz je i dotrzyj do świetlnej bramy.',
    help: 'Przytrzymaj skok, żeby polecieć wyżej.',
    // width, surface height, gap after platform, obstacles in local coordinates
    path: [[940,400,85],[530,375,105],[690,410,80,330],[410,350,120],[540,395,110],[790,370,0,290]] },
  { title: 'Cierniowy tunel', speed: 295,
    story: 'Ciernie zagłuszają melodię. Prześlizgnij się pod wiszącymi pnączami i przeskocz te na ziemi.',
    help: 'Trzymaj wślizg pod czerwonymi pnączami.',
    path: [[980,400,110,-590],[820,360,120,265,-560],[540,400,135,-240],[720,350,140,-205,480],[520,390,110,220],[900,360,0,-240,-510]] },
  { title: 'Ponad koronami', speed: 320,
    story: 'Echo słyszy odpowiedź zza przepaści. Drugi skok w powietrzu pozwoli dotrzeć do ostatniej bramy lasu.',
    help: 'Na szczycie skoku naciśnij skok ponownie.',
    path: [[820,400,310],[540,345,145,-245],[600,400,345,230],[480,365,160,-180],[420,315,320],[790,390,155,-230,520],[470,350,360],[910,385,0,245,-560]] }
]
export function create(level) {
  const tiles=[], notes=[], traps=[]
  let x=0
  for(const [w,y,gap,...obstacles] of routes[level].path){
    tiles.push({x,w,y})
    for(const offset of obstacles){
      const hanging=offset<0, center=x+Math.abs(offset)
      traps.push({x:center,y,hanging})
      notes.push({x:center,y:y-(hanging?14:145)})
    }
    for(let i=110;i<w-95;i+=105){
      if(obstacles.every(o=>Math.abs(Math.abs(o)-i)>140))notes.push({x:x+i,y:y-30})
    }
    x+=w
    if(gap){
      const high=gap>250
      for(let i=0;i<3;i++)notes.push({x:x+gap*(i/2),y:y-(high?[100,165,200]:[126,159,126])[i]})
    }
    x+=gap
  }
  return {level,tiles,notes,traps,finish:x-115,x:100,y:400,vy:0,ticks:0,ground:true,
    grace:0,buffer:0,extra:level===2,slide:false,collected:0,end:null}
}
export function step(g,keys){
  if(g.end)return
  g.ticks++
  if(keys.press)g.buffer=14
  if(g.ground)g.grace=11
  if(g.buffer && (g.grace || g.extra)){
    if(!g.grace)g.extra=false
    g.grace=g.buffer=0
    g.ground=false
    g.vy=-720
  }
  if(g.buffer)g.buffer--
  if(g.grace)g.grace--
  if(!keys.hold && g.vy < -535)g.vy=-535
  g.slide=!!(g.level && keys.down && g.ground)
  g.x+=(routes[g.level].speed+(g.slide?28:0))/HZ
  const old=g.y
  g.vy+=1750/HZ
  g.y+=g.vy/HZ
  g.ground=false
  for(const t of g.tiles){
    if(g.x+9>=t.x && g.x-9<=t.x+t.w && old<=t.y && g.y>=t.y){
      g.y=t.y
      g.vy=0
      g.ground=true
      g.extra=g.level===2
      break
    }
  }
  const height=g.slide?23:46
  if(g.y>565)g.end='Przepaść'
  for(const t of g.traps){
    if(t.hanging ? Math.abs(g.x-t.x)<54 && g.y-height<t.y-33 :
      Math.abs(g.x-t.x)<33 && g.y>t.y-34 && g.y-height<t.y)g.end=t.hanging?'Wykonaj wślizg':'Przeskocz ciernie'
  }
  for(const n of g.notes){
    if(!n.taken && Math.abs(n.x-g.x)<29 && n.y>=g.y-height-24 && n.y<=g.y+24){
      n.taken=g.ticks
      g.collected++
    }
  }
  if(!g.end && g.x>=g.finish)g.end='win'
}
