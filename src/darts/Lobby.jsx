import React,{useEffect,useRef} from 'react'
import {Settings,ChevronRight,Trophy,Palette,Play,UserRound,X} from 'lucide-react'
import logo from '../assets/logo-v2.png'
import {dart} from './dart.js'
import {colors,patterns,metals} from './style.js'
import {modes} from './game.js'

export function paintTitle(canvas,face,look){
  const c=canvas.getContext('2d')
  c.clearRect(0,0,1000,760)
  c.save()
  c.translate(465,389)
  c.rotate(-.16)
  c.scale(.91,1)
  c.shadowBlur=45
  c.shadowColor='#912fff'
  c.drawImage(face,-349,-349,698,698)
  c.restore()
  c.save()
  c.shadowBlur=14
  c.shadowOffsetY=24
  c.shadowColor='#000b'
  // Apply the shadow to the complete dart, not its individual fins.
  const layer=document.createElement('canvas')
  layer.width=1000;layer.height=760
  dart(layer.getContext('2d'),465,389,3.54,-.605,.92,.6,false,look)
  c.drawImage(layer,0,0)
  c.restore()
  c.save()
  c.translate(484,558)
  c.transform(1,-.065,-.20,1,0,0)
  // Draw the same slanted arcade lettering on every mobile font stack.
  c.beginPath()
  const outline=points=>{
    points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
    c.closePath()
  }
  c.translate(-418,-93)
  outline([[0,0],[119,0],[158,38],[158,147],[119,186],[0,186]])
  outline([[52,46],[52,140],[94,140],[106,128],[106,58],[94,46]])
  outline([[160,186],[212,0],[286,0],[338,186],[281,186],[274,154],[224,154],[216,186]])
  outline([[235,112],[263,112],[249,49]])
  outline([[350,0],[478,0],[509,31],[509,100],[478,123],[514,186],[453,186],[424,129],[403,129],[403,186],[350,186]])
  outline([[403,44],[403,85],[448,85],[456,77],[456,52],[448,44]])
  outline([[521,0],[670,0],[670,49],[622,49],[622,186],[569,186],[569,49],[521,49]])
  outline([[714,0],[836,0],[836,46],[741,46],[735,52],[735,65],[744,72],[805,72],[836,101],[836,154],[804,186],[681,186],[681,140],[775,140],[783,132],[783,120],[775,114],[714,114],[682,84],[682,32]])
  c.translate(418,93)
  c.lineJoin='round'
  const fill=c.createLinearGradient(0,-100,0,98)
  for(const [v,col] of [[0,'#68eaff'],[.23,'#fff'],[.48,'#ecffff'],[.5,'#9b95ff'],[.87,'#f8efff'],[1,'#ffbafa']])fill.addColorStop(v,col)
  c.lineWidth=28;c.strokeStyle='#120530';c.stroke()
  c.lineWidth=17;c.strokeStyle='#3ce6ff';c.stroke()
  c.lineWidth=12;c.strokeStyle='#190e46';c.stroke()
  c.fillStyle=fill;c.fill('evenodd')
  c.restore()
}

export default function Lobby({covered,face,look,close,workshop,tour,online,shop,ranking,profiles,players,play,settings,options,resume,audio}){
  const title=useRef(),preview=useRef()
  useEffect(()=>{
    paintTitle(title.current,face.current,look)
    const c=preview.current.getContext('2d')
    c.clearRect(0,0,330,120)
    dart(c,10,88,1.96,-.18,.99,.54,false,look)
  },[look,face])
  return <section className="dtLobby" inert={covered?'':undefined} aria-label="Menu główne Darts">
    <div className="dtTools">{audio}<button className="dtSettings" aria-label="Opcje · Poziom trudności" onClick={settings}><Settings/></button><button onClick={close} aria-label="Zamknij Darts"><X/></button></div>
    <div className="dtHero">
      <img src={logo} alt="Hitsteriada"/>
      <canvas ref={title} width="1000" height="760" role="img" aria-label="Darts"/>
    </div>
    <div className="dtChoices">
      <button className="dtStart" onClick={tour}><Trophy/>Kariera <ChevronRight/></button>
      <div className="dtFuture">
        <button className="dtPlayers" onClick={players}><UserRound/><b>Sparing</b><small>Wybierz rywala</small></button>
        <button className="dtPlayers" onClick={play}><Play/><b>{resume?'Wznów':'Trening'}</b><small>{resume?modes[resume]:'Rzuty do celu'}</small></button>
      </div>
      <div className="dtLinks"><button onClick={profiles}>Mój profil</button><button onClick={ranking}>Ranking</button><button onClick={shop}>Sklep H£</button></div>
      <button className="dtCustomize" onClick={workshop}>
        <canvas width="330" height="120" ref={preview}/>
        <span><b><Palette size={17}/>Moje lotki</b><span>{[colors[look.color][0],patterns[look.pattern],metals[look.metal][0]].join(' · ')}</span></span>
        <ChevronRight/>
      </button>
      <div className="dtExtra"><button className="dtRules" onClick={options}>Zasady <ChevronRight size={16}/></button><button className="dtOnline" onClick={online}>Online · 1 na 1 <ChevronRight size={16}/></button></div>
    </div>
  </section>
}
