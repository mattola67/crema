import http from 'node:http';
import {readFile, stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const env=process.env;
try { for (const line of (await readFile(new URL('./crema-settings.txt',import.meta.url),'utf8')).split(/\r?\n/)) { const i=line.indexOf('='); if(i<1)continue; const name=line.slice(0,i).trim(),value=line.slice(i+1).trim(); if(/^[A-Z_]+$/.test(name)&&value&&!env[name])env[name]=value; } } catch {}
const production=env.NODE_ENV==='production';
const page=production?null:await readFile(new URL('./index.html',import.meta.url));
const distRoot=path.resolve(fileURLToPath(new URL('./dist/',import.meta.url)));
const mimeTypes={'.css':'text/css; charset=utf-8','.html':'text/html; charset=utf-8','.ico':'image/x-icon','.jpeg':'image/jpeg','.jpg':'image/jpeg','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.woff':'font/woff','.woff2':'font/woff2'};
const examples=['Зёрна на углу','Тихий помол','Два эспрессо','После дождя'].map((name,i)=>({name,id:'demo'+i,source:'Демо',address:['Улица Вязов, 12','Садовая, 7','Береговая, 18','Площадь Маяка, 2'][i],rating:[4.8,4.6,4.9,4.7][i],count:[64,21,103,12][i],site:i===2?'https://example.org':'',date:i%2?new Date(Date.now()-86400000*(i+3)).toISOString().slice(0,10):null}));
async function json(url,options={}){const r=await fetch(url,{...options,signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('HTTP '+r.status);return r.json()}
const providers={
 '2ГИС':[env.DGIS_KEY,async(q,{openedAfter,withoutSite})=>{
  const params=new URLSearchParams({q,type:'branch',key:env.DGIS_KEY,fields:'items.contact_groups,items.reviews'});
  if(openedAfter)params.set('opened_after_date',openedAfter);
  if(withoutSite)params.set('has_website','false');
  const data=await json('https://catalog.api.2gis.com/3.0/items?'+params);
  if(data.meta?.code!==200)throw Error('2GIS API '+data.meta?.code);
  const unique=new Map();for(const v of data.result?.items||[]){const contacts=(v.contact_groups||[]).flatMap(g=>g.contacts||[]);const site=contacts.find(c=>c.type==='website')?.value;const row={id:'dg'+v.id,name:v.name,address:v.address_name,site,rating:v.reviews?.general_rating,count:v.reviews?.general_review_count,link:'https://2gis.ru/firm/'+encodeURIComponent(v.id),date:v.opened_at||v.opening_date||null};if(!withoutSite||!row.site)unique.set(row.id,row)}return [...unique.values()]
 }]
};
const cache=new Map();let busy=0,last=0;
const server=http.createServer(async(req,res)=>{
 const u=new URL(req.url,'http://localhost');
 if(u.pathname!=='/search'){
  if(!production){if(u.pathname==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(page)}res.writeHead(404);return res.end()}
  try{
   let requested;try{requested=decodeURIComponent(u.pathname)}catch{res.writeHead(400);return res.end()}
   let filename=path.resolve(distRoot,'.'+requested);
   if(filename!==distRoot&&!filename.startsWith(distRoot+path.sep)){res.writeHead(403);return res.end()}
   try{if(!(await stat(filename)).isFile())filename=path.join(distRoot,'index.html')}catch{filename=path.join(distRoot,'index.html')}
   const body=await readFile(filename);res.setHeader('Content-Type',mimeTypes[path.extname(filename)]||'application/octet-stream');res.setHeader('X-Content-Type-Options','nosniff');return res.end(body)
  }catch{res.writeHead(404);return res.end()}
 }
 res.setHeader('Content-Type','application/json; charset=utf-8');
 const q=(u.searchParams.get('q')||'').trim().slice(0,140);
 if(!q)return res.end(JSON.stringify({rows:[]}));
 if(!env.DGIS_KEY)return res.end(JSON.stringify({configured:false,demo:true,rows:examples}));
 const openedAfter=u.searchParams.get('openedAfter')||'';
 const withoutSite=u.searchParams.get('withoutSite')==='1';
 const cacheKey=JSON.stringify({q,openedAfter,withoutSite});
 if(cache.get(cacheKey)?.until>Date.now())return res.end(cache.get(cacheKey).body);
 if(busy>=2||Date.now()-last<1500){res.writeHead(429);return res.end(JSON.stringify({error:'Подожди немного'}))}
 busy++;last=Date.now();
 try{
  const rows=await providers['2ГИС'][1](q,{openedAfter,withoutSite});
  const body=JSON.stringify({rows,source:'2ГИС'});
  if(cache.size>=100)cache.clear();cache.set(cacheKey,{body,until:Date.now()+60000});res.end(body)
 }catch(error){res.writeHead(502);res.end(JSON.stringify({error:String(error.message||'Ошибка 2ГИС').slice(0,180)}))}
 finally{busy--}
});
server.listen(Number(env.PORT||3017),env.HOST||(production?'0.0.0.0':'127.0.0.1'));
if(env.TELEGRAM_BOT_TOKEN&&env.PUBLIC_URL){const url=new URL(env.PUBLIC_URL);if(url.protocol!=='https:')throw Error('PUBLIC_URL требует HTTPS');json('https://api.telegram.org/bot'+env.TELEGRAM_BOT_TOKEN+'/setChatMenuButton',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({menu_button:{type:'web_app',text:'Открыть Crema',web_app:{url:url.href}}})}).then(()=>console.log('Меню Telegram подключено')).catch(()=>console.error('Не удалось подключить меню Telegram'))}
