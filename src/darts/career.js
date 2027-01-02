import {roster} from './roster.js'

// Solo uses only this save's actual tournament results. Equal prize sums share a rank.
export function career(data){
  const rows=roster.map(p=>({name:p.name,points:data.rivals?.[p.id]||0}))
  const me={name:'Ty',points:data.total,me:true}
  rows.push(me)
  rows.sort((a,b)=>b.points-a.points||Number(!!b.me)-Number(!!a.me))
  rows.forEach((row,i)=>{row.rank=!row.points?null:rows[i-1]?.points===row.points?rows[i-1].rank:i+1})
  const finals=data.history.filter(h=>!h.withdrawn&&h.stage>=4).length
  const titles=data.history.filter(h=>!h.withdrawn&&h.stage===5).length
  return {rows,me,finals,titles,qualified:!!me.rank&&me.rank<=16&&finals>0}
}
