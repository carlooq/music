import {clamp, distanceAt, hill, ramp, slope} from "./jumpPhysics.js";

const height = 330;
export function createScene(canvas) {
  const ctx = canvas.getContext("2d");
  const width = Math.max(220, height*(canvas.clientWidth || 640)/(canvas.clientHeight || 330));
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
    const scale=7.8, anchor=width*.32, X=x=>anchor+(x-r.x)*scale, Y=y=>150+(y-r.y)*scale;
    const min=r.x-anchor/scale-2,max=r.x+(width-anchor)/scale+2;
    ctx.lineJoin="round";ctx.lineCap="round";
    const panorama=Math.max(880,width+200);
    ctx.drawImage(background,-(panorama-width)*.45-(r.x-hill.gate)*.35,0,panorama,height);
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
    const landing=air?clamp(r.landing*3.4,0,1):tuck?0:1;
    const flight=air?clamp(r.airTime*2.7,0,1):0;
    const extension=clamp(r.extension/.20,0,1);
    const pitch=tuck?Math.atan((ramp(r.x+.1)-ramp(r.x))/.1):air?r.pitch:Math.atan((slope(r.x+.1)-slope(r.x))/.1);
    // Each pose defines the knee, hip, shoulder and glove relative to the boot.
    // Blend joints individually so opening the hips doesn't rotate the skis.
    const tuckPose=[[7,-8],[-7,-11],[8,-16],[-13,-11]];
    const extended=[[4,-12],[4,-23],[15,-32],[-3,-24]];
    const glide=[[10,-7],[19,-13],[35,-17+7*r.lean],[16,-12+4*r.lean]];
    const telemark=[[8,-10],[-2,-20],[0,-34],[12,-24]];
    function blend(a,b,t){return a.map((v,i)=>[v[0]+(b[i][0]-v[0])*t,v[1]+(b[i][1]-v[1])*t]);}
    const launch=blend(tuckPose,extended,extension);
    const [knee,hip,shoulder,glove]=blend(blend(launch,glide,flight),telemark,landing);
    ctx.save();ctx.translate(X(r.x),Y(r.y));ctx.scale(1.33,1.33);
    ctx.rotate(pitch+(down?Math.min(1.4,r.slide*5):0));
    const spread=flight*(1-landing), split=landing*9;
    function ski(offset,angle,color){
      ctx.save();ctx.translate(offset,0);ctx.rotate(angle);
      path([[-27,0],[32,0],[38,-1],[41,-4]],color,2.4);
      path([[18,-.5],[27,-.5]],"#fff2d6",1.3);ctx.restore();
    }
    ski(-split,-.18*spread,"#1d677c");
    path([[-split,-2],[knee[0]-split,knee[1]+2],hip],"#45556b",4.8);
    ski(split,.055*spread,"#b83243");
    path([[split,-2],[knee[0]+split*.65,knee[1]],hip],"#202d49",5.2);
    path([[split-2,-2],[split+3,-2]],"#f9d27d",3.3);
    path([hip,shoulder],"#8c2238",8.6);
    path([hip,shoulder],"#ec4d53",6.8);
    const bib=[hip[0]*.35+shoulder[0]*.65,hip[1]*.35+shoulder[1]*.65];
    path([bib,shoulder],"#f6edd6",6.5);
    path([shoulder,[(shoulder[0]+glove[0])/2,(shoulder[1]+glove[1])/2+2],glove],"#a72438",3.4);
    dot(glove[0],glove[1],2,"#172b41");
    const hx=shoulder[0]+3.7,hy=shoulder[1]-3.4;
    dot(hx,hy,4.2,"#eab795");dot(hx-.7,hy-1.6,4.1,"#e6e9e9");
    path([[hx-3.5,hy-3],[hx,hy-4]],"#d33946",1.3);
    path([[hx,hy-2],[hx+4.1,hy-1]],"#173d58",2.5);
    ctx.restore();
    for(let i=0;i<35;i++)dot((i*97+800-r.time*(5+i%4))%(width+20),(i*53+r.time*(8+i%6))%height,.7+i%2*.5,"#ffffffaa");
    ctx.fillStyle="#112337e8";ctx.fillRect(8,12,105,45);
    text("SANTAZIA   /   K110",20,26,10,"#efc68b");text(Math.round(r.v*3.6)+" km/h",20,48,20,"#fff5dc");
    if(air){
      ctx.fillStyle="#112337e8";ctx.fillRect(width-105,12,99,45);
      text((r.gust>=0?"← ":"→ ")+Math.abs(r.gust).toFixed(1)+" m/s",width-99,28,13,"#ebd3a6");
      text(Math.round(distanceAt(r.x))+" m",width-101,49,18,"#fff");
    }
  };
}
