export const colors=[
  ['Laguna','#31efff','#087aff','#14258b'],
  ['Malina','#ff729a','#ff1757','#810249'],
  ['Limonka','#d9ff57','#42dc67','#005e53'],
  ['Mango','#ffeb75','#ff901f','#ad2711'],
  ['Ametyst','#f594ff','#ab48ff','#4c18bb'],
  ['Polarny','#ffffff','#b0d7fa','#475e92'],
  ['Limoncello','#fffbae','#ffd320','#874607'],
  ['Ogień','#ffb67e','#ff3823','#700e25'],
  ['Mięta','#b6fffa','#03deb4','#0a4744'],
  ['Kobalt','#91bcff','#4141ff','#170844'],
  ['Róża','#ffe2d6','#f8829f','#852c67'],
  ['Grafit','#b6c5e1','#52607b','#101325'],
  ['Biały','#ffffff','#e3e8ef','#778397']
]
export const metals=[
  ['Tytan','#8597ae','#ffffff','#374965'],
  ['Złoto','#efac39','#fff9c9','#85440b'],
  ['Grafit','#243551','#8895af','#090f1c'],
  ['Miedź','#c5592c','#ffe5bb','#502217'],
  ['Chrom','#9ebbe2','#ffffff','#203960'],
  ['Irys','#7548bd','#bffffc','#481947'],
  ['Stal','#87929d','#dce2e7','#454f5e']
]
export const grips=['Pierścienie','Sekcje','Spirala']
export const shapes=['Klasyczne','Smukłe','Kite']
export const patterns=['Piorun','Pasy','Diament','Puls','Korona','Supernova','Szachy','Fala','Orion','Rotor','Żar','Gładkie']
export const standard={color:12,shaft:12,metal:6,pattern:11,grip:0,shape:0}
export const categories={
  color:['Piórka',colors.map(c=>c[0]),[250,250,250,250,500,500,500,500,750,750,750,750,0]],
  shaft:['Trzonek',colors.map(c=>c[0]),[150,150,150,150,300,300,300,300,450,450,450,450,0]],
  metal:['Korpus',metals.map(c=>c[0]),[1000,5000,1500,2000,3000,7500,0]],
  pattern:['Wzór',patterns,[250,250,500,250,600,1200,1000,1500,5000,12500,25000,0]],
  shape:['Profil',shapes,[0,1000,2000]],
  grip:['Chwyt',grips,[0,1250,2500]]
}
// Keep numeric IDs for previously purchased patterns.
export const parts=Object.entries(categories).flatMap(([field,[,names,prices]])=>
  names.map((name,index)=>({field,index,name,price:prices[index],id:field==='pattern'?index:field+'-'+index})))
export const shop=parts.filter(p=>p.price>0)
export function inventory(data){
  return parts.filter(p=>!p.price||data.owned.includes(p.id))
}
export function equipped(data){
  const look={...standard}
  for(const p of inventory(data))if(data.look?.[p.field]===p.index)look[p.field]=p.index
  return look
}
