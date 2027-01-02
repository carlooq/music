import {voiceEnabled} from './caller.js'
import {calls} from './calls.js'

const files=import.meta.glob('./voice/*.mp3',{eager:true,query:'?url',import:'default'})
// A leg remounts the board. Reuse decoded mono samples across legs on phones.
const banks=new Map(),last=new Map()
function load(ctx,name){
  if(!banks.has(name)){
    const job=fetch(files['./voice/'+name+'.mp3'])
      .then(r=>r.arrayBuffer()).then(buf=>ctx.decodeAudioData(buf))
      .catch(()=>{banks.delete(name);return null})
    banks.set(name,job)
  }
  return banks.get(name)
}
export function warm(ctx){
  if(voiceEnabled())for(const file of Object.keys(files))load(ctx,file.split('/').pop().slice(0,-4))
}
export function referee(){
  let current,sequence=0
  function stop(){
    sequence++
    current?.stop()
    current=null
  }
  async function announce(ctx,id){
    const options=calls[id]
    if(!options||!ctx||!voiceEnabled())return
    stop()
    const token=sequence,now=ctx.currentTime
    const index=((last.get(id)??-1)+1)%options.length
    const [file,offset,duration]=options[index]
    const buffer=await load(ctx,file)
    if(!buffer||sequence!==token||ctx.state!=='running'||ctx.currentTime-now>1)return
    last.set(id,index)
    const source=ctx.createBufferSource(),gain=ctx.createGain()
    current=source
    source.buffer=buffer
    gain.gain.value=.88
    source.connect(gain);gain.connect(ctx.destination)
    source.onended=()=>{if(current===source)current=null}
    source.start(ctx.currentTime+.12,offset,duration)
  }
  // The online board unmounts automatically as soon as the server accepts a visit.
  function drain(close){
    if(!current)return close()
    current.onended=close
    setTimeout(close,4000)
  }
  return {announce,stop,drain}
}
