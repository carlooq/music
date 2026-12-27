import {rails,bat,disks,ramps,guitars,slings,pathPoint} from "./physics.js";
const cyan="#46faff",pink="#ff42b4",gold="#ffd365",white="#fff9ef";
export function table(canvas,ratio=1){
  const rx=Math.min(1,1/ratio),ry=Math.min(1,ratio);
  const base=document.createElement("canvas");
  base.width=canvas.width=720;base.height=canvas.height=1240;
  let c=base.getContext("2d");
  function setup(){c.scale(2,2);c.lineJoin=c.lineCap="round";c.textAlign="center";c.textBaseline="middle"}
  setup();
  function line(a,color,width=1,glow=0,fill=false){
    c.beginPath();c.moveTo(a[0],a[1]);
    for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);
    c.shadowBlur=glow;c.shadowColor=color;c.lineWidth=width;c.fillStyle=c.strokeStyle=color;
    if(fill)c.fill();else c.stroke();c.shadowBlur=0;
  }
  function dot(x,y,r,color,w=0,glow=0){
    c.beginPath();c.ellipse(x,y,r*rx,r*ry,0,0,Math.PI*2);c.fillStyle=c.strokeStyle=color;
    c.lineWidth=w||1;c.shadowBlur=glow;c.shadowColor=color;
    if(w)c.stroke();else c.fill();c.shadowBlur=0;
  }
  function text(str,x,y,size,color,glow=0){
    c.font="900 "+size+"px Arial, sans-serif";c.shadowColor=color;c.shadowBlur=glow;c.fillStyle=color;
    c.save();c.translate(x,y);c.scale(rx,ry);c.fillText(str,0,0);c.restore();c.shadowBlur=0;
  }
  const bg=c.createLinearGradient(0,0,0,620);
  ["#0b0925","#251249","#0c102c","#311042","#080820"].forEach((col,i)=>bg.addColorStop(i/4,col));
  c.fillStyle=bg;c.fillRect(0,0,360,620);
  for(let i=0;i<200;i++)dot((i*71)%320,(i*i*13)%575,.65,"#dbc3ff60");
  for(let i=-6;i<=6;i++)line([164+i*15,310,164+i*62,600],"#8841d352");
  for(let i=0;i<13;i++)line([25,318+i*i*1.9,302,318+i*i*1.9],"#9454ec46");
  for(const s of [-1,1]){
    c.save();c.translate(164,0);c.scale(s,1);
    line([74,46,141,347,-16,307],"#5cbbff11",1,0,true);
    line([116,56,52,327,-26,293],"#ff45cd10",1,0,true);
    for(let i=0;i<10;i++)dot(14+i*10,35+i*i*.17,2.1,i%2?gold:white,0,6);
    for(let i=0;i<7;i++)line([55+i*6,385,55+i*6,385-10-(17*i)%37],s===1?"#ff3eae88":"#27efff88",3);
    for(let i=0;i<3;i++)line([30,446+i*13,0,458+i*13],"#ffce6580",2);
    c.restore();
  }
  for(const a of rails){
    line(a,"#050719",10);line(a,"#7a62bc",6);line(a,"#2c2257",4);line(a,cyan,1.3,7);
  }
  for(let i=0;i<2;i++){
    const col=i?pink:cyan,a=ramps[i];
    line(a,"#080922",19);line(a,col,15,7);line(a,"#262250",12);line(a,"#473679",7);
    for(let j=0;j<20;j++){const [x,y]=pathPoint(a,j/20);dot(x,y,1.2,white)}
    for(let j=0;j<2;j++)line([a[0]-7,204+j*9,a[0],198+j*9,a[0]+7,204+j*9],col,2,6);
    const [x,y,X,Y]=guitars[i];
    c.save();c.translate(x,y);c.rotate(Math.atan2(Y-y,X-x));
    line([-4,0,41,0],gold,14,9);line([-4,0,41,0],"#521547",11);
    for(let j=0;j<8;j++)line([j*5,-5,j*5,5],white,.7);
    for(let j=-1;j<2;j++)line([-5,j*2.7,40,j*2.7],gold,.65);
    c.restore();
    const t=slings[i];
    line(t,"#241239",1,0,true);line([...t,t[0],t[1]],col,3,12);
    for(let j=0;j<4;j++)dot(t[0]+(i?-1:1)*j*4,457+j*10,2.3,col,0,8);
  }
  for(let i=0;i<3;i++){
    const [x,y,r]=disks[i];
    dot(x,y+3,r+5,"#080721");dot(x,y,r+2,i===2?gold:i?pink:cyan,2,10);
    for(let j=10;j<r;j+=2)dot(x,y,j,"#63548b",.6);
  }
  // The lightning bolt and stage lettering are printed beneath the moving ball.
  line([174,270,139,329,163,327,145,376,193,307,169,308,194,270],"#d57f2266",1,0,true);
  c.save();c.translate(164,327);c.rotate(-.11);c.transform(1,0,-.17,1,0,0);
  text("ROCKSTAR",0,3,30,"#8c1885",18);text("ROCKSTAR",0,0,30,white,6);
  text("P I N B A L L",0,23,13,gold,9);c.restore();
  for(let j=0;j<6;j++)dot(334,165+j*55,2,"#7857d0");
  text("H I T S T E R I A D A",164,599,10,"#b7acff");
  c=canvas.getContext("2d");setup();
  const fx=[];
  function marble(x,y){
    const shine=c.createRadialGradient(x-3,y-4,0,x,y,9);
    ["white","#d9fbff","#8bbbee","#20234a","#bdfaff"].forEach((v,i)=>shine.addColorStop(i/4,v));
    dot(x,y+2,9,"#0008");dot(x,y,8,shine);dot(x-3,y-4,2,white);
  }
  return {
    add(e,tick){fx.push({...e,tick})},
    draw(g){
      c.drawImage(base,0,0,360,620);
      disks.forEach(([x,y,r],i)=>{
        if(i<3){
          const col=g.lights&(1<<i)?gold:i===2?"#b69aff":i?pink:cyan;
          dot(x,y,9,col,0,8);dot(x,y,2,"#190e33");
          const a=g.tick/60+i;
          line([x+11*Math.cos(a),y+11*Math.sin(a),x+21*Math.cos(a),y+21*Math.sin(a)],"#fff9",2);
        }else{
          dot(x,y,r,"#502058");dot(x,y,r,pink,2.5,12);dot(x,y,r-5,"#ffafef",1);
          line([x-5,y-5,x+5,y+5],white,2);line([x+5,y-5,x-5,y+5],white,2);
        }
      });
      for(let i=0;i<2;i++){
        const a=bat(i,g.bats[i]),col=g.tilt>g.tick?"#706282":i?pink:cyan;
        line(a,"#090822",19);line(a,col,14,11);line(a,white,6);dot(a[0],a[1],5,"#312052");
        const [x,y]=pathPoint(ramps[i],g.tick%120/120);dot(x,y,2.6,g.ramps&(1<<i)?gold:white,0,6);
      }
      const y=547+g.charge*.37;
      for(let i=0;i<10;i++)line([329,y+12+i*(596-y-12)/10,339,y+12+(i+1)*(596-y-12)/10],"#c5bfff",2);
      line([328,y+10,340,y+10],gold,4);
      if(!g.balls.length&&!g.over){
        marble(334,y);
        line([334,526,334,526-3*g.charge],gold,5,8);
        text(g.charge?"PUŚĆ!":"PRZYTRZYMAJ START",164,399,13,gold,6);
      }else text(g.tilt>g.tick?"TILT":g.multi>1?"×"+g.multi:"",164,401,20,gold,9);
      for(let i=fx.length-1;i>=0;i--){
        const e=fx[i],age=g.tick-e.tick;
        if(age>85){fx.splice(i,1);continue}
        c.globalAlpha=1-age/86;
        if(age<28)dot(e.x,e.y,9+age,cyan,1);
        text(e.text,Math.min(305,Math.max(28,e.x)),e.y-age*.45,e.text.startsWith("+")?12:17,gold,6);
      }
      c.globalAlpha=1;
      for(const b of g.balls)marble(b.x,b.y);
    }
  };
}
