export const colors=[
  ['Laguna','#31efff','#087aff','#14258b'],
  ['Malina','#ff729a','#ff1757','#810249'],
  ['Limonka','#d9ff57','#42dc67','#005e53'],
  ['Mango','#ffeb75','#ff901f','#ad2711'],
  ['Ametyst','#f594ff','#ab48ff','#4c18bb'],
  ['Polarny','#ffffff','#b0d7fa','#475e92']
]
export const metals=[
  ['Tytan','#8597ae','#ffffff','#374965'],
  ['Złoto','#efac39','#fff9c9','#85440b'],
  ['Grafit','#243551','#8895af','#090f1c']
]
export const patterns=['Piorun','Pasy','Diament','Puls','Korona','Supernova']
export const shop=[{pattern:3,price:250},{pattern:4,price:600},{pattern:5,price:1200}]
export const standard={color:0,metal:0,pattern:0}
const key='hitsteriada.darts.look.v1'
export function restoreStyle(){
  try{
    const s=JSON.parse(localStorage.getItem(key))
    const valid=(i,choices)=>Number.isInteger(i)&&i>=0&&i<choices.length
    if(valid(s?.color,colors)&&valid(s.metal,metals)&&valid(s.pattern,patterns))return s
  }catch{}
  return standard
}
export function saveStyle(s){
  try{localStorage.setItem(key,JSON.stringify(s));return true}catch{return false}
}
