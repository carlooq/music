import React,{Suspense,lazy,useState} from 'react'
import {createPortal} from 'react-dom'

const Echo=lazy(()=>import('./Echo.jsx'))
export default function EchoLab({user}){
  const [open,setOpen]=useState(false)
  return <>
    <button className="w-full rounded-2xl p-4 text-left" style={{background:'linear-gradient(115deg,#103944,#142047)',border:'1px solid #42d4cc',color:'#b2fff4'}} onClick={()=>setOpen(true)}>
      <b>Echo - Zaginiona Melodia</b> · ADMIN BETA<br/>
      <span className="text-sm">Szepczący Las · Mapa · Kolekcja · Kronika →</span>
    </button>
    {open && createPortal(<Suspense fallback={<p>Ładowanie lasu…</p>}>
      <Echo uid={user?.uid||'admin'} leave={()=>setOpen(false)}/>
    </Suspense>,document.body)}
  </>
}
