import test from 'node:test';
import assert from 'node:assert/strict';
import {applyPreset,platformMode,gameKey} from '../src/core/platform.js';
import {normalizeSettings} from '../src/core/settings.js';
test('switching platforms retains unrelated preferences and survives a reload',()=>{
  const prefs=normalizeSettings({volume:.25,joyX:84,reducedMotion:true});
  for(const [mode,resolution,detail] of [['touch','2',3],['desktop','auto',2],['auto','auto',2]]){
    applyPreset(prefs,mode);
    const saved=normalizeSettings(JSON.parse(JSON.stringify(prefs)));
    assert.deepEqual([saved.controls,saved.resolution,saved.pixelSize,saved.volume,saved.joyX,saved.reducedMotion],[mode,resolution,detail,.25,84,true]);
  }
  assert.equal(platformMode('auto',true),'touch');
  assert.equal(platformMode('auto',false),'desktop');
});
test('desktop shortcuts respect platform, composition and system modifiers',()=>{
  for(const mod of ['ctrlKey','metaKey','altKey','isComposing'])assert.equal(gameKey({key:'w',[mod]:true},'desktop'),'');
  assert.equal(gameKey({key:'C'},'touch'),'');
  assert.equal(gameKey({key:'C'},'desktop'),'c');
  assert.equal(gameKey({key:'ArrowRight'},'desktop'),'ArrowRight');
});
