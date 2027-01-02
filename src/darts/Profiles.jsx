import React,{useEffect,useState} from 'react'
import {Award,Crown,Target,Trophy,Zap,Lock,X,ChevronRight,Medal} from 'lucide-react'
import {tourRequest} from './Tour.jsx'
import {cash,schedule} from './season.js'
import {flag} from './countries.js'
import {dart} from './dart.js'

const fmt=n=>n.toFixed(2).replace('.',',')
const legacy={local:'Pub Cup',open:'Polish Open',masters:'Neon Masters',world:'World Finals'}
function Card({p}){
  const [tab,select]=useState(0)
  const a=p.stats
  const titles=p.cups.length+p.legacy.length
  const achievements=[
    [Medal,'Debiut','Ukończ pierwszy mecz',p.matches,1],
    [Trophy,'Pierwszy triumf','Wygraj mecz',p.wins,1],
    [Zap,'Maksimum','Rzuć 180',a.max,1],
    [Target,'Wysoki finisz','Zamknij lega ze 100 punktów lub więcej',a.high,100],
    [Award,'W rytmie','Osiągnij średnią 80 w meczu',p.bestAverage,80],
    [Medal,'Dziesiątka','Wygraj 10 meczów',p.wins,10],
    [Trophy,'Pierwszy puchar','Wygraj turniej',titles,1],
    [Crown,'Światowa elita','Wejdź do TOP 16 świata',Number(!!p.bestRank&&p.bestRank<=16),1],
    [Target,'Perfekcyjny leg','Zamknij 501 w 9 lotkach',p.nines,1],
    [Crown,'Na szczycie','Wygraj World Darts Championship',p.cups.filter(c=>schedule[c.i].type==='wc').length,1]
  ]
  const unlocked=achievements.filter(([,,,value,goal])=>value>=goal).length
  const stats=[
    ['Średnia na 3 lotki',a.darts?fmt(3*a.points/a.darts):'–'],['Najlepsza średnia',p.bestAverage?fmt(p.bestAverage):'–'],
    ['Mecze wygrane',p.wins+' / '+p.matches],['Wygrane legi',a.outs],
    ['Double',a.attempts?fmt(100*a.outs/a.attempts)+'%':'–'],['Najwyższy finisz',a.high||'–'],
    ['100–139',a.hundreds],['140–179',a.big],['180',a.max],['Legi w 9 lotkach',p.nines],
    ['Najwyższe miejsce',p.bestRank?'#'+p.bestRank:'–'],['Lotki',a.darts]
  ]
  return <>
    <div className="dpHero">
      <small>Hitsteriada Darts · {p.year?'Sezon '+p.year:'Debiut'}</small>
      <h2>{flag(p.country)} {p.name}</h2>
      <canvas width="820" height="185" aria-label="Zestaw gracza" ref={el=>{
        if(!el)return
        const c=el.getContext('2d')
        c.clearRect(0,0,820,185)
        dart(c,25,125,4.9,-.08,.99,.54,false,p.look)
      }}/>
      <div className="dtRecord"><span>Świat<b>{p.rank?'#'+p.rank:'–'}</b></span><span>Wygrane<b>{cash(p.total)}</b></span><span>Puchary<b>{titles}</b></span></div>
    </div>
    <nav>{['Statystyki','Odznaki '+unlocked+'/'+achievements.length,'Gablota'].map((name,i)=><button key={i} aria-pressed={tab===i} onClick={()=>select(i)}>{name}</button>)}</nav>
    {tab===0&&<>
      <div className="dpStats">{stats.map(([label,value])=><div key={label}><small>{label}</small><b>{value}</b></div>)}</div>
      <p>Statystyki pochodzą z zapisanych meczów kariery solo. Legi w 9 lotkach liczymy od wprowadzenia profili.</p>
    </>}
    {tab===1&&<div className="dpAwards">{achievements.map(([Icon,name,description,value,goal])=>
      <div key={name} className={value>=goal?'earned':''}>
        {value>=goal?<Icon/>:<Lock size={19}/>}<div><b>{name}</b><small>{description}</small>
        <progress value={Math.min(value,goal)} max={goal}/></div>
      </div>)}</div>}
    {tab===2&&(titles?<div className="dpCups">
      {[...p.cups].reverse().map(({year,i})=><div key={year+'-'+i} data-event={schedule[i].art}><small>Sezon {year}</small><b>{schedule[i].name}</b><span>{cash(schedule[i].prizes.at(-1))}</span></div>)}
      {p.legacy.map(({event,week},i)=><div key={i} data-event={event}><small>{week}</small><b>{legacy[event]}</b></div>)}
    </div>:<div className="dpEmpty"><Trophy size={48}/><h2>Miejsce na pierwszy puchar</h2><p>Po wygranym turnieju pojawi się tu trofeum.</p></div>)}
  </>
}

export default function Profiles({back,directory=false}){
  const [rows,set]=useState(null),[selected,choose]=useState(null),[failed,fail]=useState(false)
  const [attempt,retry]=useState(0)
  useEffect(()=>{
    let active=true
    tourRequest('profiles').then(({rows})=>{
      if(!active)return
      set(rows.sort((a,b)=>b.total-a.total))
      if(!directory)choose(rows.find(p=>p.me))
    }).catch(()=>{if(active)fail(true)})
    return ()=>{active=false}
  },[attempt,directory])
  return <div className="dtCurtain dtCircuit">
    <section className="dtTour dpPanel" role="dialog" aria-label="Profile graczy">
      <header><strong>Darts <em>Profile</em></strong><button aria-label="Zamknij" onClick={back}><X/></button></header>
      {rows&&<nav><button aria-pressed={!!selected?.me} onClick={()=>choose(rows.find(p=>p.me))}>Mój profil</button><button aria-pressed={!selected} onClick={()=>choose(null)}>Gracze Hitsteriady</button></nav>}
      <article key={selected?rows.indexOf(selected):-1}>
        {failed?<button onClick={()=>{fail(false);retry(attempt+1)}}>Nie udało się wczytać profili. Ponów</button>:!rows?<p>Ładowanie profili…</p>:selected?<Card p={selected}/>:
          rows.map((p,i)=><button className="dpRow" key={i} onClick={()=>choose(p)}>
            <span>{flag(p.country)} {p.name}{p.me?' · Ty':''}</span><b>{cash(p.total)}</b><ChevronRight size={16}/>
          </button>)}
      </article>
    </section>
  </div>
}
