import {retire} from './profile.js'
import {combine,line} from '../../src/darts/stats.js'
import {players,schedule,standings,entrants,roundName} from '../../src/darts/season.js'
import {opponentProfile,computerShot} from '../../src/darts/opponent.js'
import {fresh,collect,record} from '../../src/darts/game.js'

function shuffle(ids,rng){
 const a=ids.slice()
 for(let i=a.length-1;i>0;i--){
   const j=Math.floor(rng()*(i+1))
   ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
const ids=players.map((_,i)=>i)
function rival(run,id){
 return opponentProfile(players[id],run.level,run.elite?.includes(id))
}
// CPU-only matches sample individual legs; longer formats reward consistency.
function simulate(run,a,b,target,set,rng){
 const chance=1/(1+Math.exp((rival(run,b).avg-rival(run,a).avg)/10+(rng()-.5)*.4))
 const score=[0,0]
 do{
   const legs=[0,0]
   do{legs[rng()<chance?0:1]++}while(Math.max(...legs)<(set||1))
   score[legs[0]>legs[1]?0:1]++
 }while(Math.max(...score)<target)
 return score
}

// In a live bracket every leg used for the preview is scored dart by dart.
// Keep just the totals while the event is active. Skipped tournaments stay fast.
function playBots(run,a,b,rng){
 const bots=[a,b].map(id=>({...rival(run,id),active:true,form:Math.floor(rng()*5)-2}))
 const score=[0,0],legs=[0,0],totals=[combine(),combine()]
 const first=rng()<.5?0:1
 while(Math.max(...score)<run.target){
   const starter=(first+score[0]+score[1]+legs[0]+legs[1])%2
   for(const bot of bots)bot.game={...fresh('501'),doubleIn:run.type==='gp'}
   let winner=-1
   for(let visit=0;visit<200&&winner<0;visit++){
     const side=(starter+visit)%2,bot=bots[side]
     for(let i=0;i<3;i++){
       bot.game=record(bot.game,computerShot(bot,bots[1-side].game.remaining,rng))
       if(bot.game.over){winner=side;break}
       if(bot.game.bust)break
     }
     bot.game=collect(bot.game)
   }
   if(winner<0)return simulate(run,a,b,run.target,run.set,rng)
   for(let i=0;i<2;i++)totals[i]=combine(totals[i],line(bots[i].game))
   if(++legs[winner]===(run.set||1)){
     score[winner]++
     legs.fill(0)
   }
 }
 run.formBook??={}
 for(const [i,id] of [a,b].entries()){
   const prev=run.formBook[id]
   run.formBook[id]={...combine(prev,totals[i]),matches:(prev?.matches||0)+1}
 }
 return score
}

function pay(run,id,n){
 if(n)run.pay.push(id,n)
 if(id===0)run.prize=n
}
function leg(run,rng){
 const game=()=>({...fresh('501'),doubleIn:run.type==='gp'})
 const m=run.match={human:game(),computer:game(),form:run.form,level:run.matchLevel||'real',elite:!!run.elite?.includes(run.opponent)}
 // Alternate set openers independently from legs within each set.
 if((run.score[0]+run.score[1]+run.legs[0]+run.legs[1])%2){
   m.opening=[]
   const b={...opponentProfile(players[run.opponent],m.level,m.elite),form:m.form,game:m.computer,active:true}
   for(let i=0;i<3;i++)b.game=record(b.game,computerShot(b,501,rng,m.opening))
   m.computer=collect(b.game)
 }
}
function begin(run,id,rng){
 run.nines=0
 run.acc=[]
 run.matchLevel=run.level||'real'
 run.opponent=id
 run.score=[0,0]
 run.legs=[0,0]
 run.legCount=0
 run.form=Math.floor(rng()*5)-2
 leg(run,rng)
}
function matches(run,field,title,target,set){
 run.title=title
 run.target=target
 run.set=set||0
 run.pairs=[]
 for(let i=0;i<field.length;i+=2)run.pairs.push([field[i],field[i+1]])
 run.rounds.push({title,games:[]})
}
function main(run,e,rng){
 const field=run.direct
 run.phase='main'
 run.step=0
 if(e.type==='slam'){
   run.groups=[]
   const draw=[...field.slice(0,16),...shuffle(field.slice(16),rng)]
   for(let i=0;i<16;i++)run.groups.push([draw[i],draw[i+16],draw[i+32]])
   run.phase='groups'
   matches(run,run.groups.flatMap(([a,b,c])=>[a,b,b,c,a,c]),'Faza grupowa',5)
   return
 }
 let draw
 if(e.type==='uk'){
   draw=shuffle(field.slice(96),rng)
   run.wait=[field.slice(64,96),field.slice(32,64),field.slice(0,32)]
 }else if(e.type==='et'){
   draw=shuffle(field.slice(16,32),rng).flatMap((a,i)=>[a,field[32+i]])
   run.wait=[field.slice(0,16)]
 }else{
   // Spread the seeds across opposite halves, quarters and eighths.
   const count=({pc:32,wc:32,masters:16,gp:8,match:16})[e.type]||field.length/2
   let order=[1,2]
   while(order.length<count)order=order.flatMap(i=>[i,order.length*2+1-i])
   const others=shuffle(field.slice(count),rng)
   draw=order.flatMap(i=>[field[i-1],...others.splice(0,field.length/count-1)])
   run.wait=[]
 }
 matches(run,draw,roundName(e.size),e.targets[0],e.set)
}
function result(run,a,b,score){
 run.rounds.at(-1).games.push([a,b,...score])
 if(!a||!b)run.place=run.title
}
function groups(run,rng){
 const winners=[]
 for(const group of run.groups){
   const stats=group.map(id=>{
     let wins=0,diff=0
     for(const [a,b,x,y] of run.rounds.at(-1).games){
       if(id!==a&&id!==b)continue
       const margin=id===a?x-y:y-x
       wins+=Number(margin>0)
       diff+=margin
     }
     return {id,wins,diff,tie:rng()}
   }).sort((a,b)=>b.wins-a.wins||b.diff-a.diff||a.tie-b.tie)
   winners.push(stats[0].id)
   pay(run,stats[1].id,12500)
   pay(run,stats[2].id,5000)
 }
 run.phase='main'
 run.wait=[]
 run.step=1
 matches(run,winners,'TOP 16',10)
}
function finish(s,r,e,winner,second){
 pay(r,winner,e.prizes.at(-1))
 const before=standings(s)
 const row={reports:r.reports||[],i:s.index,winner,second,pay:r.pay,prize:r.prize||0,place:winner===0?'Mistrz':r.place}
 s.results.push(row)
 if(s.results.length>114)retire(s,s.results.shift())
 s.index++
 const prev=Object.fromEntries(before.map(p=>[p.id,p.rank]))
 const after=standings(s)
 s.moves=after.map(p=>(prev[p.id]||p.rank)-p.rank)
 row.rank=after.find(p=>!p.id).rank
 s.last=r.rounds
 s.run=null
}
// Resolve all other matches up to the next human pairing or the podium.
function progress(s,rng){
 const r=s.run,e=schedule[s.index]
 while(s.run){
   while(r.pairs.length){
     const [a,b]=r.pairs.shift()
     if(!a||!b){
       begin(r,a||b,rng)
       return
     }
     result(r,a,b,r.quick?simulate(r,a,b,r.target,r.set,rng):playBots(r,a,b,rng))
   }
   if(r.phase==='groups'){groups(r,rng);continue}
   const won=[],lost=[]
   for(const [a,b,x,y] of r.rounds.at(-1).games){
     won.push(x>y?a:b)
     lost.push(x>y?b:a)
   }
   if(r.phase==='qual'){
     if(e.type==='masters')for(const id of lost)pay(r,id,({64:750,32:1000,16:2500})[lost.length*2]||0)
     if(won.length+ r.direct.length===e.size){
       r.direct.push(...won)
       main(r,e,rng)
     }else matches(r,won,'Eliminacje · '+won.length,6)
     continue
   }
   for(const id of lost)pay(r,id,e.prizes[r.step])
   if(won.length===1){finish(s,r,e,won[0],lost[0]);return}
   r.step++
   const add=r.wait.shift()||[]
   const draw=e.type==='uk'?shuffle([...won,...add],rng):add.length?add.flatMap((id,i)=>[id,won[i]]):won
   matches(r,draw,roundName(draw.length+r.wait.flat().length),e.targets[r.step],e.set)
 }
}
export function start(s,skip,rng=Math.random,level='real'){
 const e=schedule[s.index],direct=entrants(s)
 const pool=shuffle(ids.filter(i=>i&&!direct.includes(i)),rng)
 if(skip&&direct.includes(0))direct[direct.indexOf(0)]=pool.pop()
 const r=s.run={level,elite:standings(s).slice(0,15).map(p=>p.id),quick:skip,type:e.type,pay:[],rounds:[],direct,place:skip?'Pominięto':'Poza stawką'}
 if(e.type==='wc'){
   const guests=pool.filter(i=>i>=128)
   direct.push(...[...guests,...pool.filter(i=>i<128)].slice(0,48))
 }
 if(direct.length<e.size){
   r.phase='qual'
   const draw=shuffle([...(!skip&&!direct.includes(0)?[0]:[]),...pool].slice(0,128),rng)
   matches(r,draw,'Eliminacje · 128',6)
 }else main(r,e,rng)
 progress(s,rng)
}
export function finishLeg(s,won,rng){
 const r=s.run,k=won?0:1
 r.acc=[r.match.human,r.match.computer].map((game,i)=>combine(r.acc?.[i],line(game)))
 if(won&&r.match.human.over&&r.match.human.count===9)r.nines=(r.nines||0)+1
 r.legCount++
 if(++r.legs[k]>=(r.set||1)){
   r.score[k]++
   r.legs=[0,0]
 }
 if(r.score[k]<r.target){leg(r,rng);return}
 if(r.acc.some(a=>a.darts)){
   r.reports??=[]
   r.reports.push({id:r.opponent,title:r.title,score:r.score,pair:r.acc,nines:r.nines||0})
 }
 if(!won&&r.phase!=='groups')r.quick=true
 result(r,0,r.opponent,r.score)
 progress(s,rng)
}
export function concede(s,rng){
 s.run.quick=true
 const r=s.run
 do{
   result(r,0,r.opponent,[r.score[0],r.target])
   progress(s,rng)
 }while(s.run)
}
let baseline
export function newSeason(){
 if(!baseline){
   let seed=127
   const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
   const s={index:0,results:[]}
   for(let i=0;i<114;i++){
     start(s,true,rng)
     if(s.index===57)s.index=0
   }
   baseline=s.results
 }
 return {year:1,index:0,results:structuredClone(baseline),run:null,moves:[],archive:[]}
}
