import test from 'node:test';
import assert from 'node:assert/strict';
import {globe,landscape,validWalk} from '../src/surface/globe.js';
import {chunk,atlas} from '../src/surface/mesh.js';
import {makeSystem} from '../src/universe/model.js';
import {importVoyage} from '../src/storage/saves.js';
const earth=makeSystem('sol').planets[2];
test('Catalog spheres close at one circumference, through either pole or the equator',()=>{
 for(const body of [earth,earth.moons[0],makeSystem('sol').planets[8]]){
  const g=globe(body.diameter),d=body.diameter*1000;
  assert.equal(g.radius,d/2);assert.ok(Math.abs(g.area/(Math.PI*d*d)-1)<1e-14);
  for(const [x,z] of [[1,0],[0,-1],[.6,.8]]){
    assert.ok(Math.abs(g.home(g.at(x,z)).distance-1)<1e-8);
    assert.ok(g.home(g.at(x*g.circumference,z*g.circumference)).distance<1e-6);
    const other=globe(body.diameter,g.rebase(x*g.circumference/4,z*g.circumference/4));
    assert.ok(Math.abs(other.home().distance-g.circumference/4)<1e-6);
    assert.ok(other.home(other.at(x*g.circumference*.75,z*g.circumference*.75)).distance<1e-6);
  }
 }
});
test('The map stays continuous across a local origin change and saves preserve orientation',()=>{
 const w=landscape(earth),frame=w.sphere.rebase(256,0),next=landscape(earth,frame);
 for(let i=-20;i<20;i++)assert.deepEqual(w.column(256+i,0),next.column(i,0));
 const walk={...frame,id:earth.id,x:5,z:1,pitch:.2,yaw:1,first:true};
 const raw={layoutVersion:4,seed:'sol',homeSeed:'sol',scene:'surface',landed:earth.id,walk,ship:{x:0,y:0},chart:{x:0,y:0},surface:{x:0,y:0}};
 assert.deepEqual(importVoyage(raw,'test').walk,walk);
 assert.equal(validWalk({...walk,n:[9,0,0]}),null);
});
test('Terrain and textures are reproducible, one square metre per column',()=>{
 const w=landscape(earth),tiles=new Set();
 for(let x=-45;x<45;x++)for(let z=-45;z<45;z++){
   const v=w.column(x,z);tiles.add(v.water?6:v.tile);assert.ok(Number.isInteger(v.h));
 }
 for(const i of [0,1,2,3,5,6])assert.ok(tiles.has(i),'tile '+i);
 assert.equal(atlas().length,16*32*32*4);
 assert.deepEqual(chunk(w,0,0).data,chunk(w,0,0).data);
});
