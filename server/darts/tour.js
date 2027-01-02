import {countries} from '../../src/darts/countries.js'
import {newSeason,start,finishLeg,concede} from './season.js'
import {schedule,entry,players,standings} from '../../src/darts/season.js'
import {career} from '../../src/darts/career.js'
import {shop,inventory,standard} from '../../src/darts/style.js'
import {fresh,collect,record} from '../../src/darts/game.js'
import {visit} from './visit.js'
import {startOpponent,computerShot,opponentProfile,levels} from '../../src/darts/opponent.js'
import {roster} from '../../src/darts/roster.js'

export const events=[
  {id:'local',name:'Pub Cup',prizes:[0,0,50,100,250,500]},
  {id:'open',name:'Polish Open',prizes:[0,0,250,600,1200,2500]},
  {id:'masters',name:'Neon Masters',prizes:[0,0,500,1250,2500,5000]},
  {id:'world',name:'World Finals',prizes:[0,0,1500,3000,6000,12000]}
]
export function calendar(now){
  const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(now)
  const date=new Date(day)
  date.setUTCDate(date.getUTCDate()-(date.getUTCDay()+6)%7)
  return {week:date.toISOString().slice(0,10),season:day.slice(0,4)+' Q'+Math.ceil(Number(day.slice(5,7))/3)}
}

function pick(pool,rng){return pool.splice(Math.floor(rng()*pool.length),1)[0]}
function qualifiers(rng){
  const first=['Igor','Damian','Daniel','Oskar','Patryk','Antoni','Tomasz','Jan','Bartosz','Piotr','Adam','Jakub']
  const last=['Wysocki','Leśny','Tomczyk','Kowal','Zimny','Pawlik','Sikora','Janik','Nowicki','Wrona','Król','Michalski']
  return Array.from({length:3},()=>{
    const name=pick(first,rng)+' '+pick(last,rng)
    return {name,id:'rookie-'+name,rookie:true}
  })
}
function draw(event,rng){
  const pool=event.id==='local'?roster.slice(96,128):event.id==='world'?roster.slice(0,16):event.id==='open'?roster.filter(p=>p.polish):roster.slice(0,48)
  return Array.from({length:7},()=>pick(pool,rng))
}
function round(run,opponents,rng){
  const bracket=[null,...opponents]
  run.rounds.push({bracket,winners:[]})
  const mode=run.stage<2?'301':'501'
  const bot=startOpponent(opponents[0],mode,rng)
  run.match={human:fresh(mode),computer:bot.game,form:bot.form}
}
// Simulate the other matches using the same dart rules and individual ratings.
function simulate(a,b,mode,rng){
  const bots=[a,b].map(p=>({...startOpponent(p,mode,rng),active:true}))
  for(let turn=0;turn<200;turn++){
    const bot=bots[turn%2]
    for(let i=0;i<3;i++){
      bot.game=record(bot.game,computerShot(bot,bots[1-turn%2].game.remaining,rng))
      if(bot.game.over)return bot.player
      if(bot.game.bust)break
    }
    bot.game=collect(bot.game)
  }
  return bots[0].game.remaining<=bots[1].game.remaining?a:b
}

function finishMatch(data,won,rng){
  const run=data.run,event=events.find(e=>e.id===run.event)
  const current=run.rounds.at(-1),{bracket,winners}=current
  winners.push(won?null:bracket[1])
  for(let i=2;i<bracket.length;i+=2)winners.push(simulate(bracket[i],bracket[i+1],run.match.human.mode,rng))
  if(won)run.stage++
  if(won&&run.stage<5){
    round(run,run.stage===2?draw(event,rng):winners.slice(1),rng)
    return
  }
  // Complete the rest of the main draw even if the player was eliminated.
  if(!won&&run.stage>=2){
    let field=winners
    while(field.length>1){
      const results=[]
      for(let j=0;j<field.length;j+=2)results.push(simulate(field[j],field[j+1],'501',rng))
      run.rounds.push({bracket:field,winners:results})
      field=results
    }
  }
  // Award each CPU entrant once, at elimination or as champion.
  data.rivals??={}
  for(const [index,r] of run.rounds.entries()){
    if(index<2)continue
    for(const p of r.bracket){
      if(!p)continue
      const advanced=r.winners.some(w=>w?.id===p.id)
      if(!advanced||index===4){
        const amount=event.prizes[advanced?5:index]
        data.rivals[p.id]=(data.rivals[p.id]||0)+amount
      }
    }
  }
  run.match=null
  const prize=event.prizes[run.stage]
  data.wallet+=prize
  data.total+=prize
  data.seasons[run.season]=(data.seasons[run.season]||0)+prize
  data.history.unshift({week:run.week,season:run.season,event:event.id,stage:run.stage,prize})
}

