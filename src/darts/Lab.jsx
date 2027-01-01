import React,{lazy,Suspense,useState} from 'react'
import {createPortal} from 'react-dom'

const Darts=lazy(()=>import('./Darts.jsx'))
export default function DartsLab(){
  const [open,setOpen]=useState(false)
  return <>
    <button className="w-full rounded-2xl p-4 text-left" style={{background:'linear-gradient(115deg,#10254b,#071225)',border:'1px solid #50bbff',color:'#f4fbff'}} onClick={()=>setOpen(true)}>
      <b>Hitsteriada Darts</b> · ADMIN BETA<br/>
      <span className="text-sm">Trening · 15 lotek · 301 · 501 →</span>
    </button>
    {open&&createPortal(<Suspense fallback={<button onClick={()=>setOpen(false)}>Ładowanie tarczy…</button>}>
      <Darts close={()=>setOpen(false)}/>
    </Suspense>,document.body)}
  </>
}
