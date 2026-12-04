// Each row describes the visible formation. Dots leave a gap in the flock.
export const formations=[
  {name:"Pierwszy klucz",rows:["b...b","bb.bb",".bbb."],flight:"sweep"},
  {name:"Lukrowa eskorta",rows:["g.b.g",".bbb.","bb.bb"],flight:"ripple"},
  {name:"Lot nurkowy",rows:["s...s",".s.s.","bbgbb"],flight:"dive"},
  {name:"Grad lodowy",ice:16},
  {name:"Dzwonki alarmowe",rows:["t..t..t",".g.g.g.","bsbsbsb"],flight:"split"},
  {name:"Mistrz Cukierni",boss:"baker",hp:56},
  {name:"Eskadry odłamków",rows:["f.f.f.f",".s.g.s.","bb.t.bb"],flight:"split"},
  {name:"Zamieć nad lasem",ice:24},
  {name:"Karuzela",rows:["t..g..t",".fs.sf.","b.g.g.b"],flight:"orbit"},
  {name:"Na łeb, na szyję",rows:["sgs.sgs",".f.t.f.","s.bgb.s"],flight:"dive"},
  {name:"Gwardia koguta",rows:["gtgtgtg","f.s.s.f",".gg.gg."],flight:"orbit"},
  {name:"Nożyce zwiadowców",rows:["s..t..s",".gs.sg.","s.f.f.s"],flight:"pincer"},
  {name:"Boczny wiatr",ice:28,crosswind:58},
  {name:"Wahadło dzwonników",rows:["t..t..t",".g.f.g.","bsb.bsb"],flight:"pendulum"},
  {name:"Ostatnia eskorta",rows:["gts.stg",".f.g.f.","ss.t.ss",".g...g."],flight:"pincer"},
  {name:"Piernikowy Kogut",boss:"boss",hp:124},
];
export const types={
 b:["basic",1,50],g:["guard",4,120],s:["scout",2,90],
 t:["bell",4,150],f:["splitter",3,130],
};
export const mods=[
 {key:"magnet",name:"Magnes na prezenty",detail:"Paczki w pobliżu sań przyciąga pole magnetyczne."},
 {key:"spark",name:"Dłuższy rozbłysk",detail:"Złota gwiazdka przyspiesza ostrzał przez 6 sekund."},
 {key:"rapid",name:"Szybki zamek",detail:"Każda broń strzela o 20% częściej."},
 {key:"shield",name:"Lodowa tarcza",detail:"Blokuje pierwsze trafienie w każdej kolejnej fali."},
 {key:"engine",name:"Lekkie płozy",detail:"Sanie reagują na ruch o 30% szybciej."},
 {key:"heavy",name:"Gęsty śnieg",detail:"Każdy pocisk zadaje o 1 obrażenie więcej."},
 {key:"repair",name:"Zapas płóz",detail:"Odzyskujesz 2 życia. Możesz mieć do 5 żyć."},
];
export function choices(owned){
 const pool=mods.filter(m=>!owned.has(m.key));
 for(let i=pool.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];
 }
 return pool.slice(0,3);
}