export const initial=()=>({version:0,owned:[],wallet:0,total:0,seasons:{},history:[],run:null})
export function applyTour(data,input,now,rng=Math.random){
  if(data.version!==input.version)return null
  const next=structuredClone(data)
  const {week,season}=calendar(now)
  const s=next.circuit
  const run=s?.run||next.run
  const index=s?.index
  let rolls=[]
  const endLeg=won=>s?finishLeg(s,won,rng):finishMatch(next,won,rng)
  if(input.action==='difficulty'){
    if(typeof input.level!=='string'||!Object.hasOwn(levels,input.level))return null
    next.level=input.level
    if(s?.run){
      s.run.level=input.level
      s.run.elite??=standings(s).slice(0,15).map(p=>p.id)
    }
  }else if(input.action==='buy'){
    const item=shop.find(i=>i.id===(input.item??input.pattern))
    if(!item||next.owned.includes(item.id)||next.wallet<item.price)return null
    next.wallet-=item.price
    next.owned.push(item.id)
  }else if(input.action==='equip'){
    const available=inventory(next)
    if(!Object.keys(standard).every(field=>available.some(p=>p.field===field&&p.index===input.look?.[field])))return null
    if(typeof input.country!=='string'||!Object.hasOwn(countries,input.country))return null
    next.look=Object.fromEntries(Object.keys(standard).map(k=>[k,input.look[k]]))
    next.country=input.country
  }else if(input.action==='career'){
    if(s||run?.match)return null
    next.circuit=newSeason()
    next.run=null
  }else if(input.action==='nextYear'){
    if(!s||s.index!==schedule.length)return null
    const year=s.results.slice(-57)
    s.archive.unshift({year:s.year,rank:year.at(-1).rank,titles:year.filter(r=>!r.winner).length,earned:year.reduce((a,r)=>a+r.prize,0)})
    s.year++
    s.index=0
    s.last=[]
  }else if(input.action==='advance'){
    if(!s||run||input.index!==index||!Number.isInteger(input.to)||input.to<=index||input.to>=schedule.length)return null
    while(s.index<input.to){
      const absent=entry(s)==='Bez kwalifikacji'
      start(s,true,rng,next.level)
      if(absent)s.results.at(-1).place='Brak awansu'
    }
  }else if(input.action==='start'||input.action==='skip'){
    if(!s||run||!schedule[index]||input.index!==index)return null
    const absent=entry(s)==='Bez kwalifikacji'
    if(absent&&input.action==='start')return null
    start(s,input.action==='skip',rng,next.level)
    if(absent)s.results.at(-1).place='Brak awansu'
  }else if(input.action==='concede'&&s?.run){
    concede(s,rng)
  }else if(input.action==='enter'&&!s){
    const event=events.find(e=>e.id===input.event)
    if(event?.id==='world'&&!career(data).qualified)return null
    if(!event||run?.match||data.history.some(h=>h.week===week&&h.event===event.id))return null
    next.run={event:event.id,week,season,stage:0,rounds:[]}
    round(next.run,qualifiers(rng),rng)
  }else if(input.action==='withdraw'&&!s&&run?.match){
    run.match=null
    run.withdrawn=true
    next.history.unshift({week:run.week,season:run.season,event:run.event,stage:run.stage,prize:0,withdrawn:true})
  }else if(input.action==='visit'&&run?.match){
    const m=run.match
    const game=visit(m.human,input.darts)
    if(!game)return null
    delete m.opening
    m.human=game
    if(m.human.over)endLeg(true)
    else{
      if(!m.human.bust&&m.human.turn.length!==3)return null
      m.human=collect(m.human)
      const bot={...opponentProfile(s?players[run.opponent]:run.rounds.at(-1).bracket[1],m.level,m.elite),game:m.computer,form:m.form,active:true}
      while(!bot.game.over&&!bot.game.bust&&bot.game.turn.length<3){
        const values=Array.from({length:4},rng)
        rolls.push([...values])
        bot.game=record(bot.game,computerShot(bot,m.human.remaining,()=>values.shift()))
      }
      m.computer=collect(bot.game)
      if(bot.game.over)endLeg(false)
    }
  }else return null
  if(s&&s.index===index+1){
    const prize=s.results.at(-1).prize
    next.wallet+=prize
    next.total+=prize
    next.seasons[season]=(next.seasons[season]||0)+prize
  }
  next.version++
  return {data:next,rolls}
}
