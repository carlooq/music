import test from "node:test";
import assert from "node:assert/strict";
import {boards} from "./boards.js";
import {deduce,conflict} from "./logic.js";
import {play,result,compare,upgrade} from "./engine.js";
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
    const tier=Math.floor(idx/5);
    const proof=deduce(grid,[],tier);
    assert.equal(proof.state,"solved");
    assert.deepEqual(proof.stars.sort((a,b)=>a-b),[...answer].map((c,r)=>r*n+parseInt(c,16)));
    if(tier)assert.equal(deduce(grid,[],tier-1).state,"stalled");
    assert.equal(Math.max(...proof.steps.map(step=>step.tier)),tier);
  });
});
const act=(g,action,cell)=>play(g,{action,cell,version:g?.version??0},1000);
test("five mistakes end a run, removed hints and marks are rejected",()=>{
  let g=act(null,"start");
  assert.equal(act(g,"mark",0),null);
  assert.equal(g.lives,5);
  assert.equal(act(g,"hint"),null);
  assert.equal(act(g,"next"),null);
  assert.equal(act(g,"start"),null);
  g=act(g,"star",0);
  assert.deepEqual(g.stars,[0]);
  assert.equal(g.lives,5);
  for(let i=0;i<5;i++) g=act(JSON.parse(JSON.stringify(g)),"star",1);
  assert.equal(g.phase,"lost");
  assert.equal(result(g).points,0);
  assert.equal(act(g,"start").lives,5);
  assert.equal(act(g,"star",0),null);
  assert(compare({points:1,time:10},{points:1,time:11})<0);
});
for(let errors=0;errors<5;errors++) test("final bonus once, mistakes "+errors,()=>{
  let g=act(null,"start");
  g=act(g,"star",0);
  for(let i=0;i<errors;i++)g=act(g,"star",1);
  g=act(g,"star",0);
  assert.equal(g.lives,5-errors);
  for(const [idx,{answer}] of boards.entries()){
    if(idx)g=act(g,"next");
    assert.equal(g.lives,5-errors);
    assert.equal("hint" in g,false);
    for(const [r,c] of [...answer].entries()) g=act(g,"star",r*answer.length+parseInt(c,16));
    assert.equal(act(g,"star",0),null);
  }
  assert.equal(result(g).completed,20);
  assert.equal(g.score,3750+2000+500+(5-errors)*100-(errors?50:0));
  assert.equal(act(g,"next"),null);
});

test("direct conflicts only and old saved games",()=>{
  const grid=boards[0].grid;
  assert.match(conflict(grid,0,1),/wierszu/);
  assert.match(conflict(grid,0,6),/kolumnie/);
  assert.match(conflict(grid,0,8),/region/);
  assert.match(conflict(grid,4,9),/skosie/);
  const old={level:3,lives:2,phase:"playing",score:400,hint:null,stars:[1]};
  const migrated=upgrade(old);
  assert.equal(migrated.score,400);
  assert.equal(migrated.lives,4);
  assert.deepEqual(migrated.stars,[]);
  assert.deepEqual(upgrade(migrated),migrated);
});

test("per-board bonus at each boundary regardless of previous elapsed time",()=>{
  for(const [duration,expected] of [[0,50],[29999,50],[30000,30],[30001,30],[60000,30],[60001,10],[90000,10],[90001,0],[180000,0]]){
    let game={...act(null,"start"),elapsed:240000};
    for(const [r,c] of [...boards[0].answer].entries()){
      game=play(game,{action:"star",version:game.version,cell:r*6+Number(c)},game.since+duration);
    }
    assert.equal(game.bonus.speed,expected);
    assert.equal(game.score,150+expected);
    assert.equal(game.elapsed,240000+duration);
  }
});

test("board 10 keeps short limits, boards 11 through 20 use extended limits",()=>{
  for(const [ms,early,late] of [[119999,0,50],[120000,0,30],[180000,0,30],[180001,0,10],[300000,0,10],[300001,0,0]]){
    let g={...act(null,"start"),level:9};
    for(let i=9;i<20;i++){
      if(i>9)g=act(g,"next");
      const {answer}=boards[i];
      for(const [r,c] of [...answer].entries()){
        g=play(g,{action:"star",version:g.version,cell:r*answer.length+parseInt(c,16)},g.since+ms);
      }
      assert.equal(g.bonus.speed,i===9?early:late);
    }
  }
});
