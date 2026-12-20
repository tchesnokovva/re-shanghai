import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const root=new URL('../public/models/',import.meta.url);
test('Georeferenced pilots preserve identifiers, provenance, units and editable element groups',async()=>{
 const records=JSON.parse(await readFile(new URL('model_manifest.json',root),'utf8'));
 for(const [model,entity,site] of [['pilot-1933','P01','SITE-P01'],['pilot-tank','P02','SITE-P02'],['pilot-pearl','POI-002',null]]){
  const m=records.find(r=>r.model_id===model);assert(m);assert.equal(m.project_id||m.poi_id,entity);assert.equal(m.site_id,site);assert.equal(m.units,'metres');assert.equal(m.scale,1);assert(m.accuracy.includes('Schematic'));assert(m.sources.length>=2);assert(m.selection_rings_m.length>0);assert(m.note_en&&m.note_zh);
  const raw=await readFile(new URL(m.glb,root));assert.equal(raw.readUInt32LE(0),0x46546c67);assert.equal(raw.readUInt32LE(4),2);assert.equal(raw.readUInt32LE(8),raw.length);assert.equal(raw.length,m.bytes);assert(raw.length<1_500_000);
  const doc=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)).toString());assert(!doc.images?.length&&!doc.textures?.length,'No external imagery dependency');
  for(const name of ['existing_structure','new_structure','industrial_elements','facade_details','landscape','architectural_edges'])assert(doc.nodes.some(n=>n.name===name&&n.extras?.model_id===model),'Missing semantic node/identity '+name);
 }
});
test('Schematic background policy does not become a measured height or research record',async()=>{
 const policy=JSON.parse(await readFile(new URL('display_policy.json',root),'utf8'));
 assert.equal(policy.unknown_height.height_m,null);assert.equal(policy.unknown_height.display_height_m,6);assert.equal(policy.unknown_height.display_status,'schematic');assert.equal(policy.original_height_attributes_unchanged,true);
 const districts=JSON.parse(await readFile(new URL('districts.geojson',root),'utf8'));assert.equal(districts.features.length,16);
 const atlas=JSON.parse(await readFile(new URL('../data/atlas.json',root),'utf8'));assert.equal(atlas.projects.length,52);assert.equal(atlas.sites.length,30);
});
