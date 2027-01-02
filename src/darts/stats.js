// Merge raw counters, never averages. The last field is a personal best.
export function combine(...items){
  const total={points:0,darts:0,attempts:0,outs:0,hundreds:0,big:0,max:0,high:0}
  for(const item of items)if(item){
    for(const key of Object.keys(total)){
      const n=item[key]||0
      total[key]=key==='high'?Math.max(total[key],n):total[key]+n
    }
  }
  return total
}
export function line(g){
  return combine({...g.stats,points:g.total,darts:g.count})
}
export function tally(g,dart,over,bust,visit,done){
  const stats={...g.stats}
  const inc=k=>stats[k]=(stats[k]||0)+1
  if(over||(!g.doubleIn&&dart.target?.double&&dart.target.points===g.remaining))inc('attempts')
  if(over){
    inc('outs')
    stats.high=Math.max(stats.high||0,visit)
  }
  if(done&&!bust&&visit>=100)inc(visit===180?'max':visit>=140?'big':'hundreds')
  return stats
}
