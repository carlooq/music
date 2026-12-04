// Painted once at double resolution; the game loop only composites the sprites.
function paint(width,height,draw) {
  const img=document.createElement("canvas");
  img.width=width*2; img.height=height*2;
  const c=img.getContext("2d"); c.scale(2,2); draw(c);
  return img;
}
function shape(c,path,fill,outline,width=1.5) {
  const p=new Path2D(path);
  if(fill){c.fillStyle=fill;c.fill(p);}
  if(outline){c.strokeStyle=outline;c.lineWidth=width;c.lineJoin="round";c.lineCap="round";c.stroke(p);}
}
function dot(c,x,y,r,color) {
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
}
function biscuit(kind) {
  return paint(48,52,c=>{
    const icing="#ffedc5", crust="#70351d";
    const g=c.createLinearGradient(0,5,0,49);
    g.addColorStop(0,"#ffca74");g.addColorStop(.5,"#d98d49");g.addColorStop(1,"#a55a32");
    shape(c,"M17 21 C8 11 15 3 24 3 C34 3 40 14 31 21 L40 19 C48 18 49 26 42 29 L33 32 L38 43 Q40 52 32 49 L24 40 L17 49 Q9 54 9 44 L15 32 L6 30 Q-2 26 3 21 Q6 18 17 21Z",g,crust,2);
    shape(c,"M3 25 Q7 22 8 28 M40 24 Q41 28 45 24 M12 44 L17 46 M31 45 L36 42",null,icing,2);
    dot(c,20,13,1.7,crust);dot(c,28,13,1.7,crust);
    shape(c,"M20 17 Q24 21 28 17",null,icing,1.5);
    const color=kind==="guard"?"#4ba592":kind==="scout"?"#9f68be":"#da4651";
    shape(c,"M14 21 Q23 24 33 20 L34 25 Q23 29 15 26Z",color);
    shape(c,"M28 25 L34 25 L37 33 L32 31Z",color);
    dot(c,24,31,2,icing);dot(c,23,36,1.7,icing);
    if(kind==="guard")shape(c,"M12 11 Q13 1 24 1 Q34 1 36 11 L30 9 L17 10Z","#408e80",icing);
    if(kind==="scout")shape(c,"M14 8 Q15 0 30 1 L35 0 L31 8Z","#9864ae",icing);
  });
}
export function invadersArt() {
  const boss=paint(96,90,c=>{
    shape(c,"M32 58 Q6 64 6 46 L15 47 Q0 32 8 29 L24 36 Q13 16 24 20 L40 36Z","#ae5133","#612d29",3);
    const g=c.createLinearGradient(25,20,66,79);g.addColorStop(0,"#ffce77");g.addColorStop(1,"#b35b30");
    shape(c,"M25 51 C29 36 45 44 49 27 Q51 14 65 14 Q83 16 80 37 C83 55 74 75 54 78 Q23 85 25 51Z",g,"#71391e",3);
    shape(c,"M47 48 Q37 40 34 52 Q36 68 56 65 Q44 62 47 48Z","#d18042","#fff0c3",2);
    shape(c,"M78 30 L93 36 L79 41Z","#ffcd4c","#84432b");
    shape(c,"M52 24 Q53 5 69 6 Q78 6 85 16 L92 17 L87 23 L77 19 L75 24Z","#c5434d","#742d35",2);
    shape(c,"M50 24 Q64 18 77 23",null,"#ffedcc",5);dot(c,90,20,4,"#fff4cd");
    dot(c,71,30,3.8,"#482b24");dot(c,72,29,1.2,"white");
    shape(c,"M68 26 L76 29 M43 77 L39 83 L31 84 M60 77 L61 83 L69 83",null,"#ffe4a0",3);
    shape(c,"M56 42 Q66 48 78 42",null,"#db4654",5);
  });
  const sleigh=paint(64,58,c=>{
    shape(c,"M31 2 L37 15 L39 29 L55 38 Q63 32 61 24 Q70 45 53 47 L12 47 Q-1 44 3 30 Q4 40 13 38 L25 28 L26 15Z","#b33749","#ffdb91",2);
    shape(c,"M21 33 L28 16 Q31 11 35 17 L40 33 L32 30Z","#67cfcb","#173f52",2);
    shape(c,"M8 48 Q32 54 56 48 M17 44 L16 50 M48 44 L49 50",null,"#fbd890",3);
    dot(c,17,39,2,"#fbd890");dot(c,47,39,2,"#fbd890");
  });
  const backdrop=paint(360,420,c=>{
    const g=c.createLinearGradient(0,0,80,420);g.addColorStop(0,"#101a37");g.addColorStop(.6,"#184050");g.addColorStop(1,"#345651");
    c.fillStyle=g;c.fillRect(0,0,360,420);
    const halo=c.createRadialGradient(284,63,12,284,63,62);halo.addColorStop(0,"#ffe4a541");halo.addColorStop(1,"#ffe4a500");c.fillStyle=halo;c.fillRect(216,0,144,135);
    dot(c,284,63,18,"#ffe5ab");dot(c,278,60,3,"#e8c994");dot(c,289,69,2,"#e8c994");
    for(let i=0;i<93;i++)dot(c,(137*i)%359,(i*i*13+7)%320,i%6===0?1.2:.6,"#e4f4e3aa");
    shape(c,"M0 316 L54 263 L83 281 L139 228 L204 297 L256 247 L360 305 V420 H0Z","#22434d");
    for(let layer=0;layer<2;layer++)for(let i=0;i<24;i++){
      const x=i*17-6,y=340+layer*49+12*Math.sin(i),h=22+(i*17)%40;
      c.save();c.translate(x,y);c.scale(h/36,h/36);
      shape(c,"M0 -36 L-8 -18 L-4 -19 L-13 -6 L-8 -8 L-17 4 L17 4 L8 -8 L13 -6 L4 -19 L8 -18Z",layer?"#142f37":"#1c3942");
      c.restore();
    }
  });
  const auroras=["#215b6f","#524577","#784358","#295b62","#494782","#7b5043"].map(tint=>paint(360,420,c=>{
    c.drawImage(backdrop,0,0,360,420);
    const haze=c.createRadialGradient(100,115,0,100,115,235);
    haze.addColorStop(0,tint+"b0");haze.addColorStop(1,tint+"00");
    c.fillStyle=haze;c.fillRect(0,0,360,420);
    for(let i=0;i<36;i++){
      const x=(i*89+12)%360,y=(i*i*17+10)%260;
      dot(c,x,y,1,"#e7e7fa");
      if(i%5===0)shape(c,"M"+(x-3)+" "+y+" h6 M"+x+" "+(y-3)+" v6",null,"#c4f1ef99",.8);
    }
  }));
  const bell=paint(44,46,c=>{
    shape(c,"M6 32 Q12 30 12 20 Q12 6 22 6 Q33 6 33 21 Q33 28 39 33 L38 37 L6 37Z","#e8ae4a","#86502c",2);
    shape(c,"M10 28 Q22 32 35 27 M8 34 L37 34",null,"#ffefb0",2);dot(c,22,39,4,"#ffc970");
    dot(c,18,19,2,"#443543");dot(c,26,19,2,"#443543");
    shape(c,"M21 7 Q8 -1 9 7 Q10 12 21 9 Q36 12 34 4 Q30 -1 21 7Z","#cd4455","#7a2d34");
  });
  const splitter=paint(42,44,c=>{
    shape(c,"M21 1 L27 12 L39 13 L33 24 L38 37 L24 34 L14 43 L11 29 L1 23 L13 16Z","#b96c44","#ffdfaf",2);
    shape(c,"M22 4 L17 16 L23 20 L17 29 L21 36",null,"#fff2c6",2);dot(c,14,20,2,"#452c30");dot(c,28,21,2,"#452c30");
  });
  const ice=paint(44,44,c=>{
    shape(c,"M3 16 L14 3 L33 5 L42 23 L27 41 L9 36Z","#6ab5cd","#d6faff",2);
    shape(c,"M3 16 L20 13 L33 5 L30 27 L27 41 L17 29Z","#a7dce4");
    shape(c,"M3 16 L20 13 L30 27 L42 23 M20 13 L17 29 L9 36",null,"#e3ffff",1.3);
  });
  const baker=paint(84,84,c=>{
    c.drawImage(biscuit("guard"),7,13,70,69);
    shape(c,"M18 22 Q7 9 21 7 Q25 -1 36 6 Q45 -3 53 5 Q66 0 70 11 Q75 20 61 24 L60 30 L23 30Z","#fff2d6","#b09781",2);
    shape(c,"M22 23 L61 23",null,"#d34454",3);
    shape(c,"M24 49 L59 49 L63 65 L21 65Z","#f2eadc","#876544",2);
  });
  const gift=paint(30,30,c=>{
    shape(c,"M3 11 H27 V27 H3Z","#c6314f","#ffe196",1.6);
    shape(c,"M1 9 H29 V14 H1Z","#eb5864","#ffdda1",1.5);
    shape(c,"M13 9 H17 V27 H13Z","#ffe39a");
    shape(c,"M15 9 Q0 7 6 3 Q11 0 15 9 Q21 -1 25 4 Q27 8 15 9Z","#f9ca71","#fff0bc",1.3);
  });
  return {auroras,bell,splitter,crumb:splitter,ice,baker,gift,basic:biscuit("basic"),guard:biscuit("guard"),scout:biscuit("scout"),boss,sleigh,backdrop};
}
