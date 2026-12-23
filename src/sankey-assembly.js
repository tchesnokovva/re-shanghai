import {sankey,sankeyLayout} from './charts.js';
import {label} from './i18n.js';
import {esc} from './model.js';
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x);};
let uid=0;
/** One deterministic assembly, shared by Story and the film director. No clock here. */
export class SankeyAssembly{
 constructor({scene,container,projects,lang='zh'}){Object.assign(this,{scene,container,projects,lang});this.layout=sankeyLayout(projects);this.id='flow-'+(++uid);container.classList.add('assembly');container.innerHTML=sankey(projects,lang)+`<div class="assembly-clusters"></div><p class="assembly-phase" aria-live="off"></p><div class="assembly-mobile-legend">${this.layout.old.map(x=>`<span>${esc(label('industry',x.key,lang))} ${x.count}</span>`).join('')}<b>→</b>${this.layout.next.map(x=>`<span>${esc(label('function',x.key,lang))} ${x.count}</span>`).join('')}</div>`;
  this.svg=container.querySelector('svg');this.svg.setAttribute('viewBox',`-85 0 585 ${this.layout.height}`);this.svg.setAttribute('preserveAspectRatio','xMidYMid meet');const ns='http://www.w3.org/2000/svg',defs=document.createElementNS(ns,'defs');this.svg.prepend(defs);
  this.paths=[...this.svg.querySelectorAll('.sankey-flow')];this.clips=this.paths.map((path,i)=>{const clip=document.createElementNS(ns,'clipPath'),rect=document.createElementNS(ns,'rect');clip.id=this.id+'-'+i;clip.setAttribute('clipPathUnits','userSpaceOnUse');rect.setAttribute('x',98);rect.setAttribute('y',0);rect.setAttribute('height',this.layout.height);clip.append(rect);defs.append(clip);path.style.clipPath=`url(#${clip.id})`;return rect;});
  const missing=projects.filter(p=>p.lon==null).length;if(missing)container.querySelector('.chart-caption').textContent+=(lang==='en'?` · ${projects.length-missing} located; ${missing} without coordinates, retained in flows.`:` · ${projects.length-missing}项有坐标；${missing}项缺坐标，仍计入流向。`);this.clusterLayer=container.querySelector('.assembly-clusters');this.clusterLayer.innerHTML=this.layout.old.map(x=>`<span data-cluster="${esc(x.key)}">${esc(label('industry',x.key,lang))}<small>${x.count}</small></span>`).join('');this.apply(0);
 }
 apply(progress){this.progress=clamp(progress);const p=this.progress,scene=this.scene,L=this.layout;const r=this.svg.getBoundingClientRect(),base=scene.el.getBoundingClientRect(),scale=Math.min(r.width/585,r.height/L.height),ox=(r.width-585*scale)/2,oy=(r.height-L.height*scale)/2;const xy=(x,y)=>[r.left-base.left+ox+(x+85)*scale,r.top-base.top+oy+y*scale];
  const cr=this.container.getBoundingClientRect();this.clusterLayer.style.left=(r.left-cr.left)+'px';this.clusterLayer.style.top=(r.top-cr.top)+'px';this.clusterLayer.style.width=r.width+'px';this.clusterLayer.style.height=r.height+'px';const positions={},indices={};for(const item of this.projects){const o=L.olds[item.industry],i=indices[item.industry]||0;indices[item.industry]=i+1;const a=item.lon!=null?scene.map.project([item.lon,item.lat]):{x:base.width*.5,y:base.height-35};const cluster=xy(65-(i%3)*9,o.y+o.size/2+(Math.floor(i/3)-(o.count/6)) * 6),node=xy(94,o.y+(i+.5)*L.scale),t=ease((p-.10)/.25),u=ease((p-.35)/.15);positions[item.project_id]=[a.x+(cluster[0]-a.x)*t+(node[0]-cluster[0])*u,a.y+(cluster[1]-a.y)*t+(node[1]-cluster[1])*u];const marker=scene.nodes.get(item.project_id);if(marker){marker.style.setProperty('--assembly-alpha',String(1-ease((p-.4)/.12)));marker.classList.add('assembly-marker');marker.style.pointerEvents=p>.52?'none':'auto';marker.tabIndex=p>.52?-1:0;marker.setAttribute('aria-hidden',p>.52?'true':'false');}}
  scene.state.markerPositions=positions;scene.position();const labels=this.clusterLayer.querySelectorAll('[data-cluster]');for(const el of labels){const o=L.olds[el.dataset.cluster],pos=xy(45,o.y+o.size/2);el.style.left=pos[0]-(r.left-base.left)+'px';el.style.top=pos[1]-(r.top-base.top)+'px';}this.clusterLayer.style.opacity=ease((p-.17)/.12)*(1-ease((p-.38)/.12));
  this.svg.querySelectorAll('.sankey-old').forEach(n=>n.style.opacity=ease((p-.39)/.14));
  this.clips.forEach((rect,i)=>{const q=ease((p-(.49+i/this.paths.length*.18))/.23);rect.setAttribute('width',184*q);});
  this.svg.querySelectorAll('.sankey-new').forEach((n,i)=>n.style.opacity=ease((p-(.77+i*.015))/.13));
  containerOpacity(this.container.querySelector('.chart-caption'),ease((p-.75)/.15));
  this.container.querySelector('.assembly-mobile-legend').style.opacity=ease((p-.8)/.17);
  scene.map.getContainer().style.opacity=String(1-.84*ease((p-.28)/.24));
  this.container.dataset.phase=String(p<.1?1:p<.35?2:p<.50?3:p<.90?4:5);
  this.container.querySelector('.assembly-phase').textContent=(this.lang==='en'?['Geographic distribution','Original industrial functions','Clusters become nodes','Functional flows','From industry to urban life']:['地理分布','原工业功能分组','从对象到节点','功能流向形成','从工业生产到城市生活'])[Number(this.container.dataset.phase)-1];
 }
 dispose(){for(const n of this.scene.nodes.values()){n.classList.remove('assembly-marker');n.style.removeProperty('--assembly-alpha');n.style.pointerEvents='';n.tabIndex=0;n.removeAttribute('aria-hidden');}delete this.scene.state.markerPositions;this.scene.map.getContainer().style.opacity='';this.container.classList.remove('assembly');this.container.innerHTML='';this.scene.position();}
}
function containerOpacity(el,value){if(el)el.style.opacity=value;}
