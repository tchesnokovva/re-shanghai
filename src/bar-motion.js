const clocks=new WeakMap();
export const barProgress=(el,p)=>el?.style.setProperty('--bars-progress',String(Math.max(0,Math.min(1,p))));
export function stopBars(el){const id=clocks.get(el);if(id)cancelAnimationFrame(id);clocks.delete(el);}
export function animateBars(el,duration=1100){stopBars(el);barProgress(el,0);const start=performance.now();const tick=now=>{const p=Math.min(1,(now-start)/duration);barProgress(el,p*p*(3-2*p));if(p<1)clocks.set(el,requestAnimationFrame(tick));else clocks.delete(el);};clocks.set(el,requestAnimationFrame(tick));}
