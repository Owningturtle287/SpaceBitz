import {hash} from './globe.js';
// 32 px hand-palette material tiles. The eighth is the turf / soil edge.
export const palette=['62934d 78aa55 8dbd5b a1ca62 c6da7a','794a3e 915640 a96a4a bd8256 d59764','585774 74738c 88899f a7a5b4 c3c1c3','c88859 daa269 edbf80 f9d796 ffecbc','4b99c6 75bce0 91d8eb bcf0f4 f2ffff','95b7d9 c0d7eb e4eff5 f4faff ffffff','217aa2 298fb3 39aabf 5cc9cd b6fff2'].map(row=>row.split(' ').map(s=>parseInt(s,16)));
export function atlas(){
  const pixels=new Uint8Array(128*128*4);
  for(let t=0;t<16;t++)for(let y=0;y<32;y++)for(let x=0;x<32;x++){
    const pick=(a,b,i=0)=>hash(a,b,i,t+11);
    const fringe=6+Math.floor(pick(x>>2,0)*5)+Math.floor(pick(x>>1,1)*3);
    const kind=t===7?+(y>=fringe):t;
    const fleck=pick(x,y,2),patch=pick(x>>2,y>>2,3),grain=pick(x>>1,y>>1,4);
    let shade=Math.round(1.1+patch*1.15+grain*.68+(fleck-.5)*1.3);
    if(kind===0&&pick(x>>1,y>>2,6)>.88)shade=y%4===3?1:3+x%2;
    if(kind===1&&grain<.12)shade=y%2?0:3;
    if(t===7&&Math.abs(y-fringe)<2)shade=0;
    if(kind===2){
      const seam=(y+Math.floor(pick(x>>3,y>>3)*3))%8;
      if(seam<2)shade=1+seam*2;
      if(fleck<.04)shade=0;
    }
    if(kind===3)shade=2+Number((y+Math.floor(Math.sin(x*Math.PI/8)*1.4))%8===0)+(fleck>.94?1:fleck<.09?-1:0);
    if(kind===4&&((x+y)%16<=1||((x+y)%16<6&&patch>.6)))shade=3+Number(fleck>.6);
    if(kind===5)shade=fleck<.024?4:grain<.2?1:patch<.42?2:3;
    if(kind===6)shade=pick(x>>3,y,8)>.94?4:patch>.5?2:1;
    const color=kind>=8?0xffffff:palette[kind][shade],i=((t>>2)*32*128+(t%4)*32+y*128+x)*4;
    pixels.set([color>>16,(color>>8)&255,color&255,255],i);
  }
  return pixels;
}
export const SIZE=12;
export class Mesh{
  data=[];
  face(p,q,r,s,t,color=0xffffff,light=1){
    const u=(t%4)*.25+.002,v=(t>>2)*.25+.002;
    const red=(color>>16)*light/255,green=(color>>8&255)*light/255,blue=(color&255)*light/255;
    const vert=(a,x,y)=>this.data.push(a[0],a[1],a[2],u+x*.246,v+y*.246,red,green,blue,+(t===6));
    vert(p,0,1);vert(q,1,1);vert(r,1,0);vert(p,0,1);vert(r,1,0);vert(s,0,0);
  }
  box(x,y,z,w,h,d,c){
    const a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2,k=y+h;
    const A=[a,y,r],B=[b,y,r],C=[b,y,l],D=[a,y,l],E=[a,k,r],F=[b,k,r],G=[b,k,l],H=[a,k,l];
    this.face(E,F,G,H,8,c);this.face(A,D,C,B,8,c,.48);
    this.face(A,B,F,E,8,c,.88);this.face(B,C,G,F,8,c,.69);
    this.face(C,D,H,G,8,c,.63);this.face(D,A,E,H,8,c,.94);
  }
}
export function chunk(world,cx,cz){
  const m=new Mesh(),map=[],x0=cx*SIZE,z0=cz*SIZE;
  for(let i=-1;i<=SIZE;i++){
    map[i]=[];
    for(let j=-1;j<=SIZE;j++)map[i][j]=world.column(x0+i,z0+j);
  }
  const dirs=[[0,1,.85],[1,0,.68],[0,-1,.61],[-1,0,.94]];
  const tint=world.body.type==='desert'?0xffb58c:world.body.type==='rock'?0xe0daed:0xffffff;
  for(let i=0;i<SIZE;i++)for(let j=0;j<SIZE;j++){
    const x=x0+i,z=z0+j,{h,tile,tag,tree,water}=map[i][j],alt=water?0:h;
    let light=.947+tag*.085;
    for(const [dx,dz,f] of dirs){
      const next=map[i+dx][j+dz];
      if(next.h>h||next.tree)light-=.087;
      if(water)continue;
      for(let y=h;y>(next.water?0:next.h);y--){
        const a=x+.5+dx/2,b=z+.5+dz/2,u=a-dz/2,v=a+dz/2,l=b+dx/2,r=b-dx/2;
        const side=y===h?(tile===0?7:tile):h-y<3&&tile===0?1:2;
        m.face([u,y-1,l],[v,y-1,r],[v,y,r],[u,y,l],side,tint,f);
      }
    }
    m.face([x,alt,z+1],[x+1,alt,z+1],[x+1,alt,z],[x,alt,z],water?6:tile,tint,light);
    if(tree){
      const pink=tag>.995,leaves=pink?[0xb95f70,0xe88486,0xf8ac9f,0xffc8ac]:[0x28575a,0x337462,0x489269,0x7eb469];
      m.box(x+.5,h,z+.5,.55,3,.55,0x965443);
      for(let k=0;k<4;k++){
        const w=(pink?[2.8,4,3,1.6]:[3.6,2.8,1.9,.95])[k];
        m.box(x+.5,h+1.5+k*.92,z+.5,w,1,w,leaves[k]);
        m.box(x+.5,h+1.6+k*.92,z+.5,w+.35,.62,w*.57,leaves[k]);
      }
    }else if(tile===0&&tag<.145&&Math.hypot(x,z)>2){
      const a=x+.25+hash(x,2,z)*.5,b=z+.25+hash(x,1,z)*.5;
      if(tag<.048){
        m.box(a,h,b,.055,.28,.055,0x42754a);
        m.box(a,h+.23,b,.21,.12,.2,tag<.016?0xff8266:tag<.03?0xffdd6a:0xfff4d7);
        m.box(a,h+.35,b,.08,.035,.08,0xf68c3a);
      }else{
        m.box(a,h,b,.09,.18,.11,0x75a447);m.box(a+.11,h,b,.105,.28,.09,0x99b949);
      }
    }else if(tile===2&&tag<.055)m.box(x+.55,h,z+.5,.42,.24,.3,0x9c96a7);
  }
  return m;
}
export function lander(){
  const m=new Mesh(),b=(...args)=>m.box(...args);
  const trim=0x254058,hull=0xffedd2,red=0xe56540,blue=0x48c9d7;
  b(0,.28,0,1.45,.52,1.45,trim);b(0,.74,0,2.7,.42,2.6,trim);
  b(0,1.16,0,2.92,1.32,2.76,hull);b(0,1.36,0,2.97,.21,2.81,red);
  b(0,2.48,0,2.64,.24,2.6,red);b(0,2.72,0,2.35,1.12,2.34,hull);
  b(0,2.94,0,2.38,.74,2.38,trim);
  b(0,3.84,0,1.97,.29,2,hull);b(0,4.13,0,1.28,.23,1.34,red);
  b(-.42,4.3,0,.08,.89,.08,trim);b(-.42,5.16,0,.18,.19,.18,0xffb442);
  for(const k of [-1,1]){
    for(const q of [-1,1]){
      b(k*1.55,1.05,q*1.22,.58,1.04,.65,red);b(k*1.81,.09,q*1.48,.23,1.21,.24,trim);
      b(k*1.81,0,q*1.48,.78,.19,.64,trim);b(k*1.81,.16,q*1.48,.56,.14,.48,hull);
      b(k*1.55,2.06,q*1.22,.49,.25,.56,hull);
      b(k*.53,3.03,q*1.197,.88,.53,.04,blue);b(k*1.197,3.03,q*.53,.04,.53,.88,blue);
      b(k*.53,3.44,q*1.23,.83,.09,.035,0xb5ffff);
    }
    b(k*.47,.14,1.65,.068,1.26,.07,trim);b(k*1.08,2,1.4,.26,.16,.12,0xffce58);
  }
  b(0,1.14,1.4,1.1,1.28,.12,trim);b(0,1.22,1.47,.92,1.12,.09,0x7593a2);
  b(0,1.85,1.54,.57,.35,.08,0x153247);b(0,1.91,1.59,.44,.24,.05,blue);
  for(let j=0;j<5;j++)b(0,.16+j*.24,1.65,1,.075,.16,hull);
  return m;
}
export function astronaut(step){
  const m=new Mesh(),b=(...args)=>m.box(...args),cream=0xffeed4,orange=0xed7643,navy=0x253751;
  for(const s of [-1,1]){
    const dz=s*step*.19,dy=Math.max(0,-dz*.5);
    b(.145*s,dy,dz,.24,.22,.34,navy);b(.145*s,.2+dy,dz,.23,.39,.26,cream);
    b(.365*s,.7,-dz,.19,.42,.31,cream);b(.365*s,.94,-dz,.21,.18,.33,orange);
    b(.365*s,.59,-dz,.19,.16,.25,navy);
  }
  b(0,.54,0,.56,.65,.38,cream);b(0,.57,0,.59,.12,.41,navy);
  b(0,.69,.263,.45,.47,.22,0x536981);b(0,.85,.375,.36,.23,.05,orange);
  b(0,.91,.41,.2,.068,.04,0xffd89e);b(0,1.14,0,.54,.12,.48,orange);
  b(0,1.26,0,.66,.5,.58,cream);b(0,1.76,0,.51,.072,.47,cream);
  b(0,1.38,-.26,.59,.28,.14,navy);b(0,1.55,-.34,.42,.065,.025,0x74ebed);
  b(0,1.32,.3,.21,.093,.03,0x406278);
  for(const k of [-1,1])b(k*.333,1.35,0,.09,.27,.23,orange);
  return m;
}
