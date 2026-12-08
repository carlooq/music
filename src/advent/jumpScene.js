import {clamp, distanceAt, hill, ramp, slope} from "./jumpPhysics.js";

const width = 640, height = 330;
export function createScene(canvas) {
  const ctx = canvas.getContext("2d");
  const ratio = clamp((canvas.clientWidth || width)*(window.devicePixelRatio || 1)/width, 1, 3);
  canvas.width = Math.round(width*ratio); canvas.height = Math.round(height*ratio);
  ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
  function path(points, color, stroke = 0) {
    ctx.beginPath();
    points.forEach(([x,y],i)=>i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    if (stroke) { ctx.lineWidth=stroke; ctx.strokeStyle=color; ctx.stroke(); }
    else { ctx.closePath(); ctx.fillStyle=color; ctx.fill(); }
  }
  function dot(x,y,r,color) {
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();
  }
  function text(str,x,y,size,color) {
    ctx.font='bold '+size+'px system-ui';ctx.fillStyle=color;ctx.fillText(str,x,y);
  }
  function gradient(y,end,top,bottom) {
    const g=ctx.createLinearGradient(0,y,0,end);g.addColorStop(0,top);g.addColorStop(1,bottom);return g;
  }
  // Paint distant scenery once. The wider panorama leaves room for camera parallax.
  const background=document.createElement("canvas");
  background.width=880*ratio;background.height=height*ratio;
  const bg=background.getContext("2d");bg.scale(ratio,ratio);
  const sky=bg.createLinearGradient(0,0,0,240);
  sky.addColorStop(0,"#101a40");sky.addColorStop(.58,"#405985");sky.addColorStop(1,"#ebb4a1");
  bg.fillStyle=sky;bg.fillRect(0,0,880,height);
  for(let i=0;i<100;i++){bg.fillStyle=i%4?"#cdd7de":"#fff2cd";bg.fillRect(i*83%880,i*43%130,1+i%2,1);}
  const halo=bg.createRadialGradient(493,61,14,493,61,50);
  halo.addColorStop(0,"#ffe5ae80");halo.addColorStop(1,"#ffe5ae00");
  bg.fillStyle=halo;bg.fillRect(443,11,100,100);
  bg.fillStyle="#fff0c8";bg.beginPath();bg.arc(493,61,16,0,7);bg.fill();
  function silhouette(points,color){
    bg.beginPath();points.forEach(([x,y],i)=>i?bg.lineTo(x,y):bg.moveTo(x,y));bg.fillStyle=color;bg.fill();
  }
  for(let layer=0;layer<2;layer++){
    const ridge=[];
    for(let i=-1;i<30;i++){
      const x=i*38, y=113+layer*42+24*Math.sin(i*1.9+layer)+17*Math.cos(i*.91);
      ridge.push([x,y]);
    }
    silhouette([...ridge,[1000,330],[-50,330]],layer?"#435577":"#7889a7");
    for(let i=1;i<ridge.length-1;i++){
      const [x,y]=ridge[i];
      if(y<ridge[i-1][1]&&y<ridge[i+1][1])silhouette([[x-18,(ridge[i-1][1]+y)/2],[x,y],[x+19,(ridge[i+1][1]+y)/2],[x+6,y+9],[x+3,y+13],[x-3,y+5]],layer?"#a7bed1":"#d6dbe2");
    }
  }
  for(let i=0;i<145;i++){
    const x=i*7, base=219+15*Math.sin(i*.065), h=16+9*Math.sin(i*3);
    silhouette([[x-6,base],[x,base-h],[x+6,base]],"#254553");
    bg.fillStyle="#254553";bg.fillRect(x-5,base-1,11,140);
  }
  return function draw(r){
    const scale=4.2, X=x=>170+(x-r.x)*scale, Y=y=>157+(y-r.y)*scale;
    const min=r.x-42,max=r.x+114;
    ctx.lineJoin="round";ctx.lineCap="round";
    ctx.drawImage(background,-(r.x-hill.gate)*.55,0,880,height);
    for(let x=-70;x<200;x+=13){
      if(x<min-8||x>max)continue;
      const at=X(x),base=Y(slope(x))-12;
      path([[at-12,base],[at,base-31],[at+12,base]],"#1a4851");
      path([[at-9,base-9],[at,base-32],[at+6,base-19],[at,base-23]],"#a3c6d1");
    }
    for(const lodge of [-40,38,103]){
      if(lodge<min-10||lodge>max)continue;
      const x=X(lodge),y=Y(slope(lodge))-5;
      ctx.fillStyle="#674752";ctx.fillRect(x-18,y-19,36,23);
      path([[x-22,y-18],[x,y-33],[x+22,y-18]],"#d9e9ee");
      for(let j=0;j<3;j++){
        ctx.fillStyle="#ffcc82";ctx.fillRect(x-13+j*10,y-13,5,7);
      }
    }
    for(const tower of [-59,16,79,123]){
      if(tower<min-15||tower>max)continue;
      const x=X(tower),y=Y(slope(tower)),h=tower<0?150:64;
      path([[x,y],[x,y-h]],"#566575",3);
      path([[x-8,y-h],[x+8,y-h]],"#313d55",5);
      for(let j=-1;j<=1;j++)dot(x+j*6,y-h+1,2.4,"#fff4c9");
      path([[x-8,y-h+3],[x+8,y-h+3],[x+31,y],[x-24,y]],"#fff2cc15");
    }
    const snow=[];
    for(let x=min;x<=max+2;x+=1)snow.push([X(x),Y(slope(x))]);
    path([...snow,[width+12,height+20],[-12,height+20]],gradient(130,330,"#edf7f6","#7ea6be"));
    path(snow,"#fff9ec",3);
    for(let x=-72;x<0;x+=7){
      const a=X(x),b=X(x+7),y=Y(ramp(x)),floor=Y(7);
      path([[a,y],[a,floor],[b,Y(ramp(x+7))]],"#5b5368",3);
      path([[a,y+4],[b,floor]],"#91766b",2);
      dot(a,y+6,2.1,x%2?"#ffd380":"#ec8f83");
    }
    const rail=[];
    for(let x=-76;x<=0;x++)rail.push([X(x),Y(ramp(x))]);
    path(rail,"#53546a",7);path(rail,"#e8f6ff",3);
    path([[X(-6),Y(ramp(-6))],[X(0),Y(0)]],"#ffbf63",4);
    for(let x=1;x<160;x++){
      const d=Math.floor(distanceAt(x)/5);
      if(x<min || x>max || d===Math.floor(distanceAt(x-1)/5))continue;
      const metres=d*5, at=X(x),y=Y(slope(x));
      const flag=metres===hill.k||metres===hill.hs;
      path([[at,y],[at-7,y+6]],flag?"#b2314a":"#7295aa",2);
      if(flag){
        path([[at,y],[at,y-20]],"#59475b",1.5);
        path([[at,y-20],[at+48,y-20],[at+45,y-7],[at,y-7]],metres===hill.k?"#923741":"#23596c");
        text((metres===hill.k?"K ":"HS ")+metres,at+4,y-10,10,"#fff");
      }else if(metres%20===0)text(metres+" m",at,y+17,10,"#395b73");
    }
    const air=r.phase==="air",down=r.phase==="fall",tuck=r.phase==="ready"||r.phase==="ramp";
    const pitch=tuck?Math.atan((ramp(r.x+.1)-ramp(r.x))/.1):air?r.lean:Math.atan((slope(r.x+.1)-slope(r.x))/.1);
    const split=air?clamp(r.landing*4,0,1):r.phase==="landed"?1:0;
    ctx.save();ctx.translate(X(r.x),Y(r.y));ctx.rotate(pitch+(down?Math.min(1.1,r.slide*5):0));
    path([[-20+split*10,3],[17+split*10,1],[22+split*10,-2]],"#207989",3);
    path([[-23,0],[19,0],[24,-3]],"#de5750",3);
    const hip=tuck?[-8,-10]:[-6,-15+split*2], shoulder=tuck?[4,-17]:[8-split*10,-24];
    path([[split*9,0],[5+split*5,-8],hip],"#455671",5);
    path([[-2,-1],[4,-9],hip],"#182f49",5);
    path([hip,shoulder],"#c33c4a",9);
    path([[shoulder[0]-1,shoulder[1]],[-2,-16],[-13,-11+split*2]],"#f06964",4);
    dot(-13,-11+split*2,2.5,"#202d4a");
    const hx=shoulder[0]+4,hy=shoulder[1]-5;
    dot(hx,hy,5,"#fbdaba");dot(hx-1,hy-2,5,"#ec5659");
    path([[hx,hy-2],[hx+5,hy-2]],"#16384f",3);
    path([[hx-4,hy-5],[hx-10,hy-6+Math.sin(r.time*9)*2],[hx,hy-6]],"#f55d61");dot(hx-10,hy-6+Math.sin(r.time*9)*2,2,"#fff");
    ctx.restore();
    for(let i=0;i<35;i++)dot((i*97+800-r.time*(5+i%4))%660,(i*53+r.time*(8+i%6))%height,.7+i%2*.5,"#ffffffaa");
    ctx.fillStyle="#112337e8";ctx.fillRect(12,12,126,45);
    text("SANTAZIA   /   K110",20,26,10,"#efc68b");text(Math.round(r.v*3.6)+" km/h",20,48,20,"#fff5dc");
    if(air){
      ctx.fillStyle="#112337e8";ctx.fillRect(494,12,133,45);
      text("WIATR  "+Math.abs(r.gust).toFixed(1)+" m/s "+(r.gust>=0?"◀":"▶"),503,28,12,"#ebd3a6");
      text(Math.round(distanceAt(r.x))+" m",503,49,18,"#fff");
    }
  };
}
