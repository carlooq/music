const gold="#ffda77", snow="#efffff";
export function paint(c,s){
  function box(x,y,w,h,color,r=0){
    c.fillStyle=color;
    if(!r)return c.fillRect(x,y,w,h);
    c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  }
  function dot(x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  function triangle(x,y,w,h,color){
    c.fillStyle=color;c.beginPath();c.moveTo(x,y);
    c.lineTo(x-w,y+h);c.lineTo(x+w,y+h);c.fill();
  }
  function label(text,x,y,color,size){
    c.textAlign="center";c.font="900 "+size+"px system-ui";
    c.fillStyle=color;c.fillText(text,x,y);
  }
  const sky=c.createLinearGradient(0,0,100,464);
  sky.addColorStop(0,"#101435");sky.addColorStop(.58,"#31518a");sky.addColorStop(1,"#32979f");
  box(0,0,360,464,sky);
  dot(267,77,52,"#fff8e116");dot(267,77,40,"#fff8e124");dot(267,77,31,"#fff1c8");
  for(let i=0;i<84;i++){
    dot(i*137%360,(i*i*11+s.time*(9+i%9)+s.base*.22)%464,.65+i%3*.46,"#ffffffb0");
  }
  for(let i=0;i<14;i++){
    const x=i*29-10,y=217+i*47%85;
    for(let k=0;k<4;k++)triangle(x,y+k*39,24+k*6,110,i%2?"#1b436b":"#123056");
  }
  for(const x of [0,349]){
    box(x,0,11,464,"#171833");
    for(let i=-1;i<13;i++){
      const y=i*39+s.base%39;
      box(x,y,11,36,"#494670",3);box(x+3,y+4,5,25,"#696797",2);
    }
  }
  for(const {x,w,y,n} of s.platforms){
    const top=395+s.base-y, bell=n%10===0;
    if(top<-22||top>464)continue;
    box(x,top,w,17,"#091735",6);
    box(x,top,w,13,bell?"#b52e4b":"#137eac",5);
    box(x,top,w,7,bell?gold:"#94ebff",4);
    box(x,top,w,4,snow,4);
    for(let j=12;j<w-8;j+=15)dot(x+j,top+10,1.8,[gold,"#fff","#ff819e"][j%4%3]);
    if(n){
      box(x+w/2-14,top+2,28,16,bell?"#861537":"#123960",5);
      label(n,x+w/2,top+14,bell?gold:snow,11);
      if(bell){
        const bx=x+w/2;
        dot(bx,top-5,3,gold);dot(bx,top-15,7,gold);
        box(bx-7,top-15,14,9,gold);box(bx-10,top-9,20,3,"#ffaf40",1);
        dot(bx,top-22,2,gold);
      }
    }
  }
  // Elf with swinging boots and a trailing scarf.
  const x=s.x,y=395+s.base-s.y;
  c.save();c.translate(x,y);c.scale(s.face,1);
  const step=s.floor===null?4:Math.sin(s.time*24)*Math.abs(s.vx)/80;
  box(-10,-6-step,9,6,"#391c38",3);box(2,-6+step,9,6,"#391c38",3);
  box(-10,-22,19,17,"#16d5a5",5);box(-10,-11,19,4,"#24304b");box(-2,-11,5,4,gold);
  box(-23,-24+Math.sin(s.time*12)*2,20,5,"#f73854",2);
  box(-10,-34,22,15,"#ffce99",6);dot(6,-26,2,"#24213e");dot(0,-23,2,"#ff8874");
  box(-11,-22,21,5,"#ff4357",3);
  triangle(-4,-47,13,16,"#ee244b");dot(-5,-46,4,snow);
  box(-13,-35,26,6,snow,3);c.restore();
  if(s.flash){
    const f=s.flash,t=s.time-f.time;
    if(t<.68){
      const fy=395+s.base-f.y;
      c.save();c.globalAlpha=1-t/.68;
      for(let i=0;i<10;i++)dot(f.x+Math.sin(i*2.4)*53*t,fy-12-(45+i*9)*t+80*t*t,2,i%2?snow:gold);
      label("+"+f.award,Math.max(28,Math.min(f.x,332)),fy-54-t*40,gold,18);
      c.restore();
    }
  }
  if(s.timer){
    box(95,12,170,32,"#151636eb",12);
    label("SERIA ×"+s.combo,180,32,gold,15);
    box(106,39,148*s.timer/2.45,3,gold);
  }
  box(0,456,360,8,"#ff4267");
  for(let i=0;i<18;i++)triangle(10+i*20,444,10,14,"#ff8095");
}
