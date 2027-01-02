import {publicProfile} from './profile.js'
import {online} from './online.js'
import {applyTour,calendar,initial,events} from './tour.js'

export async function tourRequest({database,headers,uid,keys,input,send,now}){
  if(input.online===true)return online({database,headers,uid,keys,input,send,now})
  const field=keys?'dartsTourV1':'dartsPracticeV1'
  const owner=id=>'darts/v1/'+id
  function read(doc,id){
    const value=doc.fields?.[field]?.stringValue
    if(!value)return initial()
    const signed=JSON.parse(value)
    return keys?keys.open(owner(id),signed):signed.data
  }
  const {week,season}=calendar(now)
  const profiles=input.action==='profiles'
  if(input.action==='top'||profiles){
    const structuredQuery={from:[{collectionId:'userStats'}],select:{fields:[{fieldPath:field},{fieldPath:'username'}]}}
    const res=await fetch(database+':runQuery',{method:'POST',headers,body:JSON.stringify({structuredQuery})})
    if(!res.ok)throw Error('Ranking')
    const rows=[]
    for(const {document:doc} of await res.json()){
      if(!doc)continue
      const id=doc.name.split('/').pop()
      try{
        const data=read(doc,id)
        if(profiles){
          if(data.circuit||data.history.length||id===uid)rows.push(publicProfile(data,doc.fields.username?.stringValue,id===uid))
        }else if(data.total)rows.push({country:data.country||'PL',name:doc.fields.username?.stringValue||'Gracz',me:id===uid,total:data.total,season:data.seasons[season]||0})
      }catch{continue}
    }
    if(profiles&&!rows.some(p=>p.me))rows.unshift(publicProfile(initial(),'Ty',true))
    return send(200,{rows,season})
  }
  const path=database+'/userStats/'+encodeURIComponent(uid)
  for(let i=0;i<3;i++){
    const response=await fetch(path+'?mask.fieldPaths='+field,{headers})
    if(!response.ok)throw Error('Read')
    const doc=await response.json()
    const data=read(doc,uid)
    const payload={week,season,events,data}
    if(input.action==='kit')return send(200,{level:data.level||'real',owned:data.owned,look:data.look,country:data.country||'PL'})
    if(input.action==='load')return send(200,payload)
    const update=applyTour(data,input,now)
    if(!update)return send(409,payload)
    const signed=keys?keys.seal(owner(uid),update.data):{data:update.data}
    const saved=await fetch(path+'?updateMask.fieldPaths='+field+'&currentDocument.updateTime='+encodeURIComponent(doc.updateTime)+'&mask.fieldPaths='+field,{
      method:'PATCH',headers,body:JSON.stringify({fields:{[field]:{stringValue:JSON.stringify(signed)}}})
    })
    if(saved.ok)return send(200,{...payload,...update})
    if(![409,412].includes(saved.status))throw Error('Write')
  }
  return send(503,{})
}
