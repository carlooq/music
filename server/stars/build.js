// Production only. The function bundle gets the private key, never the Vite output.
// Retain verification keys from the previous production release across deployments.
import {writeFileSync,existsSync} from "node:fs";
import {issue,signer} from "./keys.js";

const target="server/stars/signing.json";
if(process.env.VERCEL_ENV==="production" && !existsSync(target)){
  const origin=process.env.VERCEL_PROJECT_PRODUCTION_URL||"music-bice-ten.vercel.app";
  async function previous(){
    const res=await fetch("https://"+origin+"/api/stars",{redirect:"error",cache:"no-store",signal:AbortSignal.timeout(8000)});
    // Never reset the chain if a build points to the wrong deployment.
    const first="MCowBQYDK2VwAyEAFVXGgVXXxScoQSaez3jt0Ugz6EnYIg5NHqWJCLC9Y54=";
    if(!res.ok)throw Error("Previous release unavailable: "+res.status);
    const {trusted}=await res.json();
    if(!Array.isArray(trusted)||!trusted.includes(first)||!trusted.every(k=>typeof k==="string"&&k.length===60))
      throw Error("Missing public verification keys");
    return trusted;
  }
  const keys=issue(await previous().catch(()=>previous()));
  signer(keys);
  writeFileSync(target,JSON.stringify(keys),{mode:0o600,flag:"wx"});
}
