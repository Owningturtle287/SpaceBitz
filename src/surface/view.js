import {atlas,Mesh,chunk,SIZE,lander,astronaut} from './mesh.js';

const vertex=`
attribute vec3 pos,tint;
attribute vec2 uv;
attribute float sea;
uniform vec3 eye,origin;
uniform mat3 basis;
uniform vec2 lens;
uniform float turn;
varying vec2 tex;
varying vec3 color,point;
varying float wave;
void main(){
  float c=cos(turn),s=sin(turn);
  point=vec3(c*pos.x-s*pos.z,pos.y,s*pos.x+c*pos.z)+origin;
  vec3 p=basis*(point-eye);
  gl_Position=vec4(p.xy*lens,p.z*1.001-.12,p.z);
  tex=uv;color=tint;wave=sea;
}`;
const fragment=`
precision highp float;
varying vec2 tex;
varying vec3 color,point;
varying float wave;
uniform vec3 eye,mist,foot,pad;
uniform sampler2D tiles;
uniform float time,grid,range;
void main(){
  vec2 uv=tex;
  if(wave>.5)uv=vec2(.5,.25)+fract((point.xz+vec2(.11,.05)*time)*.5)*.248;
  vec3 c=texture2D(tiles,uv,-.45).rgb*color;
  if(wave>.5){
    c=mix(c,vec3(.11,.51,.65),.38);
    c+=.18*step(.89,sin(floor(point.z*9.)*.8+time+sin(floor(point.x*4.))))*vec3(.42,.85,.92);
  }
  float d=distance(point,eye);
  vec2 line=abs(fract(point.xz)-.5);
  if(grid>.5&&max(line.x,line.y)>.48&&d<15.)c=mix(c,vec3(.95,1.,1.),.3);
  vec3 a=point-pad,b=point-foot;
  if(abs(a.y)<.06&&length(a.xz)<2.38)c*=vec3(.57,.65,.72);
  if(abs(b.y)<.05&&length(b.xz)<.45)c*=vec3(.53,.58,.71);
  gl_FragColor=vec4(mix(c,mist,smoothstep(range*.30,range,d)),1.);
}`;
const skyVert=`attribute vec2 p; varying vec2 screen;
void main(){screen=p;gl_Position=vec4(p,0.,1.);}`;
const skyFrag=`precision highp float;
varying vec2 screen;
uniform mat3 basis;
uniform vec2 lens;
uniform vec3 mist;
uniform float time,air;
float hash(vec2 p){return fract(sin(dot(p,vec2(34.71,95.27)))*1527.32);}
void main(){
  vec3 dir=normalize(vec3(screen/lens,1.)*basis);
  vec3 sky=mix(mist,air>.5?vec3(.12,.47,.79):vec3(.025,.032,.12),smoothstep(-.02,.64,dir.y));
  vec3 sun=normalize(vec3(.53,.30,-1.));
  float sep=distance(dir,sun);
  sky+=vec3(.33,.24,.10)*exp(-sep*5.);
  if(sep<.076)sky=vec3(1.,.96,.72);
  if(air>.5&&dir.y>.025){
    vec2 p=dir.xz/(dir.y+.04)*3.;p.x+=time*.032;
    p=floor(p*12.)/12.;
    float field=sin(p.x*1.47)+sin(p.y*3.2)+sin(p.x*.68+p.y*1.7)+sin(p.x*4.1)*.31;
    if(field>1.)sky=mix(sky,field<1.45?vec3(1.,.86,.77):vec3(1.,.96,.87),.87*smoothstep(.03,.17,dir.y));
  }else if(air<.5){
    if(hash(floor(dir.xz*250.+dir.y*152.))>.997)sky+=vec3(.76);
    vec3 planet=normalize(vec3(-.43,.24,-1.));
    float r=distance(dir,planet);
    if(r<.145)sky=mix(vec3(.12,.37,.65),vec3(.39,.84,.87),step(.48,hash(floor(dir.xy*48.))))*(1.-r*2.);
  }
  gl_FragColor=vec4(sky,1.);
}`;
function gpu(gl){
  function program(v,f){
    const p=gl.createProgram();
    for(const [src,type] of [[v,gl.VERTEX_SHADER],[f,gl.FRAGMENT_SHADER]]){
      const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p,s);gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    const uniforms={};
    for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
      const key=gl.getActiveUniform(p,i).name;uniforms[key]=gl.getUniformLocation(p,key);
    }
    return {p,...uniforms};
  }
  const scene=program(vertex,fragment),sky=program(skyVert,skyFrag);
  const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,128,128,0,gl.RGBA,gl.UNSIGNED_BYTE,atlas());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  function upload({data}){
    const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
    return {buffer,count:data.length/9};
  }
  const skyBuffer=upload({data:[-1,-1,3,-1,-1,3]});
  const a=gl.getAttribLocation(sky.p,'p');
  const attrs=[['pos',3,0],['uv',2,3],['tint',3,5],['sea',1,8]].map(([k,n,i])=>[gl.getAttribLocation(scene.p,k),n,4*i]);
  function begin(cam){
    gl.viewport(0,0,gl.canvas.width,gl.canvas.height);
    gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);
    for(const s of [sky,scene]){
      gl.useProgram(s.p);gl.uniformMatrix3fv(s.basis,false,cam.basis);
      gl.uniform2fv(s.lens,cam.lens);gl.uniform3fv(s.mist,cam.mist);gl.uniform1f(s.time,cam.time);
      if(s===sky){
        gl.uniform1f(s.air,+cam.air);
        gl.bindBuffer(gl.ARRAY_BUFFER,skyBuffer.buffer);gl.enableVertexAttribArray(a);
        gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3);gl.disableVertexAttribArray(a);
      }
    }
    gl.enable(gl.DEPTH_TEST);
    for(const k of ['eye','foot','pad'])gl.uniform3fv(scene[k],cam[k]);
    gl.uniform1f(scene.grid,+cam.grid);gl.uniform1f(scene.range,cam.range);
  }
  function draw({buffer,count},origin=[0,0,0],angle=0){
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    for(const [id,n,offset] of attrs){gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,n,gl.FLOAT,false,36,offset);}
    gl.uniform3fv(scene.origin,origin);gl.uniform1f(scene.turn,angle);
    gl.drawArrays(gl.TRIANGLES,0,count);
  }
  return {upload,begin,draw,end(){},drop:m=>gl.deleteBuffer(m.buffer)};
}
// Project the same geometry with a short draw distance on devices without WebGL.
function software(canvas){
  const ctx=canvas.getContext('2d'),texture=atlas(),faces=[];
  let cam;
  function begin(c){
    cam=c;faces.length=0;
    const g=ctx.createLinearGradient(0,0,0,canvas.height);
    g.addColorStop(0,c.air?'#499cdf':'#141732');g.addColorStop(.62,c.air?'#ffebca':'#645b85');
    ctx.fillStyle=g;ctx.fillRect(0,0,canvas.width,canvas.height);
  }
  function draw({data},origin=[0,0,0],angle=0){
    const {eye,basis:m,lens,range,mist}=cam,c=Math.cos(angle),s=Math.sin(angle);
    for(let i=0;i<data.length;i+=54){
      const poly=[];let depth=0;
      for(const j of [i,i+9,i+18,i+45]){
        const x=data[j]*c-data[j+2]*s+origin[0]-eye[0],y=data[j+1]+origin[1]-eye[1],z=data[j]*s+data[j+2]*c+origin[2]-eye[2];
        const d=m[2]*x+m[5]*y+m[8]*z;if(d<.085||d>range+2)break;
        depth+=d/4;
        poly.push((1+(m[0]*x+m[3]*y+m[6]*z)*lens[0]/d)*canvas.width/2,(1-(m[1]*x+m[4]*y+m[7]*z)*lens[1]/d)*canvas.height/2);
      }
      if(poly.length<8)continue;
      const k=4*(Math.floor(data[i+3]*128+12)+128*Math.floor(data[i+4]*128-12));
      const fog=Math.max(0,Math.min(1,(depth-6)/(range-6)));
      const rgb=[0,1,2].map(j=>Math.round(texture[k+j]*data[i+5+j]*(1-fog)+mist[j]*255*fog));
      faces.push({depth,poly,color:'rgb('+rgb.join(',')+')'});
    }
  }
  function end(){
    faces.sort((a,b)=>b.depth-a.depth);
    for(const {poly:p,color} of faces){
      ctx.beginPath();ctx.moveTo(p[0],p[1]);for(let i=2;i<8;i+=2)ctx.lineTo(p[i],p[i+1]);
      ctx.closePath();ctx.fillStyle=ctx.strokeStyle=color;ctx.lineWidth=.8;ctx.stroke();ctx.fill();
    }
  }
  return {begin,draw,end,upload:m=>m,drop(){}};
}
export function makeView(canvas){
  const gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'});
  const renderer=gl?gpu(gl):software(canvas);
  canvas.dataset.renderer=gl?'WebGL':'CPU';
  const trunks=new Map();
  function canopy(world,x,y,z){
    const u=Math.floor(x),v=Math.floor(z),key=u+','+v;
    if(!trunks.has(key)){
      const near=[];
      for(let i=u-2;i<=u+2;i++)for(let j=v-2;j<=v+2;j++){
        const b=world.column(i,j);
        if(b.tree)near.push([i+.5,b.h,j+.5]);
      }
      if(trunks.size>128)trunks.clear();
      trunks.set(key,near);
    }
    return trunks.get(key).some(([a,h,b])=>Math.abs(x-a)<2.3&&Math.abs(z-b)<2.3&&y>h+1.22&&y<h+5.6);
  }
  const ship=renderer.upload(lander()),walk=[0,.55,1,.55,0,-.55,-1,-.55].map(k=>renderer.upload(astronaut(k)));
  const gem=new Mesh();gem.box(0,0,0,.24,.5,.24,0x22c7b8);gem.box(0,.45,0,.16,.17,.16,0xb3ffed);gem.box(.18,0,0,.13,.26,.13,0x5aaeea);
  const mineral=renderer.upload(gem),cache=new Map();
  let lastWorld;
  function clear(){trunks.clear();for(const tile of cache.values())renderer.drop(tile.mesh);cache.clear();}
  function render(world,actor,pad,samples,settings,time,w,h){
    if(world!==lastWorld){clear();lastWorld=world;}
    const {x,y,z,yaw,pitch,first}=actor;
    const scale=Math.min(settings.resolution==='1'?1:devicePixelRatio||1,Math.sqrt((gl?2100000:520000)/(w*h)),2);
    if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
      canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
    }
    const c=Math.cos(yaw),s=Math.sin(yaw),f=Math.cos(pitch),t=Math.sin(pitch);
    const eye=[x,y+(first?1.61:1.42),z];
    if(!first)for(let d=.2;d<=5;d+=.2){
      const a=x-d*s*f,b=z+d*c*f,k=y+1.42+d*t,cell=world.column(Math.floor(a),Math.floor(b));
      if(k<Math.max(cell.h+.25,cell.water?.22:-Infinity)||cell.tree&&k<cell.h+4.5||canopy(world,a,k,b)||
        Math.abs(a-pad[0])<1.9&&Math.abs(b-pad[2])<1.72&&k<pad[1]+4.4)break;
      eye[0]=a;eye[1]=k;eye[2]=b;
    }
    const air=world.air,range=gl?48:17;
    const cam={eye,basis:[c,s*t,s*f,0,f,-t,s,-c*t,-c*f],lens:[1.6*h/w,1.6],mist:air?[1,.875,.747]:[.47,.44,.59],air,time,range,foot:[x,actor.floor,z],pad,grid:settings.showGrid};
    renderer.begin(cam);
    const n=gl?4:2,ix=Math.floor(eye[0]/SIZE),iz=Math.floor(eye[2]/SIZE);
    for(const [key,a] of cache)if(Math.abs(a.i-ix)>n||Math.abs(a.j-iz)>n){renderer.drop(a.mesh);cache.delete(key);}
    const queue=[];
    for(let i=ix-n;i<=ix+n;i++)for(let j=iz-n;j<=iz+n;j++){
      const dx=(i+.5)*SIZE-eye[0],dz=(j+.5)*SIZE-eye[2],d=Math.hypot(dx,dz);
      if(d>range+9||((dx*s-dz*c)<-10&&f>.6))continue;
      queue.push({i,j,d});
    }
    queue.sort((a,b)=>a.d-b.d);
    let budget=cache.size?4:18;
    for(const {i,j,d} of queue){
      const key=i+','+j;
      if(!cache.has(key)){
        if(budget--<=0&&d>18)continue;
        cache.set(key,{i,j,mesh:renderer.upload(chunk(world,i,j))});
      }
      renderer.draw(cache.get(key).mesh);
    }
    if(Math.hypot(x-pad[0],z-pad[2])<range+5)renderer.draw(ship,pad);
    for(const p of samples)renderer.draw(mineral,[p.x,p.h+.14+Math.sin(time*2)*.08,p.z],time);
    if(!first&&Math.hypot(eye[0]-x,eye[2]-z)>.6)renderer.draw(walk[Math.floor(actor.step)%8],[x,y,z],yaw);
    renderer.end();
  }
  return {render,clear,cache};
}
