import test from "node:test";
import assert from "node:assert/strict";
import {issue,signer} from "./keys.js";

test("verified account, signed persistence, retries and ranking",async t=>{
  const {createHandler}=await import("../../api/stars.js");
  const keys=issue();
  let handler=createHandler(signer(keys));
  let row={name:"userStats/test",fields:{username:{stringValue:"test"}},updateTime:"time"};
  t.mock.method(globalThis,"fetch",async(url,init)=>{
    if(url.includes("accounts:lookup"))return Response.json({users:[{email:"player@example.org",localId:"test"}]});
    if(url.endsWith(":runQuery"))return Response.json([{document:row}]);
    if(init.method==="PATCH"){
      assert(url.includes("currentDocument.updateTime=time"));
      Object.assign(row.fields,JSON.parse(init.body).fields);
    }
    return Response.json(row);
  });
  async function call(action,version,expected=200){
    let out;
    await handler({method:"POST",headers:{authorization:"Bearer test"},body:{action,version,cell:version===1?0:1,points:10000,lives:999}},
      {setHeader(){},status(s){assert.equal(s,expected);return this},json(x){out=x}});
    return out;
  }
  assert.equal((await call("start",0)).game.lives,5);
  await call("star",1);
  handler=createHandler(signer(issue(keys.trusted)));
  await call("star",1,409);
  assert.equal((await call("load")).game.lives,5);
  await call("star",2);
  assert.equal((await call("load")).game.lives,4);
  for(let v=3;v<=6;v++)await call("star",v);
  await call("start",7);
  const {rows}=await call("top");
  assert.equal(rows.length,1);
  assert.equal(rows[0].points,0);
  row.fields.starRunV1.stringValue=row.fields.starRunV1.stringValue.replace('"points":0','"points":999');
  assert.equal((await call("top")).rows.length,0);
  await call("load",0,503);
});
