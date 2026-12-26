import {generateKeyPairSync,createPublicKey,createPrivateKey,sign,verify} from "node:crypto";

export function issue(previous=[]){
  const pair=generateKeyPairSync("ed25519");
  const current=pair.publicKey.export({format:"der",type:"spki"}).toString("base64");
  return {current, trusted:[...new Set([...previous,current])],
    pem:pair.privateKey.export({format:"pem",type:"pkcs8"})};
}

export function signer({current,trusted,pem}){
  const privateKey=createPrivateKey(pem);
  const keys=new Set(trusted);
  const message=(uid,data)=>Buffer.from(JSON.stringify(["starRunV1",uid,data]));
  const seal=(uid,data)=>({data,key:current,signature:sign(null,message(uid,data),privateKey).toString("base64")});
  function open(uid,{data,key,signature}){
    if(!keys.has(key))throw Error("Unknown signer");
    const publicKey=createPublicKey({key:Buffer.from(key,"base64"),format:"der",type:"spki"});
    if(!verify(null,message(uid,data),publicKey,Buffer.from(signature,"base64")))throw Error("Invalid signature");
    return data;
  }
  open("self-test",seal("self-test",{}));
  return {seal,open,trusted};
}
