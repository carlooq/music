import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {visitCall,finishCall} from './caller.js'
import {calls} from './calls.js'

test('All possible three-dart totals have a recorded call with non-overlapping audio',()=>{
 const hits=[0,25,50]
 for(let n=1;n<=20;n++)hits.push(n,2*n,3*n)
 const scores=new Set()
 for(const a of hits)for(const b of hits)for(const c of hits)scores.add(String(a+b+c))
 assert.equal(scores.size,172)
 assert.deepEqual(new Set(Object.keys(calls)),new Set([...scores,'leg','set','match']))
 const ends={}
 for(const [name,start,duration] of Object.values(calls).flat().sort((a,b)=>a[1]-b[1])){
   assert.ok(existsSync(new URL('./voice/'+name+'.mp3',import.meta.url)))
   assert.ok(duration>0&&start>(ends[name]||0))
   ends[name]=start+duration
 }
})
test('Call once at visit end, zero for bust and correct win type for either side',()=>{
 const turn=[60,60,60].map(points=>({hit:{points}}))
 assert.equal(visitCall({turn:turn.slice(0,2)}),null)
 assert.equal(visitCall({turn,mode:'high',over:true}),180)
 assert.equal(visitCall({turn,bust:true}),0)
 const r={set:3,target:2,legs:[1,2],score:[1,0]}
 assert.equal(finishCall(r,0),'leg')
 assert.equal(finishCall(r,1),'set')
 r.legs[0]++
 assert.equal(visitCall({turn,mode:'501',over:true},finishCall(r,0)),'match')
 assert.equal(finishCall({...r,set:0},1),'leg')
})
