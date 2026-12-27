import test from "node:test";
import assert from "node:assert/strict";
import {create,step,replay,LIMIT} from "../../src/pinball/physics.js";
import {issue,signer} from "./keys.js";
import {createHandler} from "../../api/stars.js";

function unattended(charge){
  const g=create(),inputs=[];
  while(!g.over){
    const mask=!g.balls.length&&g.charge<charge?4:0;
    if(g.mask!==mask)inputs.push(g.tick*16+mask);
    step(g,mask);
  }
  if(Math.floor(inputs.at(-1)/16)!==g.tick-1)inputs.push((g.tick-1)*16+g.mask);
  return {g,inputs};
}
test("launcher, three-ball drain and verification",()=>{
  for(const charge of [1,20,50,80,100]){
    const {g,inputs}=unattended(charge);
    assert.equal(g.reserve,0);
    assert(g.tick<LIMIT);
    assert.deepEqual(replay(inputs),g);
  }
  for(const bad of [[],[4,4],[32,18],[4,16],[-1],[LIMIT*16]])assert.equal(replay(bad),null);
});
test("independent flippers, tilt timeout and releases",()=>{
  const g=create();
  for(let i=0;i<8;i++)step(g,5);
  assert.deepEqual(g.bats,[1,0]);
  step(g,2);
  assert(g.bats[1]>0);
  for(let i=0;i<3;i++){step(g,8);step(g,0)}
  assert(g.tilt>g.tick);
  for(let i=0;i<15;i++)step(g,3);
  assert.deepEqual(g.bats,[0,0]);
});
test("vinyl lights, extra ball and mission awards",()=>{
  const g=create();
  step(g,4);step(g,0);
  function shoot(x,y,vx,vy){
    g.balls=[{x,y,vx,vy,hit:-99,slow:0}];step(g,0);
  }
  shoot(113,184,0,-300);shoot(215,184,0,-300);shoot(164,256,0,-300);
  assert.equal(g.balls.length,3);
  shoot(45,194,0,-300);shoot(283,194,0,-300);shoot(45,194,0,-300);
  assert.equal(g.reserve,3);
  shoot(51,239,-400,0);
  const once=g.points;
  for(let i=0;i<20;i++)shoot(51,239,-400,0);
  assert.equal(g.points,once);
  assert.equal(g.progress,1);
  for(let i=0;i<4;i++){g.tick+=120;shoot(51,239,-400,0);}
  assert.equal(g.mission,1);
});
test("pinball replay ignores submitted score, rejected partial runs and separate signed field",async t=>{
  const keys=signer(issue());
  const handler=createHandler(keys);
  const row={name:"userStats/test",fields:{username:{stringValue:"test"},starRunV1:{stringValue:"untouched"}},updateTime:"time"};
  row.fields.pinballBestV1={stringValue:JSON.stringify(keys.seal("pinball/test",{history:[{points:654321}]}))};
  t.mock.method(globalThis,"fetch",async(url,init)=>{
    if(url.includes("accounts:lookup"))return Response.json({users:[{email:"player@example.org",localId:"test"}]});
    if(url.endsWith(":runQuery"))return Response.json([{document:row}]);
    if(init.method==="PATCH"){
      assert(url.includes("updateMask.fieldPaths=pinballBestV2"));
      Object.assign(row.fields,JSON.parse(init.body).fields);
    }
    return Response.json(row);
  });
  async function call(action,inputs){
    let status;
    const out=await handler({method:"POST",headers:{authorization:"Bearer test"},body:{game:"pinball",action,inputs,points:99999999}},
      {setHeader(){},status(s){status=s;return this},json(x){return x}});
    return {status,...out};
  }
  assert.equal((await call("finish",[4,16])).status,422);
  const {g,inputs}=unattended(50);
  assert.equal((await call("finish",inputs)).best.points,g.points);
  await call("finish",unattended(1).inputs);
  assert.equal((await call("top")).rows[0].points,g.points);
  assert.equal((await call("archive")).rows[0].points,654321);
  assert.equal(row.fields.starRunV1.stringValue,"untouched");
});
