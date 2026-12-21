import {limit,landscape,validWalk} from './globe.js';
import {makeView} from './view.js';
import {SURFACE_UNIT} from '../core/scale.js';
import {collectSample} from '../universe/exploration.js';

export function surfaceMode({state,settings,$,findBody,launch,notify,persist,gamePoint,activePlatform,binding=k=>k}){
  const screen=document.createElement('canvas');
  screen.id='voxel';screen.setAttribute('aria-label','Explore in 3D. Drag to look around.');
  $('sky').after(screen);
  const hud=document.createElement('section');
  hud.id='walkHud';
  hud.innerHTML=`<button id="sight" title="Change camera (V)">VIEW</button>
    <button id="beacon" title="Face the lander"><span>➤</span><b></b></button>
    <div id="aim">+</div><div id="walkHelp"></div>
    <button id="footAction"></button>
    <button id="jump">↑<small>JUMP</small></button>`;
  $('app').append(hud);
  let view,world,a,save,pad,sites=[],sample,look,jump=false,sprint=false,near=false,helpUntil=0;
  const playing=()=>state.scene==='surface'&&state.save&&!state.landscapeBlocked&&!state.journalOpen&&!state.saveConflict&&!state.exiting&&!$('modal').classList.contains('visible');
  function reset(){
    look=null;jump=false;sprint=false;
    if(document.pointerLockElement===screen)document.exitPointerLock();
  }
  function clear(){reset();world=null;view?.clear();}
  function align(){
    world=landscape(findBody(save.landed),a);
    const home=world.sphere.home();
    pad=[Math.sin(home.bearing)*home.distance,4,-Math.cos(home.bearing)*home.distance];
    sites=[];
    if(home.distance<160){
      for(let i=0;i<12;i++){
        const t=i*2.4+.84,r=5+i*2.45;
        const x=pad[0]+Math.sin(t)*r,z=pad[2]-Math.cos(t)*r;
        const cell=world.column(Math.floor(x),Math.floor(z));
        if(!cell.tree)sites.push({id:save.landed+':sample'+i,x,z,h:cell.water?0:cell.h});
      }
    }
  }
  function start(){
    save=state.save;
    const last=validWalk(save.walk);
    a=last?.id===save.landed?last:{id:save.landed,n:[1,0,0],e:[0,1,0],x:2.8,z:5.1,yaw:.06,pitch:.19,first:false};
    Object.assign(a,{vy:0,step:0});align();
    a.y=a.floor=world.column(Math.floor(a.x),Math.floor(a.z)).ground;
    helpUntil=performance.now()+7000;
    sync();
  }
  function ensure(){
    if(!world||state.save!==save||world.body.id!==state.save.landed)start();
  }
  function sync(){
    const p=world.sphere.at(a.x,a.z),R=world.sphere.radius;
    a.east=Math.atan2(p[1],p[0])*R;a.south=Math.asin(limit(p[2],-1,1))*R;
    save.surface={x:a.east*SURFACE_UNIT,y:a.south*SURFACE_UNIT};
    save.walk=validWalk(a);
    const home=world.sphere.home(p);
    near=home.distance<6.5;
    sample=sites.find(q=>!save.discoveries.includes(q.id)&&Math.hypot(a.x-q.x,a.z-q.z)<2.25);
    a.bearing=home.bearing;a.distance=home.distance;
  }
  function status(){
    const touch=activePlatform()==='touch';
    document.body.dataset.walkInput=touch?'touch':'desktop';
    $('sight').textContent=a.first?'3RD PERSON':'1ST PERSON';
    $('aim').hidden=!a.first;
    $('beacon').firstChild.style.transform='rotate('+(a.bearing-a.yaw-Math.PI/2)+'rad)';
    $('beacon').lastChild.textContent='SHIP  '+(a.distance<1000?Math.round(a.distance)+' m':(a.distance/1000).toFixed(1)+' km');
    const label=sample?'COLLECT':near?'LAUNCH':'';
    $('footAction').hidden=!label;
    $('footAction').textContent=(touch?'':binding('e').toUpperCase()+'  ')+label;
    $('walkHelp').hidden=performance.now()>helpUntil||state.terminalExpanded;
    $('walkHelp').textContent=touch?'Drag to look  •  Push stick to run':['w','a','s','d'].map(binding).join('').toUpperCase()+'  Move   Shift  Run   '+(binding(' ')===' '?'Space':binding(' ').toUpperCase())+'  Jump   '+binding('v').toUpperCase()+'  View   Click  Look';
    if(settings.showCoords)$('coordsReadout').textContent='X '+Math.round(a.east)+'  Z '+Math.round(a.south)+'\nY '+Math.floor(a.y)+' m';
  }
  function use(){
    if(!playing())return;
    ensure();sync();
    if(sample){
      collectSample(save,sample,world.body.name);notify('Sample secured · added to logbook',{log:false});
      persist();sync();status();
    }else if(near){reset();launch();}
    else {a.yaw=a.bearing;notify('Facing the lander · '+Math.round(a.distance)+' m');}
  }
  function step(dt){
    ensure();
    const down=(k,l)=>Number(state.keys.has(k)||state.keys.has(l));
    const right=down('d','ArrowRight')-down('a','ArrowLeft')+state.joy.x;
    const back=down('s','ArrowDown')-down('w','ArrowUp')+state.joy.y;
    const mag=Math.hypot(right,back),r=Math.cos(a.yaw),s=Math.sin(a.yaw);
    const run=sprint||Math.hypot(state.joy.x,state.joy.y)>.92;
    const sec=Math.min(100,dt)/1000,count=Math.ceil(sec*90);
    for(let i=0;i<count;i++){
      const delta=sec/count,cell=world.column(Math.floor(a.x),Math.floor(a.z));
      const stride=delta*(cell.water?2.6:run?6.3:4.2)/Math.max(1,mag);
      if(jump&&a.y<=a.floor+.001)a.vy=7.65;
      a.vy-=21*delta;a.y+=a.vy*delta;
      function move(x,z){
        if(Math.abs(x-pad[0])<2.06&&Math.abs(z-pad[2])<1.91)return;
        const b=world.column(Math.floor(x),Math.floor(z));
        if(b.tree||b.ground>Math.max(a.floor,a.y)+1.001)return;
        a.x=x;a.z=z;
      }
      if(mag>.07){
        move(a.x+(r*right-s*back)*stride,a.z);
        move(a.x,a.z+(s*right+r*back)*stride);
      }
      a.floor=world.column(Math.floor(a.x),Math.floor(a.z)).ground;
      if(a.y<=a.floor){a.y=a.floor;a.vy=0;}
      a.step=mag>.07&&!settings.reducedMotion?a.step+stride*mag*3:0;
    }
    jump=false;
    if(Math.hypot(a.x,a.z)>256){
      Object.assign(a,world.sphere.rebase(a.x,a.z),{x:0,z:0});align();
    }
    sync();
  }
  function render(now){
    ensure();
    if(!view)view=makeView(screen);
    view.render(world,a,pad,sites.filter(q=>!save.discoveries.includes(q.id)),settings,settings.reducedMotion?0:now*.001,state.width,state.height);
  }
  function camera(){
    if(!playing())return;ensure();a.first=!a.first;a.pitch=a.first?-.06:.19;sync();status();
  }
  screen.addEventListener('webglcontextlost',e=>e.preventDefault());
  screen.addEventListener('webglcontextrestored',()=>{view=null;});
  function rotate(dx,dy){
    if(!playing()||!a)return;
    a.yaw+=dx;a.pitch=limit(a.pitch+dy,a.first?-1.3:-.36,1.3);
    sync();
  }
  screen.onpointerdown=e=>{
    if(!playing()||look||e.button!==0)return;
    if(document.pointerLockElement===screen)return;
    look={id:e.pointerId,...gamePoint(e)};
    // Locked mouse events and explicit pointer capture are mutually exclusive.
    if(e.pointerType==='mouse'&&activePlatform()==='desktop'&&screen.requestPointerLock){
      screen.requestPointerLock()?.catch(()=>{});return;
    }
    screen.setPointerCapture(e.pointerId);
  };
  document.addEventListener('pointerlockchange',()=>{look=null;});
  document.addEventListener('mousemove',e=>{if(document.pointerLockElement===screen)rotate(e.movementX*.0027,e.movementY*.0027);});
  screen.onpointermove=e=>{
    if(look?.id!==e.pointerId||document.pointerLockElement===screen)return;
    const p=gamePoint(e),factor=2.8/state.height;
    rotate((p.x-look.x)*factor,(p.y-look.y)*factor);Object.assign(look,p);
  };
  screen.onlostpointercapture=screen.onpointercancel=screen.onpointerup=e=>{if(e.pointerId===look?.id)look=null;};
  screen.oncontextmenu=e=>e.preventDefault();
  $('footAction').onclick=use;
  $('sight').onclick=camera;
  $('beacon').onclick=()=>{if(playing()){a.yaw=a.bearing;a.pitch=.24;}};
  $('jump').onpointerdown=e=>{if(playing()){e.preventDefault();jump=true;}};
  $('jump').onclick=e=>{if(!e.detail)jump=true;};
  window.addEventListener('keydown',e=>{
    if(!playing()||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.target.closest?.('input,textarea,select,[contenteditable]'))return;
    if(['ShiftLeft','ShiftRight'].includes(e.code)){sprint=true;return;}
    const action=['v','e',' '].find(code=>binding(code)===e.key.toLowerCase());
    if(action||e.code==='F5'){
      if(action===' '&&state.tabFocus&&e.target.matches('button'))return;
      e.preventDefault();e.stopImmediatePropagation();
      if(!e.repeat){if(action===' ')jump=true;else if(action==='e')use();else camera();}
    }else if(['KeyL','KeyT','KeyP','F1','Escape'].includes(e.code))reset();
  },true);
  window.addEventListener('keyup',e=>{if(e.key==='Shift')sprint=false;});
  window.addEventListener('blur',reset);
  return {clear,reset,start,step,use,render,status(){ensure();status();},get view(){return view;},get actor(){return a;},get world(){return world;}};
}
