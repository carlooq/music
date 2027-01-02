import {MyCountry} from './MyCountry.jsx'
import {named,flag} from './countries.js'
import React from 'react'
import {combine} from './stats.js'
import {players} from './season.js'

function values(s){
  const fixed=(n,k)=>n.toFixed(k).replace('.',',')
  return [s.darts?fixed(s.points*3/s.darts,2):'–',s.attempts?fixed(s.outs*100/s.attempts,1)+'%':'–',
    s.outs+' / '+s.attempts,s.hundreds,s.big,s.max,s.high||'–',s.darts]
}
export function Stats({pair,names}){
  const [a,b]=pair.map(values)
  return <div className="dtStats">
    <div><strong>{names[0]}</strong><small>VS</small><strong>{names[1]}</strong></div>
    {['Średnia / 3','Double %','Trafione / próby','100–139','140–179','180','Najwyższy finisz','Lotki'].map((label,i)=>
      <div key={label}><b>{a[i]}</b><span>{label}</span><b>{b[i]}</b></div>)}
    <small>Próba to rzut celowany w kończącego dubla lub skuteczne zamknięcie, także bullem.</small>
  </div>
}
export function Reports({reports}){
  const me=flag(React.useContext(MyCountry))+' Ty'
  if(!reports?.length)return null
  return <details className="dtReports">
    <summary>Statystyki turnieju · {reports.length}</summary>
    <Stats names={[me,'Rywale']} pair={[0,1].map(i=>combine(...reports.map(r=>r.pair[i])))}/>
    {reports.slice().reverse().map(({title,id,score,pair},i)=><details key={i}>
      <summary>{title} · {named(players[id])} · {score.join('–')}</summary>
      <Stats names={[me,named(players[id])]} pair={pair}/>
    </details>)}
  </details>
}
