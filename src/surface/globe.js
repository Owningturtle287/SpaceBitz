// A metric tangent grid on a sphere. Re-centre with parallel transport before
// local GPU coordinates get large. Only angles and frame vectors stay global.
export const limit=(x,l,h)=>Math.max(l,Math.min(x,h));
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit=v=>{const d=Math.hypot(...v);return v.map(x=>x/d);};
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)&&Math.abs(dot(v,v)-1)<1e-8;
export function validWalk(a){
  if(!a||typeof a.id!=='string'||a.id.length>360||![a.x,a.z,a.yaw,a.pitch].every(Number.isFinite)||
     Math.hypot(a.x,a.z)>300||!vec(a.n)||!vec(a.e)||Math.abs(dot(a.n,a.e))>1e-8)return null;
  return {id:a.id,x:a.x,z:a.z,yaw:a.yaw%(2*Math.PI),pitch:limit(a.pitch,-1.3,1.3),first:!!a.first,n:a.n,e:a.e};
}
export function globe(diameter,{n=[1,0,0],e=[0,1,0]}={}){
  const radius=diameter*500;
  const s=n.map((_,i)=>n[(i+1)%3]*e[(i+2)%3]-n[(i+2)%3]*e[(i+1)%3]);
  function at(x,z){
    const d=Math.hypot(x,z),a=d/radius,c=Math.cos(a),t=d?Math.sin(a)/d:0;
    return n.map((v,i)=>v*c+(e[i]*x+s[i]*z)*t);
  }
  function rebase(x,z){
    const p=at(x,z),f=dot(p,e)/(1+dot(p,n));
    return {n:unit(p),e:unit(e.map((v,i)=>v-f*(p[i]+n[i])))};
  }
  function home(p=n){
    const v=[1-p[0]*p[0],-p[0]*p[1],-p[0]*p[2]];
    return {distance:radius*Math.atan2(Math.hypot(p[1],p[2]),p[0]),bearing:Math.atan2(dot(v,e),-dot(v,s))};
  }
  return {radius,area:4*Math.PI*radius**2,circumference:2*Math.PI*radius,at,rebase,home};
}
export function hash(x,y,z=0,seed=0){
  let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,1442695041)^seed;
  h=Math.imul(h^(h>>>13),1274126177);
  return ((h^(h>>>16))>>>0)/4294967296;
}
const mix=(a,b,t)=>a+(b-a)*t,fade=t=>t*t*(3-2*t);
const smooth=(l,h,x)=>fade(limit((x-l)/(h-l),0,1));
function noise(x,y,z,seed){
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),u=fade(x-i),v=fade(y-j);
  const row=(a,b)=>mix(hash(i,a,b,seed),hash(i+1,a,b,seed),u);
  return mix(mix(row(j,k),row(j+1,k),v),mix(row(j,k+1),row(j+1,k+1),v),fade(z-k))*2-1;
}
export function landscape(body,frame){
  const sphere=globe(body.diameter,frame),R=sphere.radius;
  const seed=Array.from(body.id).reduce((s,c)=>Math.imul(s^c.charCodeAt(0),16777619),2166136261);
  const green=body.type==='temperate',ice=body.type==='ice',dry=body.type==='desert';
  function column(x,z){
    const p=sphere.at(x+.5,z+.5),a=(p[0]-1)*R,b=p[1]*R,c=p[2]*R;
    const n=(s,i)=>noise(a/s,b/s,c/s,seed+i);
    const tag=hash(Math.round(a),Math.floor(b),Math.floor(c),seed);
    const d=Math.hypot(a,b,c);
    let high=n(1600,7)*17+n(90,4)*11+n(38,9)*7;
    if(green){
      const bank=Math.abs(b-12-5*Math.sin(c*.145));
      const valley=4-7*(1-smooth(2,9,bank))+smooth(16,43,d)*(10+7*Math.sin(b*.27+c*.12));
      high=mix(valley,high,smooth(36,85,d));
    }else high=6+high*.68;
    const level=Math.floor(mix(4.45,high+n(19,1)*5+n(7,2)*1.7+n(3,3)*.55+.45,smooth(6,18,d)));
    const cold=ice||green&&(Math.abs(p[2])>.78||level>16+n(9,8)*3);
    const tile=cold?(level<=0||ice&&tag<.17?4:5):dry?(level>10?2:3):
      green?(level<=1?3:level>13?2:level>8&&tag<.09?1:0):2;
    const water=green&&!cold&&level<0,h=cold?Math.max(0,level):level;
    return {h,tile,water,tree:tile===0&&d>13&&tag>.975,tag,ground:water?-.62:h};
  }
  return {body,sphere,column,air:green||dry};
}
