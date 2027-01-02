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

]
export const metals=[
  ['Tytan','#8597ae','#ffffff','#374965'],
  ['Złoto','#efac39','#fff9c9','#85440b'],
  ['Grafit','#243551','#8895af','#090f1c'],
  ['Miedź','#c5592c','#ffe5bb','#502217'],
  ['Chrom','#9ebbe2','#ffffff','#203960'],
  ['Irys','#7548bd','#bffffc','#481947']
]
export const grips=['Pierścienie','Sekcje','Spirala']
export const shapes=['Klasyczne','Smukłe','Kite']
export const patterns=['Piorun','Pasy','Diament','Puls','Korona','Supernova','Szachy','Fala','Orion','Rotor','Żar']
export const shop=[{pattern:3,price:250},{pattern:4,price:600},{pattern:5,price:1200},{pattern:8,price:5000},{pattern:9,price:12500},{pattern:10,price:25000}]
export const standard={color:0,metal:0,pattern:0}
const key='hitsteriada.darts.look.v1'
export function restoreStyle(){
  try{
    const s=JSON.parse(localStorage.getItem(key))
    const valid=(i,choices)=>Number.isInteger(i)&&i>=0&&i<choices.length
    if(valid(s?.color,colors)&&valid(s.metal,metals)&&valid(s.pattern,patterns))return {
      color:s.color,metal:s.metal,pattern:s.pattern,
      ...(valid(s.shape,shapes)?{shape:s.shape}:{}),
      ...(valid(s.grip,grips)?{grip:s.grip}:{}),
      ...(valid(s.shaft,colors)?{shaft:s.shaft}:{})
    }
  }catch{}
  return standard
}
export function saveStyle(s){
  try{localStorage.setItem(key,JSON.stringify(s));return true}catch{return false}
}
