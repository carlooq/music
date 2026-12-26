import test from "node:test";
import assert from "node:assert/strict";
import {boards} from "./boards.js";
import {play,result,compare} from "./engine.js";
test("20 connected puzzles, each with exactly one solution",()=>{
  assert.equal(boards.length,20);
  assert.equal(new Set(boards.map(b=>b.grid)).size,20);
  boards.forEach(({grid,answer},idx)=>{
    const n=6+2*Math.floor(idx/5);
    assert.equal(grid.length,n*n);
    assert.equal(new Set(grid).size,n);
    for(const c of new Set(grid)){
      const seen=new Set([grid.indexOf(c)]);
      for(const i of seen) for(const j of [i-1,i+1,i-n,i+n])
        if(grid[j]===c && Math.abs(i%n-j%n)<=1) seen.add(j);
      assert.equal(seen.size,grid.split(c).length-1);
    }
    const solutions=[];
    function visit(r,cols,regions,last,path){
      if(r===n) return solutions.push(path);
      for(let j=0;j<n;j++){
        const color=1<<(grid.charCodeAt(r*n+j)-65);
        if((cols&(1<<j)) || (regions&color) || Math.abs(j-last)<=1)continue;
        visit(r+1,cols|(1<<j),regions|color,j,path+j.toString(16));
      }
    }
    visit(0,0,0,-2,"");
    assert.deepEqual(solutions,[answer]);
  });
});
const act=(g,action,cell)=>play(g,{action,cell,version:g?.version??0},1000);
test("three mistakes end a run, hints and marks never cost hearts",()=>{
  let g=act(null,"start");
  assert.equal(act(g,"mark",0),null);
  g=act(g,"hint");
  assert.equal(g.lives,3);
  assert.equal(act(g,"hint"),null);
  assert.equal(act(g,"next"),null);
  assert.equal(act(g,"start"),null);
  for(let i=0;i<3;i++) g=act(JSON.parse(JSON.stringify(g)),"star",0);
  assert.equal(g.phase,"lost");
  assert.equal(result(g).points,0);
  assert.equal(act(g,"start").lives,3);
  assert.equal(act(g,"star",0),null);
  assert(compare({points:1,time:10},{points:1,time:11})<0);
});
for(let errors=0;errors<3;errors++) test("final bonus once, mistakes "+errors,()=>{
  let g=act(null,"start");
  for(let i=0;i<errors;i++)g=act(g,"star",0);
  for(const [idx,{answer}] of boards.entries()){
    if(idx)g=act(g,"next");
    assert.equal(g.lives,3-errors);
    assert.equal(g.hint,null);
    g=act(g,"hint");
    for(const [r,c] of [...answer].entries()) g=act(g,"star",r*answer.length+parseInt(c,16));
    assert.equal(act(g,"star",0),null);
  }
  assert.equal(result(g).completed,20);
  assert.equal(g.score,3750+1000+500+[500,300,100][errors]-(errors?50:0));
  assert.equal(act(g,"next"),null);
});
