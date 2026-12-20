// Prefer official URI coordinate flags: WGS84 is converted by the map provider.
// No unofficial local GCJ-02/BD-09 mathematical approximation is used.
const query=obj=>new URLSearchParams(Object.entries(obj).filter(([,v])=>v!==null&&v!==undefined)).toString();
export function pointLink(item,provider='amap',native=false){if(item.lon==null)return null;if(provider==='amap')return 'https://uri.amap.com/marker?'+query({position:`${item.lon},${item.lat}`,name:item.name_zh,coordinate:'wgs84',src:'RE:SHANGHAI',callnative:native?1:0});return (native?'baidumap://map/marker?':'https://api.map.baidu.com/marker?')+query({location:`${item.lat},${item.lon}`,title:item.name_zh,content:item.address||item.name_zh,coord_type:'wgs84',output:'html',src:'webapp.reshanghai.atlas'});}
export function routeLink(to,from,provider='amap',mode='walk',native=true,platform='android'){if(to.lon==null||from&&from.lon==null)return null;
 if(provider==='amap'){
  if(!native)return pointLink(to,'amap',false); // URI Web route lacks a documented WGS84 switch; destination fallback is explicit in the UI.
  const base=platform==='ios'?'iosamap://path?':'amapuri://route/plan/?';
  return base+query({sourceApplication:'RE:SHANGHAI',slat:from?.lat,slon:from?.lon,sname:from?.name_zh,dlat:to.lat,dlon:to.lon,dname:to.name_zh,dev:1,t:{car:0,transit:1,walk:2,ride:3}[mode],m:0});
 }
 const baiduMode={car:'driving',transit:'transit',walk:'walking',ride:'riding'}[mode];
 if(!native&&mode==='ride')return pointLink(to,'baidu',false); // Cycling is app-only in this implementation.
 return (native?'baidumap://map/direction?':'https://api.map.baidu.com/direction?')+query({origin:from?`name:${from.name_zh}|latlng:${from.lat},${from.lon}`:'我的位置',destination:`name:${to.name_zh}|latlng:${to.lat},${to.lon}`,mode:baiduMode,region:'上海',coord_type:'wgs84',output:native?undefined:'html',src:'webapp.reshanghai.atlas'});
}
export const platform=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)?'ios':'android';
