precision highp float;
varying vec2 uv;
uniform sampler2D forest;
uniform sampler2D terrain;
uniform vec2 pixel;
uniform vec2 falls;
uniform vec2 hero;
uniform vec2 extent;
uniform float restored;
uniform float time;
uniform float sun;
uniform float topY;
uniform vec3 tint;
uniform vec3 key;
uniform float cave;
uniform float pierLine;
uniform float compression;

float heightAt(vec2 p){
  return dot(texture2D(terrain,p).rgb,vec3(.23,.66,.11));
}
void main(){
  vec2 p=uv*extent+vec2(0.,topY);
  vec3 bg=texture2D(forest,uv).rgb;
  float axis=sun-.52*p.y;
  float ray=(p.x-axis)/max(160.,p.y+240.);
  float spread=exp(-ray*ray*3.8);
  float veil=smoothstep(100.,453.,p.y);
  bg=mix(bg,tint,veil*.36);
  float depth=p.y-453.;
  if(depth>0.){
    float phase=.021*p.x+time;
    float wave=sin(depth*.39+phase)+.52*sin(depth*1.13-1.6*phase)+.29*sin(depth*2.7+.05*p.x-time*2.);
    float d=min(depth*.006,1.);
    vec2 sampleAt=vec2(uv.x,(453.-depth*1.28-topY)/extent.y);
    sampleAt+=vec2(5.2*wave,3.8*wave+1.5*sin(phase*3.))*d/extent;
    vec3 reflection=texture2D(forest,sampleAt).rgb;
    float mirrorY=pierLine-(p.y-pierLine)/compression;
    vec4 stone=texture2D(terrain,vec2(sampleAt.x,(mirrorY-topY+wave*d*7.)/extent.y));
    reflection=mix(reflection,stone.rgb+reflection*(1.-stone.a),.57*smoothstep(pierLine-3.,pierLine+2.,p.y));
    vec3 lake=mix(reflection,tint*.40,.29+.40*d);
    bg=mix(mix(bg,tint,veil*.36),lake,smoothstep(0.,14.,depth));
    float beam=(p.x-sun+235.)/(55.+depth*.98);
    float glint=smoothstep(1.05,1.76,wave)*exp(-beam*beam);
    bg+=key*(.04+.69*glint)*exp(-depth*.006);
  }else{
    float streak=.5+.24*sin(ray*36.+time*.43)+.13*cos(ray*97.)+.09*sin(ray*157.+time*.27);
    bg+=key*spread*streak*streak*.32*(1.-veil);
  }
  bg=mix(bg,tint,.39*exp(-abs(depth)*.046));
  // The cascade follows the suspended island at its own parallax speed.
  vec2 flow=p-falls;
  if(abs(flow.x)<70. && flow.y>0.){
    float w=8.+flow.y*.033;
    float stream=flow.x+sin(flow.y*.04-time*2.)*1.6;
    float streak=.5+.5*sin(stream*1.34+sin(flow.y*.085-time*9.));
    float foam=exp(-abs(depth)*.10-flow.x*flow.x*.0012);
    float fall=(1.-smoothstep(w*.48,w,abs(stream)))*smoothstep(0.,35.,flow.y);
    bg+=vec3(.39,.8,1.)*(fall*(.11+.18*streak)*(1.-smoothstep(-42.,0.,depth))+.31*foam);
  }
  bg=mix(vec3(dot(bg,vec3(.2126,.7152,.0722))),bg,restored);
  vec4 tile=texture2D(terrain,uv);
  if(tile.a>.005){
    // Screen-space relief from painted highlights. Work in premultiplied alpha.
    vec2 dx=vec2(pixel.x*1.6,0.);
    vec2 dy=vec2(0.,pixel.y*1.6);
    vec3 normal=normalize(vec3(heightAt(uv-dx)-heightAt(uv+dx),
      heightAt(uv-dy)-heightAt(uv+dy),.46));
    vec2 delta=hero-p;
    float falloff=exp(-dot(delta,delta)/9200.);
    float bounce=max(0.,dot(normal,normalize(vec3(delta,53.))));
    float relief=dot(normal,normalize(vec3(sun-p.x,-320.,220.)));
    float light=.89+.24*relief+.18*spread;
    tile.rgb*=light;
    tile.rgb+=tile.a*(vec3(.20,.93,1.)*falloff*bounce*.32+
       key*spread*max(0.,relief)*.105+cave*vec3(.09,.025,.14)*(.5+.5*sin(p.x*.035+time*2.)));
  }
  gl_FragColor=vec4(tile.rgb+bg*(1.-tile.a),1.);
}
