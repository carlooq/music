import {combine} from '../../src/darts/stats.js'
import {standings,schedule} from '../../src/darts/season.js'
import {equipped} from '../../src/darts/style.js'

function empty(){
  return {matches:0,wins:0,bestAverage:0,bestRank:null,stats:combine(),cups:[],nines:0}
}
function include(book,row,year){
  if(row.rank)book.bestRank=Math.min(book.bestRank||Infinity,row.rank)
  if(row.winner===0)book.cups.push({year,i:row.i})
  for(const report of row.reports||[]){
    const a=report.pair[0]
    book.stats=combine(book.stats,a)
    book.matches++
    if(report.score[0]>report.score[1])book.wins++
    if(a.darts)book.bestAverage=Math.max(book.bestAverage,a.points*3/a.darts)
    book.nines+=report.nines||0
  }
}
// Only archive human results leaving the two-season window, never simulated preseason data.
export function retire(s,row){
  if(!s.year||s.year<3)return
  s.records??=empty()
  include(s.records,row,s.year-2)
}
export function publicProfile(data,username,me){
  const s=data.circuit
  const book=structuredClone(s?.records||empty())
  let rank=null
  if(s){
    const count=(s.year-1)*schedule.length+s.index
    const rows=s.results.slice(Math.max(0,s.results.length-count))
    rows.forEach((row,i)=>include(book,row,1+Math.floor((count-rows.length+i)/schedule.length)))
    if(s.run)include(book,s.run,s.year)
    rank=standings(s).find(p=>p.id===0).rank
  }
  const legacy=data.history.filter(h=>h.stage===5&&!h.withdrawn).map(h=>({event:h.event,week:h.week}))
  return {...book,legacy,rank,me,year:s?.year||0,country:data.country||'PL',look:equipped(data),
    name:username||'Gracz',total:data.total}
}
