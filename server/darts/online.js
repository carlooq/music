import {countries} from '../../src/darts/countries.js'
import {randomInt} from 'node:crypto'
import {fresh,collect,turnSum} from '../../src/darts/game.js'
import {visit} from './visit.js'

const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const codeForRoom=()=>Array.from({length:7},()=>alphabet[randomInt(alphabet.length)]).join('')
const ttl=24*3600000
export function changeRoom(room,input,uid,name,now){
  const country=typeof input.country==='string'&&Object.hasOwn(countries,input.country)?input.country:'PL'
  if(!room){
    if(input.action!=='create')return null
    return {users:[uid],countries:[country],names:[name],games:[fresh('501'),fresh('501')],version:1,turn:0,expires:now+ttl}
  }
  if(room.expires<=now)return null
  const i=room.users.indexOf(uid)
  if(input.action==='join'&&i<0&&room.users.length===1&&room.winner==null){
    return {...room,users:[...room.users,uid],countries:[room.countries?.[0]||'PL',country],names:[...room.names,name],version:room.version+1}
  }
  if(i<0)return null
  if(['join','read'].includes(input.action))return room
  if(input.version!==room.version||room.winner!=null)return null
  const next={...room,version:room.version+1,expires:now+ttl}
  if(input.action==='resign')return {...next,winner:1-i,resigned:true}
  if(input.action!=='throw'||room.turn!==i||room.users.length!==2)return null
  const g=visit(room.games[i],input.darts)
  if(!g)return null
  next.games=room.games.slice()
  next.last={player:i,labels:g.turn.map(d=>d.hit.label),points:g.bust?0:turnSum(g),bust:g.bust}
  next.games[i]={...collect(g),turn:[]}
  if(g.over)next.winner=i
  else next.turn=1-i
  return next
}

export async function online({database,headers,uid,keys,input,send,now}){
  const creating=input.action==='create'
  const code=creating?codeForRoom():input.code
  if(typeof code!=='string'||!/^[A-Z2-9]{7}$/.test(code))return send(400,{})
  const owner='darts-'+code
  const path=database+'/rooms/'+owner
  let doc,room
  if(!creating){
    const res=await fetch(path,{headers})
    if(!res.ok)return send(res.status===404?404:503,{})
    doc=await res.json()
    const saved=JSON.parse(doc.fields.duel.stringValue)
    room=keys?keys.open(owner,saved):saved.data
  }
  let name
  if(creating||input.action==='join'&&!room.users.includes(uid)){
    const profile=await fetch(database+'/userStats/'+encodeURIComponent(uid)+'?mask.fieldPaths=username',{headers})
    if(profile.ok)name=(await profile.json()).fields?.username?.stringValue?.slice(0,30)
    name||=creating?'Gospodarz':'Gość'
  }
  const next=changeRoom(room,input,uid,name,now)
  if(!next)return send(409,{})
  if(next!==room){
    const signed=keys?keys.seal(owner,next):{data:next}
    const fields={duel:{stringValue:JSON.stringify(signed)},version:{integerValue:String(next.version)},
      expireAt:{timestampValue:new Date(next.expires).toISOString()}}
    const condition=creating?'exists=false':'updateTime='+encodeURIComponent(doc.updateTime)
    const saved=await fetch(path+'?currentDocument.'+condition,{method:'PATCH',headers,body:JSON.stringify({fields})})
    if(!saved.ok)return send([409,412].includes(saved.status)?409:503,{})
  }
  const {users,...publicRoom}=next
  return send(200,{...publicRoom,code,me:users.indexOf(uid)})
}
