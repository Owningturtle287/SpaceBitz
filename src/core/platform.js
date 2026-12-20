export function platformMode(controls,coarse){
  return controls==='auto'?(coarse?'touch':'desktop'):controls;
}
export function applyPreset(settings,mode){
  if(mode==='auto'){settings.controls=mode;settings.resolution='auto';return;}
  if(mode!=='touch'&&mode!=='desktop')return;
  Object.assign(settings,{controls:mode,resolution:mode==='touch'?'2':'auto',pixelSize:mode==='touch'?3:2});
}
export function gameKey(event,mode){
  if(event.ctrlKey||event.altKey||event.metaKey||event.isComposing)return '';
  const key=event.key.length===1?event.key.toLowerCase():event.key;
  if(mode==='desktop'&&['c','f','l','t'].includes(key))return key;
  return ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d',' ','+','-','='].includes(key)?key:'';
}
