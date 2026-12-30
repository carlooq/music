// Fixed 120 Hz simulation. All world distances are independent of screen size.
export const CLEARANCE = 49
export const HZ = 120
export const routes = [
  { title: 'Pierwszy szept', speed: 265,
    story: 'Las zamilkł. Lumi znalazła pierwsze nuty między korzeniami. Zbierz je i dotrzyj do świetlnej bramy.',
    help: 'Dotknij prawej połowy ekranu. Przytrzymaj, żeby skoczyć wyżej.',
    // width, surface height, gap after platform, obstacles in local coordinates
    path: [[940,400,85],[530,375,105],[690,410,80,330],[410,350,120],[540,395,110],[790,370,0,290]] },
  { title: 'Cierniowy tunel', speed: 295,
    story: 'Ciernie zagłuszają melodię. Prześlizgnij się pod wiszącymi pnączami i przeskocz te na ziemi.',
    help: 'Przytrzymaj lewą stronę pod pnączami. Prawa to skok.',
    path: [[980,400,110,-590],[820,360,120,265,-560],[540,400,135,-240],[720,350,140,-205,480],[520,390,110,220],[900,360,0,-240,-510]] },
  { title: 'Ponad koronami', speed: 320,
    story: 'Nad przepaścią słychać trzepot skrzydeł. Przeleć nad nietoperzem lub przemknij pod nim. Drugi skok w powietrzu pozwoli dotrzeć do ostatniej bramy lasu.',
    help: 'Na szczycie skoku dotknij prawej strony ponownie.',
    path: [[820,400,310],[540,345,145,-245],[600,400,345,230],[480,365,160,-180],[420,315,320],[790,390,155,-230,520],[470,350,360],[910,385,0,245,-560]] },
  { title: 'Głos kryształu', speed: 300,
    story: 'Fioletowe kryształy więżą głos lasu. Rozbij je impulsem światła, zanim zagrodzą Ci drogę.',
    help: 'Strzelaj przyciskiem z błyskawicą lub klawiszem F.',
    crystals: [720, 2040, 3440, 4680],
    path: [[1080,400,110],[1200,365,115,-305],[1260,395,120,350],[1180,380,0,-295]] }
]
export function create(level) {
  const tiles=[], notes=[], traps=[]
  let x=0, floorCount=0, overheadCount=0
  for(const [w,y,gap,...obstacles] of routes[level].path){
    tiles.push({x,w,y})
    for(const offset of obstacles){
      const hanging=offset<0, center=x+Math.abs(offset)
      const kind=hanging
        ? (++overheadCount%2===0 || level===3 ? 'bat':'vine')
        : (++floorCount%2 ? 'bramble':'cap')
      traps.push({x:center,origin:center,y,hanging,kind})
      if(!hanging)notes.push({x:center,y:y-132})
    }
    if(!obstacles.length || x===0)notes.push({x:x+w*.42,y:y-39})
    x+=w
    if(gap){
      const high=gap>250
      notes.push({x:x+gap/2,y:y-(high?190:136)})
    }
    x+=gap
  }
  const crystals=(routes[level].crystals||[]).map(x=>({x,y:tiles.find(t=>x>=t.x && x<t.x+t.w).y}))
  return {motion:{stride:0,air:0,slide:0,pitch:0,recoil:0},jumpTick:null,
    crystals,shots:[],cooldown:0,slideTimer:0,events:[],level,tiles,notes,traps,finish:x-115,x:100,y:400,vy:0,ticks:0,ground:true,
    grace:0,buffer:0,extra:level>=2,slide:false,collected:0,end:null}
}
export function step(g,keys){
  if(g.end)return
  g.ticks++
  g.events.length=0
  if(g.cooldown)g.cooldown--
  if(keys.fire && g.crystals.length && !g.cooldown){
    g.shots.push({x:g.x+15,y:g.y-(g.slide?15:31)})
    g.cooldown=36
    g.events.push('fire')
  }
  for(const shot of g.shots){
    shot.x+=950/HZ
    const hit=g.crystals.find(c=>!c.broken && Math.abs(shot.x-c.x)<31 && shot.y>=c.y-175 && shot.y<=c.y)
    if(hit){
      hit.broken=g.ticks
      shot.spent=true
      g.events.push('break')
    }
  }
  if(g.shots.length)g.shots=g.shots.filter(s=>!s.spent && s.x-g.x<660)
  const grounded=g.ground, sliding=g.slide
  if(keys.duck && g.level)g.slideTimer=88
  if(keys.press)g.buffer=14
  if(g.ground)g.grace=11
  if(g.buffer && (g.grace || g.extra)){
    g.events.push(g.grace?'jump':'double')
    g.jumpTick=g.ticks
    g.released=false
    if(!g.grace)g.doubleAt={x:g.x,y:g.y,tick:g.ticks}
    g.slideTimer=0
    if(!g.grace)g.extra=false
    g.grace=g.buffer=0
    g.ground=false
    g.vy=-720
  }
  if(g.buffer)g.buffer--
  if(g.grace)g.grace--
  // One release impulse over the first 175 ms. Holding longer keeps the
  // original full jump arc. A quick tap still clears the first gap.
  if(!keys.hold && !g.released && g.jumpTick!==null && g.vy<0){
    g.vy+=185*Math.max(0,1-(g.ticks-g.jumpTick)/21)
    g.released=true
  }

  const dx=(routes[g.level].speed+28*g.motion.slide)/HZ
  g.x+=dx
  const old=g.y
  g.vy+=1750/HZ
  g.y+=g.vy/HZ
  g.ground=false
  for(const t of g.tiles){
    if(g.x+9>=t.x && g.x-9<=t.x+t.w && old<=t.y && g.y>=t.y){
      g.y=t.y
      g.vy=0
      g.ground=true
      g.extra=g.level>=2
      break
    }
  }
  // Don't stand up into a hazard if the finger lifts halfway through.
  const inside=sliding && g.traps.some(t=>t.hanging && Math.abs(t.x-g.x)<(t.kind==='vine'?55:44))
  g.slide=!!(g.level && g.ground && (keys.down||g.slideTimer||inside))
  if(g.slideTimer)g.slideTimer--
  if(g.ground && !grounded){g.landed=g.ticks;g.events.push('land')}
  if(g.slide && !sliding)g.events.push('slide')
  const m=g.motion
  const previousStep=Math.floor(m.stride*2)
  if(g.ground && !grounded)m.stride=previousStep/2
  else if(g.ground && !g.slide)m.stride+=dx/112
  if(g.ground && !g.slide && grounded && Math.floor(m.stride*2)>previousStep){
    g.foot={tick:g.ticks,x:g.x+6,y:g.y}
    g.events.push('foot')
  }
  m.air=Math.max(0,Math.min(1,m.air+(g.ground?-1/10:1/11)))
  m.slide=Math.max(0,Math.min(1,m.slide+(g.slide?1/9:-1/13)))
  m.pitch+=(Math.max(-1,Math.min(1,g.vy/620))-m.pitch)*.19
  m.recoil+=((g.cooldown>23?1:0)-m.recoil)*.32
  const height=g.slide?24:56
  if(g.crystals.some(c=>!c.broken && Math.abs(c.x-g.x)<32 && g.y>c.y-170))g.end='Rozbij kryształ'
  if(g.y>565)g.end='Przepaść'
  for(const t of g.traps){
    const phase=g.ticks/HZ*3+t.origin
    if(t.kind==='bramble')t.x=t.origin+20*Math.sin(phase)
    if(t.kind==='bat')t.x=t.origin+18*Math.sin(phase)
    t.size=t.kind==='cap'?49+12*Math.sin(phase):44
    const dx=Math.abs(g.x-t.x)
    if(t.kind==='vine' && dx<54 && g.y-height<t.y-CLEARANCE)g.end='Wykonaj wślizg'
    if(t.kind==='bat' && dx<40 && g.y-height<t.y-43 && g.y>t.y-95)g.end='Omiń nietoperza'
    if(!t.hanging && dx<33 && g.y>t.y-t.size && g.y-height<t.y)
      g.end=t.kind==='cap'?'Przeskocz grzyba':'Przeskocz ciernie'
  }
  for(const n of g.notes){
    if(!n.taken && Math.abs(n.x-g.x)<29 && n.y>=g.y-height-24 && n.y<=g.y+24){
      n.taken=g.ticks
      g.collected++
      g.events.push('note')
    }
  }
  if(!g.end && g.x>=g.finish)g.end='win'
  if(g.end)g.events.push(g.end==='win'?'win':'miss')
}
