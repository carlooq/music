import React,{useEffect,useRef,useState} from 'react'
import {Check,X} from 'lucide-react'
import {tourRequest} from './Tour.jsx'
import {dart} from './dart.js'
import {colors,metals,patterns,shop,grips,shapes} from './style.js'

export default function Workshop({initial,onCancel,onApply}){
  const [look,setLook]=useState(initial)
  const [owned,unlock]=useState([])
  useEffect(()=>{
    tourRequest('load').then(({data})=>unlock(data.owned)).catch(()=>{})
  },[])
  const preview=useRef()
  const [,light,mid]=colors[look.color]
  useEffect(()=>{
    const canvas=preview.current
    const c=canvas.getContext('2d')
    c.clearRect(0,0,canvas.width,canvas.height)
    dart(c,48,162,5,-.085,.99,.54,false,look)
  },[look])
  function option(field,i){
    return {'aria-pressed':(look[field]??(field==='shaft'?look.color:0))===i,onClick:()=>setLook({...look,[field]:i})}
  }
  return <div className="dtCurtain">
    <section className="dtStudio" role="dialog" aria-modal="true" aria-label="Moje lotki" style={{'--light':light,'--tint':mid}}>
      <button className="dtExit" onClick={onCancel} aria-label="Anuluj"><X/></button>
      <small>Hitsteriada Darts</small>
      <h2>Moje lotki</h2>
      <canvas ref={preview} width="880" height="250" aria-label="Podgląd lotki"/>
      <fieldset><legend>Kolor · {colors[look.color][0]}</legend>
        {colors.map(([name,hi,base,lo],i)=><button key={name} {...option('color',i)} aria-label={name}>
          <span style={{background:'linear-gradient(145deg,'+hi+','+base+' 55%,'+lo+')'}}>{look.color===i&&<Check size={18}/>}</span>
        </button>)}
      </fieldset>
      <fieldset><legend>Wzór piórek</legend>
        {patterns.map((name,i)=>(!shop.some(p=>p.pattern===i)||owned.includes(i)||initial.pattern===i)&&<button key={name} {...option('pattern',i)}>{name}</button>)}
      </fieldset>
      <fieldset><legend>Korpus</legend>
        {metals.map(([name,base,hi,lo],i)=><button key={name} {...option('metal',i)}>
          <i style={{background:'linear-gradient(125deg,'+base+','+hi+','+lo+')'}}/>{name}
        </button>)}
      </fieldset>
      <fieldset className="dtShaft"><legend>Trzonek · {colors[look.shaft??look.color][0]}</legend>
        {colors.map(([name,hi,base,lo],i)=><button key={name} {...option('shaft',i)} aria-label={name}>
          <span style={{background:'linear-gradient(145deg,'+hi+','+base+' 55%,'+lo+')'}}>{(look.shaft??look.color)===i&&<Check size={18}/>}</span>
        </button>)}
      </fieldset>
      <fieldset><legend>Profil piórek</legend>{shapes.map((name,i)=><button key={name} {...option('shape',i)}>{name}</button>)}</fieldset>
      <fieldset><legend>Chwyt</legend>{grips.map((name,i)=><button key={name} {...option('grip',i)}>{name}</button>)}</fieldset>
      <button className="dtApply" onClick={()=>onApply(look)}><Check size={18}/>Zastosuj</button>
    </section>
  </div>
}
