import {roster} from './roster.js'

// Index zero is always the user's Tour Card. Keep IDs stable across saves.
export const players=[{name:'Ty',id:'me'},...roster,...Array.from({length:31},(_,i)=>({
  name:['Kamil','Tobias','Oscar','Max','Daniel','Alex'][i%6]+' '+['Winter','Fox','Keller','Silva','Brun','Marin'][Math.floor(i/6)],
  country:['DE','ENG','NL','PT','FR','ES'][Math.floor(i/6)],id:'qualifier-'+i,rookie:true
}))]
export const cash=n=>n.toLocaleString('pl-PL')+' H£'
export const stages={2:'Finał',4:'Półfinał',8:'Ćwierćfinał'}
export const roundName=n=>stages[n]||'TOP '+n
// 2026 PDC ranking schedule. Payouts indexed from the first main round.
const specs={
 pc:[128,[0,1250,2000,3000,4000,6500,10000,15000],[6,6,6,6,6,7,8],'local','128 kart zawodnika'],
 et:[48,[2000,3500,5000,8000,10000,15000,35000],[6,6,6,6,7,8],'open','16 rozstawionych, 16 z ProTour i 16 z eliminacji'],
 masters:[32,[5000,10000,17500,30000,50000,100000],[2,3,4,5,6],'masters','TOP 24 świata i 8 z eliminacji',2],
 uk:[160,[0,1250,2000,3000,7500,12500,20000,35000,60000,120000],[6,6,6,10,10,10,10,11,11],'open','128 kart i 32 gości. TOP 96 wchodzi etapami'],
 match:[32,[12500,22500,35000,65000,125000,225000],[10,11,16,17,18],'masters','TOP 16 świata i kolejnych 16 z ProTour'],
 gp:[32,[7500,20000,35000,50000,80000,150000],[2,3,3,5,6],'masters','TOP 16 świata i kolejnych 16 z ProTour · double-in',3],
 ec:[32,[7500,20000,35000,50000,80000,150000],[6,10,10,11,11],'open','TOP 32 European Tour'],
 slam:[48,[5000,20000,35000,60000,100000,200000],[5,10,16,16,16],'masters','Zwycięzcy i finaliści, potem ranking świata · 16 grup po 3'],
 finals:[64,[4000,7000,15000,27500,40000,70000,130000],[6,6,10,10,11,11],'local','TOP 64 Players Championship'],
 wc:[128,[15000,25000,35000,60000,100000,200000,400000,1000000],[3,3,4,4,5,6,7],'world','TOP 40 świata, kolejnych 40 z ProTour i 48 gości',3]
}
const list=[]
function add(date,type,name){
 const [size,prizes,targets,art,rule,set]=specs[type]
 list.push({date,type,name,size,prizes,targets,art,rule,set})
}
'0209 0210 0216 0217 0224 0225 0330 0331 0413 0414 0427 0428 0504 0505 0512 0513 0518 0519 0602 0603 0616 0617 0706 0707 0728 0729 0825 0826 0922 0923 1028 1029 1104 1105'.split(' ').forEach((date,i)=>add(date,'pc','Players Championship '+(i+1)))
;['Poland Darts Open','European Darts Trophy','Belgian Darts Open','German Darts Grand Prix','European Darts Grand Prix','Austrian Darts Open','International Darts Open','Baltic Sea Darts Open','Slovak Darts Open','European Darts Open','Hungarian Darts Trophy','Czech Darts Open','Flanders Darts Trophy','Swiss Darts Trophy','Dutch Darts Championship'].forEach((name,i)=>add('0220 0313 0320 0404 0417 0508 0522 0529 0619 0710 0828 0904 0911 1009 1016'.split(' ')[i],'et',name))
add('0128','masters','World Masters')
add('0306','uk','UK Open')
add('0718','match','World Matchplay')
add('0928','gp','World Grand Prix')
add('1022','ec','European Championship')
add('1114','slam','Grand Slam of Darts')
add('1127','finals','Players Championship Finals')
add('1211','wc','World Darts Championship')
export const schedule=list.sort((a,b)=>a.date.localeCompare(b.date))
export const day=e=>e.date.slice(2)+'.'+e.date.slice(0,2)
export function standings(s,kind='world'){
 const points=players.map(()=>0)
 const count=kind==='world'?114:kind==='pro'?57:s.index
 for(const result of s.results.slice(-count||s.results.length)){
   const type=schedule[result.i].type
   if(kind==='pro'?!['pc','et'].includes(type):kind!=='world'&&type!==kind)continue
   for(let j=0;j<result.pay.length;j+=2)points[result.pay[j]]+=result.pay[j+1]
 }
 return points.map((money,id)=>({money,id})).filter(r=>r.money||r.id<128)
   .sort((a,b)=>b.money-a.money||(a.id||999)-(b.id||999))
   .map((r,i)=>({...r,rank:i+1}))
}
export function entrants(s){
 const e=schedule[s.index]
 if(!e)return []
 const order=k=>standings(s,k).map(r=>r.id)
 const cards=order('world').filter(id=>id<128)
 const unique=a=>[...new Set(a)]
 const pro=order('pro')
 switch(e.type){
 case 'pc':return unique([...pro,...cards]).filter(id=>id<128)
 case 'uk':return [...cards,...Array.from({length:32},(_,i)=>128+i)]
 case 'ec':case 'finals':return order(e.type==='ec'?'et':'pc').slice(0,e.size)
 case 'masters':return order().slice(0,24)
 case 'slam':{
   const events=s.results.slice(-57).filter(r=>!['pc','et'].includes(schedule[r.i].type))
   return unique([...events.map(r=>r.winner),...events.map(r=>r.second),...s.results.slice(-s.index).map(r=>r.winner),...order()]).slice(0,48)
 }
 case 'wc':return unique([...order().slice(0,40),...pro]).slice(0,80)
 default:return unique([...order().slice(0,16),...pro]).slice(0,32)
 }
}
export function entry(s){
 const e=schedule[s.index]
 if(!e)return ''
 return entrants(s).includes(0)?'Turniej główny':['masters','et'].includes(e.type)?'Eliminacje':'Bez kwalifikacji'
}
