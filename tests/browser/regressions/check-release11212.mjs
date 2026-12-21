import assert from 'node:assert/strict';
export async function checkRelease11212(page,engine){
  await page.setViewportSize({width:1920,height:1080});
  await page.waitForFunction(()=>window.__game.state.width===1920&&window.__game.state.height===1080);
  const terrain=await page.evaluate(async()=>{
    const g=window.__game,{makeSystem}=await import('/src/universe/model.js'),s=g.state;
    globalThis.__qaPause=true;g.start({...s.save,id:crypto.randomUUID(),revision:0,station:null,currentSystem:'sol',scene:'surface',landed:'sol:Earth'});s.zoom=.65;s.camera={x:50,y:35};g.terrain.clear();g.settings.showGrid=false;
    for(let i=0;i<18;i++)g.drawGround(i*16);
    const cache=g.terrain.view.cache,first=[...cache.values()];
    if(!first.length||first.length>81)throw Error('Unbounded terrain cache');
    g.drawGround(500);
    if(first.length!==cache.size||first.some((a,i)=>a!==[...cache.values()][i]))throw Error('Stationary chunks regenerated');
    return {width:s.width,height:s.height,tiles:cache.size};
  });
  await page.setViewportSize({width:844,height:390});
  await page.waitForFunction(()=>window.__game.state.width===844&&window.__game.state.height===390);
  await page.evaluate(()=>{const g=window.__game;g.launch();g.select(g.state.system.star);g.updateUI();});
  await page.locator('#secondaryAction').focus();await page.keyboard.down('w');
  assert.equal(await page.evaluate(()=>window.__game.state.keys.has('w')),true);await page.keyboard.up('w');
  await page.locator('#secondaryAction').click();await page.locator('#terminalInput').focus();await page.keyboard.down('w');
  assert.equal(await page.evaluate(()=>window.__game.state.keys.has('w')),false);await page.keyboard.up('w');
  await page.evaluate(()=>{document.getElementById('terminalInput').blur();window.__game.cancelTarget();window.__game.updateUI();});
  // Actual Settings handler must keep the session open if the database rejects writes.
  await page.locator('#settingsOpen').click();
  await page.evaluate(async()=>{await window.__game.persist();window.__originalPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){if(this.name==='voyages')throw new DOMException('Test quota','QuotaExceededError');return window.__originalPut.apply(this,args);};});
  await page.getByRole('button',{name:'SAVE & MAIN MENU',exact:true}).click();
  await page.locator('#settingsSaveStatus').waitFor();
  assert.equal(await page.evaluate(()=>Boolean(window.__game.state.save)),true);assert.equal(await page.locator('#modal').isVisible(),true);
  await page.evaluate(()=>{IDBObjectStore.prototype.put=window.__originalPut;window.__game.closeModal();});
  // Keep browser tests self-contained; current voyage and restored geometry remain valid.
  await page.evaluate(()=>{const g=window.__game,pluto=g.state.system.planets.find(p=>p.name==='Pluto');g.select(pluto);g.showDetails(pluto);g.updateTerminal(performance.now()+10000);g.updateUI();});
  assert.match(await page.locator('#terminalOutput').innerText(),/Dwarf planet/i);
  await page.waitForTimeout(600);
  await page.evaluate(()=>{const g=window.__game;g.updateTerminal(performance.now()+11000);g.focusSelected();g.frame(performance.now());});
  await page.screenshot({path:`.qa/${engine}-11212-dwarf-terminal.png`});
  await page.evaluate(()=>window.__game.cancelTarget());
  return {terrain,quotaKeptSession:true,headerKeyboardFlight:true,inputBlocksFlight:true,dwarfTerminal:true};
}
