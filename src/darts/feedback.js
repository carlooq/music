import {referee,warm} from './voice.js'
import ovation from './ovation.mp3'
import impact from './impact.mp3'
import release from './throw.mp3'
import accent from './double.mp3'
import crowd from './crowd.mp3'

const patterns={
  double:[18,36,32],triple:[14,25,14,25,20],t20:[24,34,22,32,55],
  bull:[45,45,65],checkout:[35,40,35,40,85],maximum:[50,35,50,35,100],
  single:12,bust:65,miss:0
}

export function createFeedback(){
  const caller=referee()
  let opening=false,ctx,muted=false,closed=false
  const samples={},playing=new Set()
  const files=Object.entries({impact,release,accent,crowd,ovation}).map(([name,url])=>
    [name,fetch(url).then(r=>r.arrayBuffer()).catch(()=>null)])
  function enable(){
    if(muted||closed)return
    try{
      if(!ctx){
        ctx=new (window.AudioContext||window.webkitAudioContext)()
        warm(ctx)
        for(const [name,file] of files)file.then(async bytes=>{
          if(bytes&&!closed)samples[name]=await ctx.decodeAudioData(bytes)
          if(name==='crowd'&&opening){opening=false;play('crowd',.5,.87)}
        }).catch(()=>{})
      }
      if(ctx.state!=='running')ctx.resume().catch(()=>{})
    }catch{}
  }
  function play(name,volume,rate,delay=0){
    if(!samples[name]||muted||closed)return
    const node=ctx.createBufferSource(),gain=ctx.createGain()
    node.buffer=samples[name];node.playbackRate.value=rate
    gain.gain.value=volume
    node.connect(gain);gain.connect(ctx.destination)
    playing.add(node)
    node.onended=()=>playing.delete(node)
    node.start(ctx.currentTime+delay)
  }
  function stop(){
    caller.stop()
    opening=false
    for(const node of playing)node.stop()
    playing.clear()
    try{if(navigator.vibrate)navigator.vibrate(0)}catch{}
  }
  return {
    enable,stop,
    announce(id){if(!closed&&!muted)caller.announce(ctx,id).catch(()=>{})},
    enter(){enable();opening=!samples.crowd&&!muted;play('crowd',.5,.87)},
    trophy(){play('ovation',.8,1)},
    mute(value){muted=value;if(value)stop();else enable()},
    close(finishCall=false){
      closed=true
      const dispose=()=>{if(ctx){stop();ctx.close().catch(()=>{});ctx=null}}
      if(finishCall)caller.drain(dispose)
      else dispose()
    },
    launch(speed){play('release',.82,speed/10.8)},
    land(kind,speed){
      if(muted||closed)return
      try{if(patterns[kind])navigator.vibrate?.(patterns[kind])}catch{}
      play('impact',kind==='miss' ? .5:.95,kind==='bust' ? .76:speed/9.4)
      if(kind==='double'||kind==='triple')play('accent',.65,kind==='double'?1.25:1.55,.025)
      if(['maximum','checkout','bull','t20'].includes(kind)){
        const finish=kind==='maximum'||kind==='checkout'
        play('accent',.87,kind==='bull'?1.36:1,.015)
        play('crowd',finish ? .95:.58,finish?1:1.16,.08)
      }
    }
  }
}
