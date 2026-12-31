import {cuts} from './story.js'

const storm=cuts.findIndex(c=>c.lines?.some(l=>l[2]==='storm'))
const rescue=cuts.findIndex(c=>c.lesson==='rescue')
const chase=cuts.findIndex(c=>c.lesson==='pursuit')
export function direction(index){
  if(index<2)return 1
  if(index<storm)return 0
  if(index<=rescue||index===chase)return 1
  return 2
}
export function delayFor(text,effect){
  if(effect==='signal')return 3000
  return Math.min(4150,Math.max(1450,650+text.length*48))
}
const cast={
  Głos:[.94,.76,1], Echo:[.96,.98,0], Nutka:[1.14,1,1], Lumi:[1.06,1.05,2], Nieznajomy:[.79,.9,3]
}
export const spoken=name=>Object.hasOwn(cast,name)
export function speak(name,text,ended){
  try{return deviceVoice(name,text,ended)}catch{return null}
}
function deviceVoice(name,text,ended){
  const synth=window.speechSynthesis
  if(!synth||!window.SpeechSynthesisUtterance||!spoken(name))return
  const [pitch,rate,index]=cast[name]
  const pl=synth.getVoices().filter(v=>/^pl(-|_|$)/i.test(v.lang))
  if(!pl.length&&synth.getVoices().length)return
  const line=new SpeechSynthesisUtterance(text)
  line.lang='pl-PL'
  line.pitch=pitch
  line.rate=rate
  if(pl.length)line.voice=pl[index%pl.length]
  line.onend=e=>{if(e.elapsedTime>.2)ended()}
  synth.speak(line)
  return ()=>{
    line.onend=null
    if(synth.speaking||synth.pending)synth.cancel()
  }
}
