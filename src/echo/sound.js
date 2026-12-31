import woods from './woods.mp3'

// Keep the audio graph scoped to this lab. Start it inside the play gesture.
export function soundscape(){
  let ctx, bus, noise, stream, analyser, bins, background
  let envelope=0
  function start(){
    const Context=window.AudioContext||window.webkitAudioContext
    if(!Context)return
    if(!ctx){
      ctx=new Context()
      bus=ctx.createGain()
      bus.connect(ctx.destination)
      noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
      const pcm=noise.getChannelData(0)
      for(let i=0;i<pcm.length;i++)pcm[i]=Math.random()*2-1
      stream=new Audio(woods)
      stream.loop=true
      background=ctx.createGain()
      background.gain.value=.5
      analyser=ctx.createAnalyser()
      analyser.fftSize=512
      analyser.smoothingTimeConstant=.48
      bins=new Uint8Array(analyser.frequencyBinCount)
      ctx.createMediaElementSource(stream).connect(analyser).connect(background).connect(bus)
    }
    ctx.resume().catch(()=>{})
    stream.play().catch(()=>{})
  }
  function fx(event,surface){
    if(!ctx)return
    function pulse(from,to,duration,volume,delay=0,rough=false){
      const t=ctx.currentTime+delay, gain=ctx.createGain()
      const voice=rough?ctx.createBufferSource():ctx.createOscillator()
      let tone=voice
      if(rough){
        voice.buffer=noise
        tone=ctx.createBiquadFilter()
        tone.type='bandpass'
        voice.connect(tone)
      }
      tone.frequency.setValueAtTime(from,t)
      tone.frequency.exponentialRampToValueAtTime(to,t+duration)
      gain.gain.setValueAtTime(0,t)
      gain.gain.linearRampToValueAtTime(volume,t+.009)
      gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
      tone.connect(gain).connect(bus)
      voice.start(t);voice.stop(t+duration)
    }
    switch(event){
      case 'signal': for(const delay of [0,.28,.56])pulse(970,250,.15,.45,delay,true);break
      case 'knock': pulse(970,250,.19,.54,0,true);pulse(1380,1360,.45,.05);break
      case 'storm': pulse(1300,85,.99,.6,0,true);pulse(110,32,1.8,.16);break
      case 'jump': pulse(330,910,.27,.12); break
      case 'double': pulse(550,1540,.28,.13); break
      case 'slide': pulse(2500,320,.52,.36,0,true); break
      case "foot":
        if(surface===2)pulse(285,91,.09,.062)
        else if(surface===3)pulse(1650,1020,.108,.031)
        else pulse(surface===1?1380:790,180,.073,.043,0,true)
        break
      case 'land': pulse(165,60,.13,.12);pulse(1100,300,.16,.17,0,true); break
      case 'note': pulse(1120,1120,.36,.13);pulse(2240,2240,.26,.04); break
      case 'fire': pulse(1050,130,.22,.16);break
      case 'hit': pulse(640,90,.16,.18);pulse(2800,320,.19,.16,0,true);break
      case 'break': pulse(4800,550,.4,.32,0,true);pulse(1850,820,.38,.1);break
      case 'miss': pulse(335,69,.47,.23);break
      case 'win': pulse(520,1040,.68,.18);pulse(780,1560,.74,.1,.1);break
    }
  }
  // Measure only the existing background track, never the effects bus.
  function energy(){
    if(!analyser || stream.paused)return 0
    analyser.getByteFrequencyData(bins)
    let sum=0
    for(let i=1;i<10;i++)sum+=bins[i]
    const current=sum/(9*255)
    envelope+=(current-envelope)*.11
    return Math.min(1,current*.62+Math.max(0,current-envelope)*3.2)
  }
  function restore(fraction){
    if(!background)return
    background.gain.setTargetAtTime(.5*Math.max(0,Math.min(1,fraction)),ctx.currentTime,.22)
  }
  return {start,fx,energy,restore,pause:()=>{stream?.pause();ctx?.suspend().catch(()=>{})},
    close:()=>{stream?.pause();ctx?.close().catch(()=>{})}}
}
