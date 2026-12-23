export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const distance=(a,b)=>{if(!a||!b||a.lon==null||b.lon==null)return null;const rad=Math.PI/180, dlat=(b.lat-a.lat)*rad,dlon=(b.lon-a.lon)*rad;return 6371008.8*2*Math.asin(Math.sqrt(Math.sin(dlat/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(dlon/2)**2));};
export const distanceText=d=>d==null?'—':d<1000?`${Math.round(d)} m`:`${(d/1000).toFixed(1)} km`;
export const initialState={atlasPanel:null,section:'story',storyChapter:0,storyStep:0,analysisScope:'all',mode:'explore',lang:'zh',level:'sites',theme:'heritage',selected:null,query:'',district:'',industry:'',function:'',strategy:'',status:'',access:'',intervention:'',year:null,pitch:0,layout:'map',cinematic:false,showPOI:true,showBuildings:true,showRoads:true,showWater:true,showIndustrialLand:false,socialScheme:'A',socialScope:'filtered',showFilters:false,mobilePanel:'map',activeRoute:null,spatialScope:'Central',chart:'functions',navProvider:'amap',navMode:'walk',navOrigin:'current',navigationIndex:0,budget:'any',time:'halfDay',interest:'all'};
export function createStore(value={}) {let state={...initialState,...value};const listeners=new Set();return {get:()=>state,set:patch=>{state={...state,...patch};listeners.forEach(f=>f(state,patch));},subscribe:f=>(listeners.add(f),()=>listeners.delete(f))};}
export function filterProjects(data,state){return data.projects.filter(p=>{
 if(state.query){let hay=[p.name_zh,p.name_en,p.architect_office,p.architect_name,p.site_name_zh,p.editorial_en?.original,p.editorial_en?.architect,...p.aliases_list].join(' ').toLowerCase();if(!hay.includes(state.query.toLowerCase()))return false;}
 for(let [stateKey,dataKey] of [['district','district'],['industry','industry'],['function','function_class'],['status','status_2026'],['access','access_category'],['intervention','intervention_type']])if(state[stateKey]&&p[dataKey]!==state[stateKey])return false;
 if(state.strategy&&!p.strategy_all_codes.includes(state.strategy))return false;
 if(state.theme==='future'&&p.status_2026!=='under_construction')return false;
 if(state.year!=null&&(!p.is_adaptive_reuse||p.status_2026==='under_construction'||p.confirmed_year==null||p.confirmed_year>state.year))return false;
 return true;
});}
export function aggregateSocial(data,projects){const ids=new Set(projects.map(p=>p.project_id));const groups=data.xhs.cohorts.filter(g=>g.project_ids.some(id=>ids.has(id)));let n=groups.reduce((s,g)=>s+g.n,0),profiles={};for(const scheme of ['A','B','C','D','S','E']){let counts=new Map();for(let g of groups)for(let x of g.profiles[scheme]||[])counts.set(x.category,(counts.get(x.category)||0)+x.count);profiles[scheme]=[...counts].map(([category,count])=>({category,count,denominator:n,share:n?count/n*100:0})).sort((a,b)=>b.count-a.count);}return {n,profiles,projects:projects.filter(p=>p.xhs).length};}
export function getItems(data,pois,state,projects){if(state.level==='pois')return pois.filter(p=>(!state.query||[p.name_zh,p.name_en].join(' ').toLowerCase().includes(state.query.toLowerCase()))&&(!state.district||p.district===state.district)&&(!state.interest||state.interest==='all'||p.category===state.interest));if(state.level==='projects')return projects;const ids=new Set(projects.map(p=>p.site_id));return data.sites.filter(s=>ids.has(s.site_id));}
export function resolve(data,pois,id){return data.projects.find(x=>x.project_id===id)||data.sites.find(x=>x.site_id===id)||pois.find(x=>x.poi_id===id);}
export const idOf=p=>p.project_id||p.site_id||p.poi_id;
export const isVisitEligible=p=>p.project_id?p.status_2026!=='under_construction'&&p.access_category!=='under_construction':p.site_status_2026!=='under_construction'&&p.access_category!=='under_construction'&&p.visitor?.access_category!=='under_construction';

// A direct URL must initialize the same mode, catalogue level and mobile surface as UI navigation.
export function readRoute(hash='') {
 const params=new URLSearchParams(hash.replace(/^#/,''));
 const requested=params.get('mode');
 const mode=['explore','transformations','social','architecture','routes','about'].includes(requested)?requested:'explore';
 return {storyChapter:Math.max(0,Math.min(5,Number(params.get('chapter'))||0)),storyStep:Math.max(0,Math.min(30,Number(params.get('step'))||0)),section:['story','atlas','about'].includes(params.get('section'))?params.get('section'):requested?(mode==='about'?'about':'atlas'):'story',mode,lang:params.get('lang')==='en'?'en':'zh',selected:params.get('id')||null,
  level:['social','architecture','transformations'].includes(mode)?'projects':'sites',
  theme:({transformations:'function',social:'social',routes:'access'})[mode]||'heritage',
  showPOI:!!requested&&params.get('section')!=='story'&&!['social','transformations'].includes(mode),mobilePanel:mode==='explore'?'map':'list'};
}
