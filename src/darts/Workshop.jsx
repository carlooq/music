import React,{useEffect,useState} from 'react'
import {X,Check,Lock} from 'lucide-react'
import {tourRequest} from './Tour.jsx'
import {dart} from './dart.js'
import {categories,colors,metals,parts,equipped,standard} from './style.js'
import {countries,flag} from './countries.js'
import {cash} from './season.js'

function preview(c,look){
  if(!c)return
  const ctx=c.getContext('2d')
  ctx.clearRect(0,0,c.width,c.height)
  dart(ctx,40,148,5,-.075,.99,.54,false,look)
}
export default function Workshop({store,onCancel,onApply}){
  const [data,set]=useState(null),[look,dress]=useState(standard),[country,represent]=useState('PL')
  const [market,switchTo]=useState(store),[field,choose]=useState('color'),[item,pick]=useState(null)
  const [busy,wait]=useState(true),[error,fail]=useState(''),[message,say]=useState('')
  async function send(action,body){
    wait(true);fail('');say('')
    try{
      const payload=await tourRequest(action,{version:data?.version,...body})
      set(payload.data)
      if(action==='load'){
        dress(equipped(payload.data));represent(payload.data.country||'PL');pick(null)
      }else if(action==='buy'){
        dress({...look,[field]:item.index})
        say('Kupiono · '+item.name+'. Zapisz zestaw, aby założyć część.')
        pick(null)
      }else onApply(equipped(payload.data),payload.data.country)
    }catch{fail('Nie udało się potwierdzić stanu konta. Odśwież ekwipunek.')}
    finally{wait(false)}
  }
  useEffect(()=>{send('load')},[])
  const owns=p=>!p.price||data.owned.includes(p.id)
  const shown=item?{...look,[field]:item.index}:look
  function reset(){pick(null);say('')}
  return <div className="dtCurtain dtCircuit">
    <section className="dtTour dtGear" role="dialog" aria-label="Wyposażenie">
      <header><strong>Moje <em>lotki</em></strong><b>{data&&cash(data.wallet)}</b><button disabled={busy} onClick={onCancel} aria-label="Wróć"><X/></button></header>
      {error?<><p>{error}</p><button disabled={busy} onClick={()=>send('load')}>Odśwież</button></>:!data?<p>Ładowanie…</p>:<>
        <nav>{['Ekwipunek','Sklep'].map((t,i)=><button key={t} disabled={busy} aria-pressed={market===!!i} onClick={()=>{reset();switchTo(!!i)}}>{t}</button>)}</nav>
        <canvas aria-label="Podgląd lotki" width="880" height="210" ref={c=>preview(c,shown)} style={{'--tint':colors[shown.color][2]}}/>
        <nav className="dtPartTabs">{Object.entries(categories).map(([k,[label]])=><button key={k} disabled={busy} aria-pressed={field===k} onClick={()=>{reset();choose(k)}}>{label}</button>)}</nav>
        <article key={field+market}>
          <div className="dtParts">{parts.filter(p=>p.field===field&&(market?p.price:owns(p))).map(p=>{
            const swatch=field==='metal'?metals[p.index]:['color','shaft'].includes(field)?colors[p.index]:null
            return <button key={p.id} disabled={busy} aria-pressed={shown[field]===p.index} onClick={()=>{
              reset()
              if(owns(p))dress({...look,[field]:p.index})
              else pick(p)
            }}>
              {swatch?<i style={{background:'linear-gradient(130deg,'+swatch.slice(1).join(',')+')'}}/>:
                <canvas width="880" height="210" ref={c=>preview(c,{...look,[field]:p.index})}/>}
              {p.name}
              <small>{owns(p)?<><Check size={12}/>{!p.price?'Start':look[field]===p.index?'Wybrano':'Posiadasz'}</>:<><Lock size={11}/>{cash(p.price)}</>}</small>
            </button>
          })}</div>
          {!market&&<><p>Tu są tylko Twoje części. Pozostałe znajdziesz w sklepie.</p>
            <label>Reprezentacja <select value={country} disabled={busy} onChange={e=>represent(e.target.value)}>
              {Object.entries(countries).map(([id,name])=><option key={id} value={id}>{flag(id)} {name}</option>)}
            </select></label></>}
        </article>
        <div role="status">{message||(item?(item.price>data.wallet?'Brakuje '+cash(item.price-data.wallet):'Po zakupie zostanie '+cash(data.wallet-item.price)):market?'Wybierz część, aby ją przymierzyć.':'')}</div>
        {item?<button className="dtEnter" disabled={busy||data.wallet<item.price} onClick={()=>send('buy',{item:item.id})}>Kup {item.name} · {cash(item.price)}</button>:
          <button className="dtEnter" disabled={busy} onClick={()=>send('equip',{look,country})}>Zapisz zestaw</button>}
      </>}
    </section>
  </div>
}
