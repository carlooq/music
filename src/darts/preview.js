import {combine} from './stats.js'
import {players,schedule,standings} from './season.js'

export function preview(s){
  const r=s.run,e=schedule[s.index],ranking=standings(s)
  const reports=r.reports||[]
  const sides=[0,r.opponent].map(id=>{
    const row=ranking.find(p=>p.id===id)
    const games=[]
    for(const round of r.rounds){
      for(const [a,b,x,y] of round.games){
        if(a!==id&&b!==id)continue
        const first=a===id
        games.push({against:players[first?b:a].name,us:first?x:y,them:first?y:x})
      }
    }
    const stats=id?r.formBook?.[id]:{...combine(...reports.map(m=>m.pair[0])),matches:reports.length}
    return {rank:row?.rank,money:row?.money||0,games,
      stats:stats?.darts&&stats.matches===games.length?stats:null}
  })
  return {sides,round:r.title,target:r.target,set:r.set,
    prize:r.phase==='main'?e.prizes[r.step+1]:null,
    qualifiers:r.phase==='qual',group:r.phase==='groups'}
}
