// Self-contained SVG/PNG exports. The legacy synchronous SVG API works after atlas.ready.
let styles='';
const faces=[['Space Grotesk','space-grotesk.ttf','300 700'],['Inter','inter.ttf','100 900'],['Noto Sans SC','noto-sans-sc.ttf','100 900'],['IBM Plex Mono','ibm-plex-mono.ttf','400']];
export const fontExportReady=Promise.all(faces.map(async([family,file,weight])=>{
 const response=await fetch('./public/fonts/'+file);if(!response.ok)throw Error('Local font missing: '+file);
 const bytes=new Uint8Array(await response.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
 return `@font-face{font-family:"${family}";src:url(data:font/ttf;base64,${btoa(binary)}) format("truetype");font-weight:${weight};font-style:normal}`;
})).then(faces=>{styles=faces.join('');});
export function embeddedFontStyle(){return `<style>${styles}svg{font-family:Inter,"Noto Sans SC",sans-serif;font-weight:400}</style>`;}
