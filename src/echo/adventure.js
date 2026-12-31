export const recordKey=i=>i===0?'prologue':i
export const trails=['#94faff','#ffac65','#ffdb62','#d897ff']
// Keep existing local record keys so builds of the test tracks retain their scores.
export const tales=[
  {relic:'Piórko',thread:'Błękit strumienia',secret:'Bez potknięcia'},
  {relic:'Dzwonek wędrowca',thread:'Miedziany deszcz',secret:'Pod cierniami'},
  {relic:'Liść podniebnego klonu',thread:'Złoty wiatr',secret:'Na wysokości chmur'},
  {relic:'Serce góry',thread:'Fiolet rezonansu',secret:'Celne oko'}
]

export function rewards(score){
  return [true,score.notes>=Math.ceil(score.total*.7),score.tries===1]
}
export function victory(data,run){
  const score={points:run.collected*10,notes:run.collected,total:run.notes.length,ticks:data.ticks+run.ticks,tries:data.tries}
  const top=[...data.top,score].sort((a,b)=>b.points-a.points||a.tries-b.tries||a.ticks-b.ticks).slice(0,10)
  const unlocked=rewards(score).map((earned,i)=>earned||!!data.unlocked?.[i])
  return {top,last:score,unlocked,ticks:0,tries:0}
}
