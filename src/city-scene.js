import {placeLabels,positionContext} from './narrative-layout.js';
import {name,tr,label} from './i18n.js';
import {idOf,esc} from './model.js';
const C={lime:'#BFFF00',orange:'#C7651A',blue:'#1244CE',graphite:'#6E7271'};
// Rendering policy only: the source height_m and height_status remain untouched.
const DISPLAY_HEIGHT=['case',['==',['get','feature_id'],'w745536121'],2,['==',['get','height_status'],'unknown'],6,['get','render_height_m']];
const LANDMARK_IDS=['w165792123','w10691100','w376075961'];
export const functionColors={'文化艺术':'#1244CE','公共空间':'#5477C4','创意办公':'#24396D','商业休闲':'#879CBF','混合复合':'#929694'};
export const preservationColors={full_or_predominant:'#292D2D',partial:'#6E7271',fragments:'#929694',lost_reconstructed:'#B9BDBA',not_applicable:'#D2D5D3',unknown:'#A7AAA8'};
export class CityScene {
 constructor(container,data,onSelect){
  this.el=container;this.data=data;this.onSelect=onSelect;this.nodes=new Map();this.items=[];this.state={};
  this.overlay=document.createElement('div');this.overlay.className='object-overlay';container.append(this.overlay);
  this.groups=document.createElement('div');this.groups.className='layout-groups';container.append(this.groups);
  this.map=new maplibregl.Map({container:'map',style:{version:8,sources:{},layers:[{id:'background',type:'background',paint:{'background-color':'#DFDFDF'}}]},center:[121.49,31.23],zoom:11.35,maxZoom:20,maxPitch:85,minZoom:7.8,pitch:0,bearing:0,attributionControl:false,preserveDrawingBuffer:true,canvasContextAttributes:{antialias:true,preserveDrawingBuffer:true}});
  this.map.addControl(new maplibregl.NavigationControl({showCompass:true}),'bottom-right');
  this.map.addControl(new maplibregl.ScaleControl({maxWidth:100,unit:'metric'}),'bottom-left');
  this.el.dataset.cameraState='settled';this.map.on('movestart',()=>this.el.dataset.cameraState='moving');this.map.on('moveend',()=>this.el.dataset.cameraState='settled');
  this.map.on('click',e=>{setTimeout(()=>{if(!e.originalEvent?.reShanghaiPicked&&!this.state.cinematic)this.onSelect(null);},0);});
  this.map.on('move',()=>{this.position();this.models?.update();this.updateModelExclusions();});this.map.on('resize',()=>this.position());
  container.dataset.sceneReady='loading';this.ready=this.map.once('load').then(async()=>{await this.loadBase();this.map.resize();this.position();await this.map.once('idle');container.dataset.sceneReady='true';});
 }
 async loadBase(){
  const root='./public/spatial/v2/';this.spatialManifest=await fetch(root+'manifest.json').then(r=>r.json());this.spatialManifest.displayPolicy=await fetch('./public/models/display_policy.json').then(r=>r.json());
  const addGeo=(id,file)=>this.map.addSource(id,{type:'geojson',data:root+file,tolerance:.2});
  addGeo('regional-land','regional_land.geojson');this.map.setPaintProperty('background','background-color','#9eaccb');
  this.map.addLayer({id:'regional-land',type:'fill',source:'regional-land',paint:{'fill-color':'#DFDFDF'}});
  addGeo('municipality','municipality.geojson');this.map.addLayer({id:'municipality-area',type:'fill',source:'municipality',paint:{'fill-color':'#DFDFDF','fill-opacity':.06}});
  this.map.addSource('context',{type:'vector',tiles:[new URL(root,document.baseURI).href+'context/{z}/{x}/{y}.pbf'],minzoom:8,maxzoom:12,bounds:[120.3,30.25,123.65,32.4]});
  this.map.addLayer({id:'urban-fabric',type:'fill',source:'context','source-layer':'context',filter:['==',['get','kind'],'urban'],paint:{'fill-color':'#b9bdb8','fill-opacity':['interpolate',['linear'],['zoom'],8,.17,11,.3,14,.12]}});
  for(const [id,type,kind,paint] of [
   ['base_green','fill','green',{'fill-color':'#c3c9b9','fill-opacity':.5}],
   ['base_water','fill','water',{'fill-color':'#9eaccb'}],
   ['base_roads_major','line','road',{'line-color':'#eeeeeb','line-width':['interpolate',['linear'],['zoom'],8,.35,12,1,16,6]}]])this.map.addLayer({id,type,source:'context','source-layer':'context',filter:['==',['get','kind'],kind],paint});
  this.map.addLayer({id:'municipality-boundary',type:'line',source:'municipality',paint:{'line-color':'#6E7271','line-width':['interpolate',['linear'],['zoom'],8,1.3,13,.5],'line-opacity':.7,'line-dasharray':[4,2]}});
  this.map.addSource('districts',{type:'geojson',data:'./public/models/districts.geojson'});this.map.addLayer({id:'district-boundaries',type:'line',source:'districts',maxzoom:13,paint:{'line-color':'#6E7271','line-width':.55,'line-opacity':.38,'line-dasharray':[3,3]}});
  this.map.addSource('film-river',{type:'geojson',data:'./public/film/huangpu_schematic.geojson',lineMetrics:true});this.map.addLayer({id:'film-river',type:'line',source:'film-river',layout:{visibility:'none'},paint:{'line-color':'#1244CE','line-width':4,'line-opacity':.7}});
  addGeo('landmarks','landmarks.geojson');this.map.addLayer({id:'landmark-volumes',type:'fill-extrusion',source:'landmarks',minzoom:10.4,paint:{'fill-extrusion-color':'#DBDFDC','fill-extrusion-height':['get','render_height_m'],'fill-extrusion-opacity':.92,'fill-extrusion-vertical-gradient':true}});
  this.map.addSource('industrial_landuse',{type:'geojson',data:'./public/geo/industrial_landuse.geojson'});this.map.addLayer({id:'industrial_landuse',type:'fill',source:'industrial_landuse',layout:{visibility:'none'},paint:{'fill-color':'#C7651A','fill-opacity':.12,'fill-outline-color':'#C7651A'}},'base_roads_major');
  this.map.addSource('links',{type:'geojson',data:{type:'FeatureCollection',features:[]}});this.map.addLayer({id:'links',type:'line',source:'links',paint:{'line-color':'#232725','line-width':1.3,'line-dasharray':[3,3]}});
  addGeo('industrial-footprints','industrial_footprints.geojson');this.map.addLayer({id:'heritage-surfaces',type:'fill',source:'industrial-footprints',minzoom:12.5,paint:{'fill-color':'#FFFFFF','fill-opacity':['interpolate',['linear'],['zoom'],12.5,0,14,.85]}});this.map.addLayer({id:'heritage-edges',type:'line',source:'industrial-footprints',minzoom:13,paint:{'line-color':'#232725','line-width':1,'line-opacity':.65}});
  this.map.setLight({anchor:'viewport',color:'#ffffff',intensity:.3,position:[1.2,195,40]});
  this.map.on('click','heritage-surfaces',e=>{const p=e.features?.[0]?.properties;if(p?.project_id){if(e.originalEvent?.reShanghaiPicked)return;e.originalEvent.reShanghaiPicked=true;this.onSelect(p.project_id);}});
  this.map.on('mousemove','city-volumes',e=>{this.map.getCanvas().style.cursor=e.features?.length?'help':'';});
  this.map.on('click','building-footprints',e=>{if(e.features?.[0]?.properties?.height_status==='unknown')this.showHeightInfo(e);});this.map.on('click','city-volumes',e=>this.showHeightInfo(e));this.map.on('click','landmark-volumes',e=>this.showHeightInfo(e));
  this.baseLoaded=true;this.updateVisibility();this.map.on('zoomend',()=>this.updateLOD());this.map.on('idle',()=>{this.updateLOD();this.el.dataset.visibleBuildings=String(this.map.getLayer('building-footprints')?new Set(this.map.queryRenderedFeatures(undefined,{layers:['building-footprints']}).map(f=>f.properties.feature_id)).size:0);});this.updateLOD();
 }
 updateLOD(){const z=this.map.getZoom();this.el.dataset.lod=z<10?'0':z<12.5?'1':this.state.pitch>0?'3':'2';this.el.dataset.tileState=this.map.areTilesLoaded()?'ready':'loading';}
 async ensureModels(){if(this.modelInit)return this.modelInit;this.modelInit=(async()=>{const [{ArchitecturalLayer},manifest]=await Promise.all([import('./architectural-layer.js'),fetch('./public/models/model_manifest.json').then(r=>{if(!r.ok)throw Error('Missing architectural manifest');return r.json();})]);this.models=new ArchitecturalLayer(this,manifest);this.map.addLayer(this.models);this.models.update();})().catch(e=>{this.el.dataset.modelError=String(e);console.error(e);});return this.modelInit;}
 updateModelExclusions(){if(!this.baseLoaded)return;const ids=this.models?.replacedIds()||[],key=ids.join(',');if(key===this.exclusionKey)return;this.exclusionKey=key;const filter=['!', ['in',['get','feature_id'],['literal',ids]]];for(const id of ['building-footprints','building-edges','heritage-surfaces','heritage-edges'])if(this.map.getLayer(id))this.map.setFilter(id,filter);if(this.map.getLayer('city-volumes'))this.map.setFilter('city-volumes',['!', ['in',['get','feature_id'],['literal',[...LANDMARK_IDS,...ids]]]]);}
 async whenModelsReady(){await this.ensureModels();await this.models?.whenReady();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));}
 showHeightInfo(e){const p=e.features?.[0]?.properties;if(!p)return;this.heightPopup?.remove();const zh=this.state.lang==='zh',quality={verified_height:zh?'已核对的公开高度':'Corroborated published height',osm_height:zh?'OSM高度（未独立核验）':'OSM height; not independently verified',estimated_levels:zh?'楼层数 × 3米估算':'Levels × 3 m estimate',unknown:p.feature_id==='w745536121'?(zh?'高度未知 · 博物馆屋面示意2米':'Unknown height · schematic museum roof 2 m'):(zh?'高度未知 · 示意6米体量':'Unknown height · schematic 6 m mass')};this.heightPopup=new maplibregl.Popup({closeButton:true,maxWidth:'260px'}).setLngLat(e.lngLat).setHTML(`<strong>${esc(p.name||p.feature_id)}</strong><p>${esc(quality[p.height_status])}${p.height_m?' · '+p.height_m+' m':''}</p><small>${esc(zh?(p.height_status==='unknown'?(p.feature_id==='w745536121'?'2米表示部分埋地博物馆屋面的示意体量，非实测。':'6米仅用于背景体量示意，不是实际高度；不代表真实层数。'):p.height_status==='estimated_levels'?'OSM楼层数乘以3米；不是实测高度。':p.height_status==='verified_height'?'公开总高度已核对；轮廓拉伸未复原真实屋顶。':'OSM标注值，未独立测量核验。'):(p.height_status==='unknown'?(p.feature_id==='w745536121'?'2 m schematic partly buried museum roof; not measured.':'6 m schematic display only; actual height remains unknown.'):p.height_method||''))}</small><p><a href="${esc(/^https?:/.test(p.height_source||'')?p.height_source:'https://www.openstreetmap.org/'+(p.feature_id[0]==='w'?'way/':'relation/')+p.feature_id.slice(1))}" target="_blank" rel="noopener">${zh?'高度来源':'Height source'} ↗</a></p>`).addTo(this.map);}
 updateVisibility(){if(!this.baseLoaded)return;if(this.state.pitch>0)this.ensureModels();this.models?.update();if(this.state.showBuildings&&!this.buildingsLoaded)this.loadBuildings();for(let [id,key] of [['base_green','showGreen'],['base_roads_major','showRoads'],['base_water','showWater'],['regional-water','showWater'],['industrial_landuse','showIndustrialLand']])if(this.map.getLayer(id))this.map.setLayoutProperty(id,'visibility',this.state[key]===false?'none':'visible');
  for(const id of ['building-footprints','building-edges','city-volumes'])if(this.map.getLayer(id))this.map.setLayoutProperty(id,'visibility',this.state.showBuildings&&this.models?.controls.cityContext!==false?'visible':'none');
  this.map.setPaintProperty('landmark-volumes','fill-extrusion-height',this.state.pitch>0&&this.state.showBuildings&&this.models?.controls.cityContext!==false?['get','render_height_m']:0);
  if(this.map.getLayer('city-volumes'))this.map.setPaintProperty('city-volumes','fill-extrusion-height',this.state.pitch>0&&this.state.showBuildings?DISPLAY_HEIGHT:0);
  if(this.map.getLayer('heritage-surfaces'))this.map.setPaintProperty('heritage-surfaces','fill-color',this.state.pitch>0?'#FFFFFF':'#BFFF00');
  if(this.map.getLayer('building-footprints'))this.map.setPaintProperty('building-footprints','fill-color',this.state.pitch>0?'#bfc3bf':['case',['!=',['coalesce',['get','site_id'],''],''],'#BFFF00','#a7aca7']);
  if(this.map.getLayer('film-river'))this.map.setLayoutProperty('film-river','visibility',document.body.dataset.filmScene==='C02'||this.state.section==='story'&&this.state.storyChapter===1&&this.state.storyStep===0?'visible':'none');
  this.updateModelExclusions();this.updateLOD();
 }
 loadBuildings(){if(this.buildingsLoaded)return;this.buildingsLoaded=true;const root='./public/spatial/v2/';this.map.addSource('buildings',{type:'vector',tiles:[new URL(root,document.baseURI).href+'buildings/{z}/{x}/{y}.pbf'],minzoom:12,maxzoom:14,bounds:this.spatialManifest.current.bounds,promoteId:'feature_id'});
  const base={source:'buildings','source-layer':'buildings'};
  this.map.addLayer({...base,id:'building-footprints',type:'fill',minzoom:12,paint:{'fill-color':'#bfc3bf','fill-opacity':['interpolate',['linear'],['zoom'],12,0,13,.65] }},'heritage-surfaces');
  this.map.addLayer({...base,id:'building-edges',type:'line',minzoom:14,paint:{'line-color':'#A9AEAA','line-width':.4,'line-opacity':['interpolate',['linear'],['zoom'],14,0,16,.12,18,.28]}},'heritage-surfaces');
  this.map.addLayer({...base,id:'city-volumes',type:'fill-extrusion',minzoom:12,filter:['!', ['in',['get','feature_id'],['literal',LANDMARK_IDS]]],paint:{'fill-extrusion-color':'#F6F6F4','fill-extrusion-height':this.state.pitch>0&&this.state.showBuildings?DISPLAY_HEIGHT:0,'fill-extrusion-base':['get','min_height_m'],'fill-extrusion-opacity':['interpolate',['linear'],['zoom'],12,0,13,.93],'fill-extrusion-vertical-gradient':true}},'heritage-surfaces');
 }
 async whenReady(){await this.ready;if(this.map.isMoving()||!this.map.areTilesLoaded())await this.map.once('idle');}
 scope(name){if(name==='municipality'){const b=this.spatialManifest.municipality.bounds;this.map.fitBounds([[b[0],b[1]],[b[2],b[3]]],{padding:{top:90,bottom:100,left:45,right:45},duration:1800,pitch:0,bearing:0});}else if(name==='central')this.camera({center:[121.49,31.23],zoom:11.35,padding:{top:0,bottom:0,left:0,right:0},pitch:this.state.pitch,bearing:0,duration:1600});}
 set(state,items){this.state=state;this.items=items;this.reconcile();this.updateVisibility();}
 color(item){const s=this.state;if(s.markerColors?.[idOf(item)])return s.markerColors[idOf(item)];if(idOf(item)===s.selected)return C.lime;if(item.poi_id)return '#F3F3EB';
  if(s.theme==='function')return functionColors[item.function_class]||C.graphite;
  if(s.theme==='status'||s.theme==='future')return item.status_2026==='under_construction'||item.site_status_2026?.includes('construction')?C.orange:item.intervention_type==='new_build'?C.graphite:C.blue;
  if(s.theme==='access'){const a=item.access_category||item.visitor?.access_category;return {free_public_access:C.blue,paid_public_access:'#5477C4',restricted_access:C.graphite,unknown:'#c5c6c0',under_construction:C.orange}[a]||C.graphite;}
  if(s.theme==='strategy')return {S1:'#1244CE',S2:'#5477C4',S3:'#24396D',S4:'#879CBF',S5:'#B1BBCB',S6:'#929694'}[item.strategy_primary_code]||C.graphite;
  if(s.theme==='preservation')return preservationColors[item.preservation_degree_code]||C.graphite;
  if(s.theme==='social')return item.xhs?C.blue:C.graphite;
  if(s.theme==='industry')return {能源:'#24396D',食品:'#879CBF',纺织:'#5477C4',仓储物流:C.blue}[item.industry]||'#908C7C';
  return C.graphite;
 }
 reconcile(){
  const grouped=this.state.layout==='map'&&!this.state.ungroupMarkers;let seen=new Map(),items=[];
  for(const item of this.items){if(item.lon==null||item.lat==null)continue;const key=grouped?`${item.lon.toFixed(5)},${item.lat.toFixed(5)}`:idOf(item);if(seen.has(key)){seen.get(key).count++;seen.get(key).members.push(item);continue;}let rep={...item,count:1,members:[item]};seen.set(key,rep);items.push(rep);}
  this.displayItems=items;let wanted=new Set(items.map(idOf));
  for(const [id,n] of this.nodes)if(!wanted.has(id)){n.remove();this.nodes.delete(id);}
  for(const item of items){const id=idOf(item);let button=this.nodes.get(id);if(!button){button=document.createElement('button');button.className='object-marker';button.dataset.entityId=id;button.addEventListener('click',()=>this.onSelect(id));button.addEventListener('mouseenter',()=>{this.hovered=id;this.position();});button.addEventListener('mouseleave',()=>{this.hovered=null;this.position();});button.addEventListener('focus',()=>{this.hovered=id;this.position();});button.addEventListener('blur',()=>{this.hovered=null;this.position();});this.overlay.append(button);this.nodes.set(id,button);}
   const selected=this.state.selected===id||item.members.some(x=>idOf(x)===this.state.selected);button.className=`object-marker ${item.poi_id?'poi-marker':''} ${selected?'selected':''} ${item.count>1?'grouped':''}`;
   button.style.setProperty('--marker',this.color(item));let r=item.count>1?11:7;if(this.state.theme==='social'&&item.xhs)r=6+Math.sqrt(item.xhs.n_engagement_notes)*0.7;
   if(Number.isFinite(this.state.markerSizes?.[id]))r=Math.max(2,Math.min(50,this.state.markerSizes[id]));button.style.setProperty('--r',r+'px');button.setAttribute('aria-label',`${name(item,this.state.lang)}${item.count>1?' · '+item.count:''}`);button.title=name(item,this.state.lang);
   button.innerHTML=`<span class="pin">${this.state.stopNumbers?.[id]??(item.poi_id?'<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 2V22M2 12H22M5 5L19 19M19 5L5 19" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>':item.count>1?item.count:'')}</span><span class="pin-label">${esc(({'SITE-P01':'1933','P01':'1933','SITE-P02':'TANK Shanghai','P02':'TANK Shanghai','SITE-P03':this.state.lang==='zh'?'杨树浦电厂':'Yangshupu','P03':this.state.lang==='zh'?'杨树浦电厂':'Yangshupu','SITE-ZJ':this.state.lang==='zh'?'张江之尚':'Zhangjiang'})[id]||name(item,this.state.lang))}</span>`;
   button.classList.toggle('main-case',['P01','P02','P03','P24','SITE-P01','SITE-P02','SITE-P03','SITE-ZJ'].includes(id));
  }
  this.groups.innerHTML=this.state.layout==='function'?Object.keys(functionColors).map((f,i)=>`<span style="left:${(i+.5)*20}%">${esc(label('function',f,this.state.lang))}<small>${this.items.filter(p=>p.function_class===f).length} ${this.state.lang==='zh'?'项目':'projects'}</small></span>`).join(''):'';
  this.position();
 }
 position(){const north=document.querySelector('.north');if(north)north.style.transform=`rotate(${-this.map.getBearing()}deg)`;if(!this.displayItems)return;const w=this.el.clientWidth,h=this.el.clientHeight,groups={};
  if(this.state.layout==='function')for(let item of this.displayItems){let f=item.function_class||'混合复合';(groups[f]??=[]).push(item);}
  for(let item of this.displayItems){let id=idOf(item),n=this.nodes.get(id),x,y;
   if(this.state.layout==='function'){const keys=Object.keys(functionColors),group=groups[item.function_class||'混合复合'],index=group.indexOf(item),col=keys.indexOf(item.function_class||'混合复合');x=(col+.5)*w/5+(index%3-1)*23;y=(this.state.cinematic?330:w<760?120:250)+Math.floor(index/3)*Math.max(14,Math.min(38,(h-(this.state.cinematic?330:w<760?120:250)-80)/8));}
   else{let p=item.lon!=null?this.map.project([item.lon,item.lat]):{x:w/2,y:h-30};x=p.x;y=p.y;}
   if(this.state.markerPositions?.[id]){[x,y]=this.state.markerPositions[id];}
   n.style.opacity=this.models?.hasVisible(id)?'0':'1';n.style.pointerEvents=this.models?.hasVisible(id)?'none':'';n.style.transform=`translate(${x}px,${y}px)`;n.style.visibility=x<0||x>w||y<0||y>h?'hidden':'visible';n.dataset.x=x;n.dataset.y=y;
  }
  this.socialView?.paint();this.layoutLabels();positionContext(this);
 }
 layoutLabels(){if(this.state.section!=='story'&&!this.state.cinematic)return;const b=this.safeBounds||{left:12,top:20,right:this.el.clientWidth-12,bottom:this.el.clientHeight-35},labels=[];for(const item of this.displayItems||[]){const id=idOf(item),node=this.nodes.get(id),caption=node.querySelector('.pin-label'),selected=this.state.selected===id,hover=this.hovered===id;caption.style.display='block';caption.style.visibility='hidden';caption.textContent=name(item,this.state.lang);caption.style.maxWidth=(hover||selected?(this.el.clientWidth<761?130:220):150)+'px';const w=caption.offsetWidth,h=caption.offsetHeight,x=Number(node.dataset.x),y=Number(node.dataset.y);if(!this.state.markerPositions&&node.style.visibility!=='hidden'&&x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom)labels.push({id,x,y,w,h,r:parseFloat(node.style.getPropertyValue('--r'))||7,priority:selected?200:hover?150:this.state.year!=null&&item.confirmed_year===this.state.year?40:10});}this.labelRects=placeLabels(labels,b,[...(this.annotationObstacles||[]),...labels.map(p=>({left:p.x-p.r-2,top:p.y-p.r-2,right:p.x+p.r+2,bottom:p.y+p.r+2}))]);for(const [id,rect]of this.labelRects){const cap=this.nodes.get(id).querySelector('.pin-label');if(rect){cap.style.left=rect.dx+'px';cap.style.top=rect.dy+'px';cap.style.visibility='visible';}}}
 fly(item){if(!item||item.lon==null)return;this.map.flyTo({center:[item.lon,item.lat],zoom:item.site_id==='SITE-ZJ'?14.8:['P01','SITE-P01'].includes(idOf(item))?17.8:['P02','SITE-P02'].includes(idOf(item))?16.8:idOf(item)==='POI-002'?14.7:15,pitch:this.state.pitch,bearing:this.state.pitch&&['P01','SITE-P01'].includes(idOf(item))?125:this.map.getBearing(),duration:1100,padding:{right:window.innerWidth>1000?330:0,top:40,bottom:window.innerWidth<760?140:70,left:20},essential:false});}
 camera(patch){this.map.easeTo({...patch,duration:patch.duration??900,essential:false});}
 links(items){if(!this.baseLoaded)return;let features=[];for(let i=1;i<items.length;i++){let a=items[i-1],b=items[i];if(a?.lon!=null&&b?.lon!=null)features.push({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:[[a.lon,a.lat],[b.lon,b.lat]]}});}this.map.getSource('links').setData({type:'FeatureCollection',features});}
 fit(items){let valid=items.filter(x=>x.lon!=null);if(!valid.length)return;let b=new maplibregl.LngLatBounds();valid.forEach(x=>b.extend([x.lon,x.lat]));this.map.fitBounds(b,{padding:{top:130,left:60,right:80,bottom:100},duration:1000,maxZoom:14});}
 stateSnapshot(){let c=this.map.getCenter();return {center:[c.lng,c.lat],zoom:this.map.getZoom(),pitch:this.map.getPitch(),bearing:this.map.getBearing(),padding:this.map.getPadding()};}
 svg({overlaysOnly=true,transparent=true}={}){const w=this.el.clientWidth,h=this.el.clientHeight;let elements=[];if(!transparent)elements.push(`<rect width="100%" height="100%" fill="#DFDFDF"/>`);if(!overlaysOnly)elements.push(`<image width="${w}" height="${h}" href="${this.map.getCanvas().toDataURL()}"/>`);
  for(let item of this.displayItems||[]){const node=this.nodes.get(idOf(item));if(node.style.visibility==='hidden')continue;let x=Number(node.dataset.x),y=Number(node.dataset.y),r=parseFloat(node.style.getPropertyValue('--r'))||8;elements.push(`<g data-entity-id="${esc(idOf(item))}" transform="translate(${x} ${y})"><circle r="${r}" fill="${this.color(item)}" stroke="#232725" stroke-width="1.5"/>${getComputedStyle(node.querySelector('.pin-label')).display!=='none'&&getComputedStyle(node.querySelector('.pin-label')).visibility!=='hidden'?`<text x="${r+6}" y="4" font-size="11" font-family="Inter,Noto Sans SC,sans-serif" font-weight="500" fill="#232725">${esc(name(item,this.state.lang))}</text>`:''}</g>`);}
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${elements.join('')}</svg>`;
 }
 async png(opts={overlaysOnly:false,transparent:false}){await new Promise(r=>requestAnimationFrame(r));const svg=this.svg(opts),url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));try{const im=new Image();im.src=url;await im.decode();const c=document.createElement('canvas');c.width=this.el.clientWidth*2;c.height=this.el.clientHeight*2;c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/png');}finally{URL.revokeObjectURL(url);}}
}
