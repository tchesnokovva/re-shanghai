import * as THREE from '../public/vendor/three/three.module.min.js';
import {GLTFLoader} from '../public/vendor/three/loaders/GLTFLoader.js';

const ROOT='./public/models/';
const clamp=x=>Math.max(0,Math.min(1,x));
/** Local-metre scenes share the MapLibre depth buffer; never extrude a site polygon.
 * One GLB per model, demand loaded inside the viewport. No animation clock here:
 * the map/external cinematic controller owns the camera and render schedule. */
export class ArchitecturalLayer {
 constructor(owner,manifest){
  this.owner=owner;this.manifest=manifest;this.records=new Map();this.pending=new Map();this.errors={};this.controls={models:true,cityContext:true,edges:true,existing_structure:true,new_structure:true,industrial_elements:true,facade_details:true,landscape:true,opacity:1,edgeOpacity:.65};
  this.id='architectural-models';this.type='custom';this.renderingMode='3d';this.loader=new GLTFLoader();this.camera=new THREE.Camera();this.raycaster=new THREE.Raycaster();
 }
 onAdd(map,gl){
  this.map=map;this.renderer=new THREE.WebGLRenderer({canvas:map.getCanvas(),context:gl,antialias:true});this.renderer.autoClear=false;this.renderer.outputColorSpace=THREE.SRGBColorSpace;
  this.contextScene=new THREE.Scene();this.scene=new THREE.Scene();this.scene.add(new THREE.HemisphereLight('#ffffff','#b0b4b1',2));const light=new THREE.DirectionalLight('#ffffff',2);light.position.set(-100,300,150);this.scene.add(light);
  this.click=e=>this.pick(e);map.on('click',this.click);this.update();
  this.refreshContext=()=>this.contextEdges();map.on('idle',this.refreshContext);
 }
 eligible(m){const s=this.owner.state;if(!s.pitch||!s.showBuildings||s.layout!=='map'||!this.controls.models)return false;const ids=new Set(this.owner.items.map(x=>x.project_id||x.poi_id||x.site_id));return ids.has(m.project_id)||ids.has(m.poi_id)||ids.has(m.site_id);}
 alpha(m){return this.eligible(m)?clamp((this.map.getZoom()-(m.poi_id?12:14.3))/.65):0;}
 async load(m){
  if(this.records.has(m.model_id)||this.pending.has(m.model_id)||this.errors[m.model_id])return;
  const task=this.loader.loadAsync(ROOT+m.glb).then(gltf=>{
   const group=gltf.scene;group.name=m.model_id;let triangles=0,meshes=0;
   group.traverse(o=>{if(!o.isMesh||o.userData.isOutline)return;meshes++;triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;o.userData.elementClass=o.userData.element_class||o.parent?.name||'existing_structure';o.material=o.material.clone();o.material.roughness=1;o.material.metalness=0;o.material.polygonOffset=true;o.material.polygonOffsetFactor=1;o.material.polygonOffsetUnits=1;o.material.transparent=true;
    o.material.userData.originalColor=o.material.color.clone();const edges=new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry,32),new THREE.LineBasicMaterial({color:o.userData.elementClass==='new_structure'?'#d8dcd9':'#292D2D',transparent:true,opacity:.65,depthWrite:false}));edges.name='architectural_edges';edges.userData.elementClass='architectural_edges';edges.raycast=()=>{};o.add(edges);
    // Thin inverted hull supplies silhouettes on smooth tanks/spheres, where
    // sharp-edge extraction alone cannot produce a view-dependent contour.
    const material=new THREE.MeshBasicMaterial({color:'#292D2D',side:THREE.BackSide,transparent:true,depthWrite:false});
    material.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed += normal * 0.07;');};
    const silhouette=new THREE.Mesh(o.geometry,material);silhouette.name='architectural_silhouette';silhouette.userData.isOutline=true;silhouette.userData.elementClass=o.userData.elementClass;silhouette.raycast=()=>{};o.add(silhouette);
   });
   const outline=new THREE.Group();outline.name='selection_outline';
   for(const ring of m.selection_rings_m||[]){const geo=new THREE.BufferGeometry().setFromPoints(ring.map(([x,y])=>new THREE.Vector3(x,.3,-y)));const line=new THREE.Line(geo,new THREE.LineBasicMaterial({color:'#BFFF00',transparent:true,opacity:.9,depthWrite:false,depthTest:false}));line.raycast=()=>{};outline.add(line);}
   group.add(outline);
   const anchor=maplibregl.MercatorCoordinate.fromLngLat(m.coordinates,0),scale=anchor.meterInMercatorCoordinateUnits();
   const matrix=new THREE.Matrix4().makeTranslation(anchor.x,anchor.y,anchor.z).scale(new THREE.Vector3(scale,-scale,scale)).multiply(new THREE.Matrix4().makeRotationX(Math.PI/2)).multiply(new THREE.Matrix4().makeRotationY((m.orientation||0)*Math.PI/180));
   this.scene.add(group);this.records.set(m.model_id,{meta:m,group,matrix,outline,triangles,meshes});this.owner.updateModelExclusions();this.owner.position();this.map.triggerRepaint();
  }).catch(e=>{this.errors[m.model_id]=String(e);console.error('Architectural model failed',m.model_id,e);}).finally(()=>this.pending.delete(m.model_id));this.pending.set(m.model_id,task);return task;
 }
 update(){if(!this.map)return;const bounds=this.map.getBounds();for(const m of this.manifest)if(this.eligible(m)&&this.map.getZoom()>=(m.poi_id?11.8:14)&&bounds.contains(m.coordinates))this.load(m);this.map.triggerRepaint();}
 contextEdges(){
  if(!this.owner.state.pitch||this.map.getZoom()<14.3||!this.map.getLayer('building-footprints'))return;
  const c=this.map.getCenter(),features=this.map.queryRenderedFeatures(undefined,{layers:['building-footprints']}),key=[c.lng.toFixed(5),c.lat.toFixed(5),this.map.getZoom().toFixed(2),features.length,this.owner.exclusionKey].join('/');if(key===this.contextKey)return;this.contextKey=key;
  const anchor=maplibregl.MercatorCoordinate.fromLngLat(c),scale=anchor.meterInMercatorCoordinateUnits(),points=[],seen=new Set(),limit=innerWidth<761?1800:5000;
  const point=(p,h)=>{const a=maplibregl.MercatorCoordinate.fromLngLat(p);return [(a.x-anchor.x)/scale,h,(a.y-anchor.y)/scale];};
  for(const f of features){const id=f.properties.feature_id;if(seen.has(id))continue;seen.add(id);if(seen.size>limit)break;const height=id==='w745536121'?2:f.properties.height_status==='unknown'?6:Number(f.properties.render_height_m);if(!(height>0))continue;const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.type==='MultiPolygon'?f.geometry.coordinates:[];
   for(const poly of polys)for(const ring of poly)for(let i=1;i<ring.length;i++){const a=point(ring[i-1],height),b=point(ring[i],height);points.push(...a,...b);if(i%2===0)points.push(...a,...point(ring[i-1],0));}
  }
  if(this.contextLine)this.contextScene.remove(this.contextLine);this.contextLine?.geometry.dispose();this.contextLine?.material.dispose();this.contextLine=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(points,3)),new THREE.LineBasicMaterial({color:'#919693',transparent:true,opacity:.32,depthWrite:false}));this.contextLine.frustumCulled=false;this.contextScene.add(this.contextLine);
  this.contextMatrix=new THREE.Matrix4().makeTranslation(anchor.x,anchor.y,0).scale(new THREE.Vector3(scale,-scale,scale)).multiply(new THREE.Matrix4().makeRotationX(Math.PI/2));this.contextCount=seen.size;this.map.triggerRepaint();
 }
 render(gl,args){
  const projection=new THREE.Matrix4().fromArray(args.defaultProjectionData.mainMatrix);
  if(this.contextLine&&this.controls.cityContext&&this.owner.state.pitch&&this.owner.state.showBuildings&&this.map.getZoom()>=14.3){this.camera.projectionMatrix.copy(projection).multiply(this.contextMatrix);this.renderer.resetState();this.renderer.render(this.contextScene,this.camera);}
  for(const record of this.records.values()){
   const {meta:m,group,matrix,outline}=record,alpha=this.alpha(m)*this.controls.opacity;
   for(const r of this.records.values())r.group.visible=r===record&&alpha>0;
   if(alpha<=0)continue;
   const selected=[m.project_id,m.site_id,m.poi_id].filter(Boolean).includes(this.owner.state.selected);
   group.traverse(o=>{if(o===group||o===outline)return;const kind=o.userData.elementClass||o.name;if(o.userData.isOutline){o.visible=this.controls.edges&&this.controls.architectural_edges!==false;o.material.opacity=alpha*this.controls.edgeOpacity;o.material.color.set(this.controls.edgeColors?.[kind]||(kind==='new_structure'?'#d8dcd9':'#292D2D'));return;}if(o.isMesh){o.visible=this.controls[kind]!==false;o.material.opacity=alpha;if(this.controls.surfaceColors?.[kind])o.material.color.set(this.controls.surfaceColors[kind]);else o.material.color.copy(o.material.userData.originalColor);}else if(o.isLineSegments){o.visible=this.controls.edges&&this.controls.architectural_edges!==false;o.material.opacity=alpha*this.controls.edgeOpacity;const parent=o.parent.userData.elementClass;o.material.color.set(this.controls.edgeColors?.[parent]||(parent==='new_structure'?'#d8dcd9':'#292D2D'));}});
   // Only the sourced ground outline is lime; surfaces and architectural edges
   // keep the retained/new semantics, including when a model is selected.
   outline.visible=selected;
   this.camera.projectionMatrix.copy(projection).multiply(matrix);this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();record.screenMatrix=this.camera.projectionMatrix.clone();
   this.renderer.resetState();this.renderer.render(this.scene,this.camera);
  }
  for(const r of this.records.values())r.group.visible=this.alpha(r.meta)>0;
  this.renderer.resetState();this.owner.el.dataset.modelsReady=String(this.records.size);this.owner.el.dataset.modelRequests=String(this.pending.size);
 }
 pick(e){
  const p=new THREE.Vector2(e.point.x/this.map.getCanvas().clientWidth*2-1,1-e.point.y/this.map.getCanvas().clientHeight*2);
  for(const r of this.records.values()){
   if(this.alpha(r.meta)<.5||!r.screenMatrix)continue;
   const inv=r.screenMatrix.clone().invert(),near=new THREE.Vector3(p.x,p.y,-1).applyMatrix4(inv),far=new THREE.Vector3(p.x,p.y,1).applyMatrix4(inv);
   this.raycaster.set(near,far.sub(near).normalize());r.group.updateMatrixWorld(true);
   if(this.raycaster.intersectObject(r.group,true).some(hit=>hit.object.isMesh&&hit.object.visible)){this.owner.heightPopup?.remove();this.owner.onSelect(r.meta.project_id||r.meta.poi_id);return;}
  }
 }
 replacedIds(){return [...this.records.values()].filter(r=>this.alpha(r.meta)>.05).flatMap(r=>r.meta.replaced_feature_ids);}
 hasVisible(id){return [...this.records.values()].some(r=>[r.meta.site_id,r.meta.project_id,r.meta.poi_id].filter(Boolean).includes(id)&&this.alpha(r.meta)>.95);}
 setControls(patch){Object.assign(this.controls,patch);this.owner.updateVisibility();this.update();this.owner.updateModelExclusions();return this.getState();}
 projectPoint(id,point=[0,0,0]){const r=this.records.get(id);if(!r?.screenMatrix)return null;const p=new THREE.Vector3(...point).applyMatrix4(r.screenMatrix),canvas=this.map.getCanvas(),rect=canvas.getBoundingClientRect();return {x:rect.left+(p.x+1)*canvas.clientWidth/2,y:rect.top+(1-p.y)*canvas.clientHeight/2};}
 getState(){return {controls:this.controls,contextEdgeFeatures:this.contextCount||0,loaded:[...this.records.values()].map(r=>({model_id:r.meta.model_id,entity_id:r.meta.project_id||r.meta.poi_id,triangles:r.triangles,meshes:r.meshes,opacity:this.alpha(r.meta)})),pending:[...this.pending.keys()],errors:{...this.errors}};}
 async whenReady(){this.update();await Promise.all([...this.pending.values()]);this.map.triggerRepaint();}
 onRemove(){this.map.off('click',this.click);this.map.off('idle',this.refreshContext);this.contextLine?.geometry.dispose();this.contextLine?.material.dispose();for(const r of this.records.values())r.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});this.renderer.dispose();}
}
