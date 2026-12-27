// Each unit needs one star. Only remove cells ruled out in ALL local patterns.
// The solver never assumes a star, copies a board or consults the answer key.
export function conflict(grid,a,b){
  const n=Math.sqrt(grid.length);
  const dr=Math.abs(Math.floor(a/n)-Math.floor(b/n)),dc=Math.abs(a%n-b%n);
  if(!dr)return "W tym wierszu jest już gwiazdka.";
  if(!dc)return "W tej kolumnie jest już gwiazdka.";
  if(grid[a]===grid[b])return "Ten region ma już gwiazdkę.";
  if(dr===1&&dc===1)return "Gwiazdki stykają się po skosie.";
  return null;
}

export function deduce(grid,placed=[],limit=3){
  const n=Math.sqrt(grid.length);
  const cells=Array.from(grid,(_,i)=>i);
  const bits=cells.map(i=>1n<<BigInt(i));
  const mask=arr=>arr.reduce((m,i)=>m|bits[i],0n);
  const attacks=cells.map(i=>mask(cells.filter(j=>i!==j&&conflict(grid,i,j))));
  const units=Array.from({length:3*n},(_,i)=>{
    const k=i%n,type=Math.floor(i/n),letter=String.fromCharCode(65+k);
    const group=cells.filter(j=>[Math.floor(j/n),j%n,grid[j]][type]===(type===2?letter:k));
    return {type,name:["wiersz "+(k+1),"kolumna "+(k+1),"region "+letter][type],group};
  });
  const steps=[];
  let live=mask(cells),stars=new Set(placed);
  for(const i of placed)live&=~attacks[i];
  const finish=state=>({state,steps,stars:[...stars]});
  function remove(tier,groups,bad){
    const drops=live&bad;
    if(!drops)return false;
    steps.push({tier,groups:groups.map(g=>g.name),removed:cells.filter(i=>drops&bits[i])});
    live&=~drops;
    return true;
  }
  outer:while(true){
    for(const u of units)u.options=u.group.filter(i=>live&bits[i]);
    if(units.some(u=>!u.options.length))return finish("conflict");
    const single=units.find(u=>u.options.length===1&&!stars.has(u.options[0]));
    if(single){
      const cell=single.options[0];
      stars.add(cell);
      steps.push({tier:0,groups:[single.name],cell});
      live&=~attacks[cell];
      continue;
    }
    if(stars.size===n)return finish("solved");
    const open=units.filter(u=>u.options.length>1);
    // A unit confined to a second unit reserves it.
    for(const u of open)for(const v of open){
      if(u.type===v.type||u.options.length>=v.options.length)continue;
      if(u.options.every(i=>v.options.includes(i))&&remove(0,[u,v],mask(v.options)&~mask(u.options)))continue outer;
    }
    if(limit>=1)for(const u of open){
      const common=u.options.reduce((m,i)=>m&attacks[i],live);
      if(remove(1,[u],common))continue outer;
    }
    // Disjoint units require distinct stars. Intersect exclusions across
    // compatible pairs or triples without propagating hypothetical moves.
    for(let size=2;size<=limit;size++){
      for(let a=0;a<open.length;a++)for(let b=a+1;b<open.length;b++){
        const x=open[a],y=open[b];
        if(x.type!==y.type)continue;
        for(let c=b+1;c<=(size===2?b+1:open.length-1);c++){
          const z=size===3?open[c]:null;
          if(z&&z.type!==x.type)continue;
          let common=live;
          pairs:for(const i of x.options)for(const j of y.options){
            if(attacks[i]&bits[j])continue;
            const both=attacks[i]|attacks[j];
            if(!z)common&=both;
            else for(const k of z.options)if(!(both&bits[k]))common&=both|attacks[k];
            if(!common)break pairs;
          }
          if(remove(size,z?[x,y,z]:[x,y],common))continue outer;
        }
      }
    }
    return finish("stalled");
  }
}

const early = [
  {limit:30000,exclusive:true,points:50,label:"Poniżej 30 s"},
  {limit:60000,points:30,label:"Od 30 s do 1 min"},
  {limit:90000,points:10,label:"Powyżej 1 min do 1 min 30 s"},
  {limit:Infinity,points:0,label:"Powyżej 1 min 30 s"}
];
const late = [
  {limit:120000,exclusive:true,points:50,label:"Poniżej 2 min"},
  {limit:180000,points:30,label:"Od 2 do 3 min"},
  {limit:300000,points:10,label:"Powyżej 3 do 5 min"},
  {limit:Infinity,points:0,label:"Powyżej 5 min"}
];
// Stored level indices start at zero.
export const timeTiers = level => level>=10 ? late : early;
export const timeBonus = (ms,level) => timeTiers(level).find(t=>t.exclusive ? ms<t.limit : ms<=t.limit).points;
