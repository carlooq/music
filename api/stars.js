import {createHmac} from "node:crypto";
import {play, view, result, compare} from "../server/stars/engine.js";

const database="https://firestore.googleapis.com/v1/projects/music-d496a/databases/(default)/documents";
const lookup="https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=AIzaSyBt2SlXKyRBG-1I5z08iHhA2ZavDbl0YWk";
const secret=process.env.STARS_SECRET;
const ranked=Boolean(secret && secret.length>=32);
const field=ranked?"starRunV1":"starPracticeV1";
function sign(uid,data){
  return createHmac("sha256",secret).update(JSON.stringify([field,uid,data])).digest("hex");
}
function read(row,uid){
  const value=row.fields?.[field]?.stringValue;
  if(!value) return {game:null,history:[]};
  const {data,mac}=JSON.parse(value);
  if(ranked && sign(uid,data)!==mac) throw Error("Invalid signature");
  return data;
}
async function leaders(headers){
  const query={from:[{collectionId:"userStats"}],select:{fields:[{fieldPath:field},{fieldPath:"username"}]}};
  const response=await fetch(database+":runQuery",{method:"POST",headers,body:JSON.stringify({structuredQuery:query})});
  if(!response.ok) throw Error("Leaderboard");
  const rows=[];
  for(const {document} of await response.json()){
    if(!document)continue;
    const id=document.name.split("/").pop();
    try{
      const {history}=read(document,id);
      if(!history.length)continue;
      const best=history.slice().sort(compare)[0];
      rows.push({...best,name:document.fields.username?.stringValue||"Gracz",total:history.reduce((s,r)=>s+r.points,0)});
    }catch{ continue; }
  }
  return rows.sort(compare).slice(0,10);
}

export default async function handle(req,res){
  res.setHeader("Cache-Control","private, no-store");
  const send=(status,body)=>res.status(status).json(body);
  if(req.method!=="POST")return send(405,{});
  const authorization=req.headers.authorization;
  if(!authorization?.startsWith("Bearer "))return send(401,{});
  const headers={"Content-Type":"application/json",authorization};
  try{
    const auth=await fetch(lookup,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({idToken:authorization.slice(7)})});
    if(!auth.ok)return send(401,{});
    const user=(await auth.json()).users?.[0];
    if(!user?.email || !user.localId)return send(401,{});
    const uid=user.localId;
    const input=req.body||{};
    if(input.action==="top")return send(200,{ranked,rows:ranked?await leaders(headers):[]});
    const path=database+"/userStats/"+encodeURIComponent(uid);
    for(let i=0;i<4;i++){
      const response=await fetch(path+"?mask.fieldPaths="+field,{headers});
      if(!response.ok)throw Error("Read");
      const doc=await response.json();
      const data=read(doc,uid);
      const now=Date.now();
      const payload=()=>({ranked,now,game:view(data.game),best:data.history.slice().sort(compare)[0]});
      if(input.action==="load")return send(200,payload());
      const game=play(data.game,input,now);
      if(!game)return send(409,payload());
      data.game=game;
      if(game.end)data.history.push(result(game));
      const value=JSON.stringify({data,mac:ranked?sign(uid,data):null});
      const saved=await fetch(path+"?updateMask.fieldPaths="+field+"&currentDocument.updateTime="+encodeURIComponent(doc.updateTime)+"&mask.fieldPaths="+field,{
        method:"PATCH",headers,body:JSON.stringify({fields:{[field]:{stringValue:value}}})
      });
      if(saved.ok)return send(200,payload());
      if(![400,409,412].includes(saved.status))throw Error("Write");
    }
    return send(503,{});
  }catch{return send(503,{});}
}
