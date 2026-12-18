// FuwaStream proxy untuk Cloudflare Workers. Rahasia: TOKEN_KEY (wajib), ALLOW_ORIGIN (disarankan), JAMENDO_ID, NAPSTER_KEY (opsional).
// Bagian sumber dan lirik di bawah dibuat dari kode yang sama dengan direct.js.
const enc=encodeURIComponent,location={protocol:'http:'},TE=new TextEncoder(),TD=new TextDecoder(),AU='app_name=FuwaStream';
let ENV={},KP;const ls={get:k=>({fw_jamendo:ENV.JAMENDO_ID,fw_napster:ENV.NAPSTER_KEY})[k]||''};
const jf=async u=>{const r=await fetch(u,{headers:{'user-agent':'FuwaStream/1.0'}});if(!r.ok)throw new Error('HTTP '+r.status);return r.json()},jsonp=jf;
const ls={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const bare=s=>String(s||'').replace(/\(.*?\)|\[.*?\]/g,'').replace(/\s[-–]\s.*$/,'').trim()||String(s||'');
const lead=a=>String(a||'').split(/\s*(?:,|&|\bfeat\.?|\bft\.?|\bx\b)\s*/i)[0];
const slug=s=>s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');
const mapIt=r=>r.filter(x=>x.previewUrl&&x.trackName).map(x=>({uid:'itunes:'+x.trackId,src:'itunes',title:x.trackName,artist:x.artistName||'',album:x.collectionName||'',cover:(x.artworkUrl100||'').replace('100x100','400x400'),audio:x.previewUrl,dur:(x.trackTimeMillis||0)/1000,full:0}));
const mapDz=r=>r.filter(x=>x.preview&&x.title).map(x=>({uid:'deezer:'+x.id,src:'deezer',title:x.title,artist:x.artist?.name||'',album:x.album?.title||'',cover:x.album?.cover_big||x.album?.cover_medium||'',audio:x.preview,dur:x.duration||0,full:0}));
const mapAu=r=>r.filter(x=>x.is_streamable!==false&&x.title).map(x=>({uid:'audius:'+x.id,src:'audius',title:x.title,artist:x.user?.name||'',album:x.genre||'',cover:x.artwork?.['480x480']||x.artwork?.['150x150']||'',audio:`https://api.audius.co/v1/tracks/${x.id}/stream?${AU}`,dur:x.duration||0,full:1}));
const up=u=>String(u||'').replace(/^http:/,location.protocol==='https:'?'https:':'http:');
const mapNp=r=>r.filter(x=>x.previewURL&&x.name).map(x=>({uid:'napster:'+x.id,src:'napster',title:x.name,artist:x.artistName||'',album:x.albumName||'',cover:x.albumId?'https://api.napster.com/imageserver/v2/albums/'+x.albumId+'/images/500x500.jpg':'',audio:x.previewURL,dur:x.playbackSeconds||0,full:0}));
const mapJm=r=>r.filter(x=>x.audio&&x.name).map(x=>({uid:'jamendo:'+x.id,src:'jamendo',title:x.name,artist:x.artist_name||'',album:x.album_name||'',cover:x.image||'',audio:up(x.audio),dur:+x.duration||0,full:1}));
const mapIa=r=>r.filter(x=>x.identifier&&x.title).map(x=>({uid:'archive:'+x.identifier,src:'archive',title:String(x.title),artist:[].concat(x.creator||'Arsip Internet').join(', '),album:'Internet Archive',cover:'https://archive.org/services/img/'+enc(x.identifier),audio:'ia:'+x.identifier,dur:0,full:1}));
const mapRd=r=>r.filter(x=>x.url_resolved&&x.name&&(location.protocol!=='https:'||/^https:/.test(x.url_resolved))).map(x=>({uid:'radio:'+x.stationuuid,src:'radio',title:x.name.trim(),artist:x.country||'Radio',album:(x.tags||'').split(',').slice(0,3).join(', '),cover:/^https:/.test(x.favicon||'')?x.favicon:'',audio:x.url_resolved,dur:0,full:1,live:1}));
const itu=c=>async(q,g)=>mapIt((await jf('https://itunes.apple.com/search?media=music&entity=song&limit=20&country='+c+'&term='+enc(q),g)).results||[]);
const kj=()=>enc(ls.get('fw_jamendo','')),kn=()=>enc(ls.get('fw_napster',''));
const SRC={
 itunes:{n:'iTunes',s:itu('US')},
 itunesid:{n:'iTunes Indonesia',s:itu('ID')},
 deezer:{n:'Deezer',trend:1,async s(q,g){return mapDz((await jsonp('https://api.deezer.com/search?limit=20&q='+enc(q),g)).data||[])},async t(q,g){return mapDz((await jsonp('https://api.deezer.com/chart/0/tracks?limit=20',g)).data||[])}},
 audius:{n:'Audius',trend:1,async s(q,g){return mapAu((await jf('https://api.audius.co/v1/tracks/search?'+AU+'&limit=20&query='+enc(q),g)).data||[])},async t(q,g){return mapAu((await jf('https://api.audius.co/v1/tracks/trending?'+AU+'&limit=20',g)).data||[])}},
 archive:{n:'Internet Archive',q:'jazz',async s(q,g){const w=q.replace(/[^\p{L}\p{N} ]/gu,' ').trim();if(!w)return[];return mapIa(((await jf('https://archive.org/advancedsearch.php?fl[]=identifier&fl[]=title&fl[]=creator&rows=15&output=json&q='+enc('(title:('+w+') OR creator:('+w+')) AND mediatype:audio'),g)).response||{}).docs||[])}},
 jamendo:{n:'Jamendo',need:'fw_jamendo',trend:1,async s(q,g){return mapJm((await jf('https://api.jamendo.com/v3.0/tracks/?format=json&limit=20&audioformat=mp32&client_id='+kj()+'&search='+enc(q),g)).results||[])},async t(q,g){return mapJm((await jf('https://api.jamendo.com/v3.0/tracks/?format=json&limit=20&audioformat=mp32&order=popularity_week&client_id='+kj(),g)).results||[])}},
 napster:{n:'Napster',need:'fw_napster',trend:1,async s(q,g){return mapNp((((await jf('https://api.napster.com/v2.2/search?type=track&per_type_limit=20&apikey='+kn()+'&query='+enc(q),g)).search||{}).data||{}).tracks||[])},async t(q,g){return mapNp((await jf('https://api.napster.com/v2.2/tracks/top?limit=20&apikey='+kn(),g)).tracks||[])}},
 radio:{n:'Radio langsung',opt:1,q:'jazz',async s(q,g){return mapRd(await jf('https://de1.api.radio-browser.info/json/stations/search?hidebroken=true&order=clickcount&reverse=true&limit=20&name='+enc(q),g))}}
};

const resolveIa=async id=>{const j=await jf('https://archive.org/metadata/'+enc(id),undefined,12000),fs=j.files||[],f=fs.find(x=>x.format==='VBR MP3')||fs.find(x=>/\.mp3$/i.test(x.name));if(!f)throw new Error('mp3 tidak ada');return'https://archive.org/download/'+enc(id)+'/'+f.name.split('/').map(enc).join('/')};

async function fetchLy(title,artist){const ti=bare(title),ar=lead(artist),sa=slug(ar);
 try{const j=await jf(`https://lrclib.net/api/search?track_name=${enc(ti)}&artist_name=${enc(ar)}`);
  const ok=(Array.isArray(j)?j:[]).filter(x=>{const a=slug(x.artistName||'');return a&&sa&&(a.includes(sa)||sa.includes(a))});
  const h=ok.find(x=>x.syncedLyrics)||ok.find(x=>x.plainLyrics);
  if(h)return{lrc:h.syncedLyrics||null,plain:h.plainLyrics||'',from:'LRCLIB'}}catch{}
 for(const[u,n]of[[`https://lyrist.vercel.app/api/${enc(ti)}/${enc(ar)}`,'Lyrist'],[`https://api.lyrics.ovh/v1/${enc(ar)}/${enc(ti)}`,'lyrics.ovh']])
  try{const j=await jf(u);if(j.lyrics&&j.lyrics.trim())return{lrc:null,plain:j.lyrics.trim(),from:n}}catch{}
 return null}


const on=n=>!SRC[n].need||!!ls.get(SRC[n].need);
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const ck=()=>KP||(KP=(async()=>crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',TE.encode(ENV.TOKEN_KEY)),'AES-GCM',false,['encrypt','decrypt']))());
async function seal(u){const p=TE.encode((Math.ceil(Date.now()/36e5)+6)*36e5+'|'+u),iv=(await crypto.subtle.digest('SHA-256',p)).slice(0,12);return b64(iv)+b64(await crypto.subtle.encrypt({name:'AES-GCM',iv},await ck(),p))}
async function open(t){try{const p=TD.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(t.slice(0,16))},await ck(),unb64(t.slice(16)))),i=p.indexOf('|');return+p.slice(0,i)<Date.now()?null:p.slice(i+1)}catch{return null}}
const okHost=u=>{try{const x=new URL(u);return/^https?:$/.test(x.protocol)&&!x.username&&!/^(localhost$|\[|127\.|10\.|0\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(x.hostname)}catch{return false}};
export default{async fetch(req,env){ENV=env;
 const u=new URL(req.url),al=env.ALLOW_ORIGIN||'*',o=req.headers.get('origin'),p=u.pathname;
 const H={'access-control-allow-origin':al,'access-control-allow-headers':'range','access-control-expose-headers':'content-length,content-range,accept-ranges','vary':'origin','x-content-type-options':'nosniff','referrer-policy':'no-referrer'};
 const R=(b,s=200,h={})=>new Response(b,{status:s,headers:{...H,...h}}),J=(x,s=200)=>R(JSON.stringify(x),s,{'content-type':'application/json','cache-control':s===200?'public, max-age=300':'no-store'});
 if(!env.TOKEN_KEY)return R('TOKEN_KEY belum diatur',500);
 if(req.method==='OPTIONS')return R(null,204);
 if(req.method!=='GET'&&req.method!=='HEAD')return R('metode tidak diizinkan',405);
 if(p==='/')return R('FuwaStream proxy aktif');
 if(p.startsWith('/api/')){
  if(al!=='*'&&o&&o!==al)return R('asal tidak diizinkan',403);
  const id=u.searchParams.get('src')||'',q=(u.searchParams.get('q')||'').slice(0,100).trim();
  try{
   if(p==='/api/cfg')return J({src:Object.keys(SRC).map(k=>({id:k,n:SRC[k].n,q:SRC[k].q,trend:!!SRC[k].trend,opt:!!SRC[k].opt,on:on(k)}))});
   if(p==='/api/l'){const t=(u.searchParams.get('title')||'').slice(0,150);return J(t?await fetchLy(t,(u.searchParams.get('artist')||'').slice(0,150)):null)}
   if((p==='/api/s'||p==='/api/t')&&SRC[id]&&on(id)){
    const A=p==='/api/s'?(q?await SRC[id].s(q):[]):(SRC[id].t?await SRC[id].t(q):[]);
    return J(await Promise.all(A.slice(0,40).map(async x=>({...x,audio:u.origin+'/s/'+await seal(x.audio),cover:x.cover?u.origin+'/c/'+await seal(x.cover):''}))))}
   return J({error:'tidak ditemukan'},404)
  }catch{return J({error:'sumber gagal'},502)}}
 const m=/^\/([sc])\/([\w-]+)$/.exec(p);
 if(m){let t=await open(m[2]);if(t&&t.startsWith('ia:'))try{t=await resolveIa(t.slice(3))}catch{t=null}
  if(!t||!okHost(t))return R('tautan tidak berlaku',403);
  const rg=req.headers.get('range'),r=await fetch(t,{headers:{...(rg?{range:rg}:{}),'user-agent':'FuwaStream/1.0'},redirect:'follow'}),ct=r.headers.get('content-type')||'';
  if(!r.ok)return R('hulu gagal',502);
  if(m[1]==='c'&&!/^image\//.test(ct))return R('bukan gambar',415);
  const h={'content-type':ct,'cache-control':m[1]==='c'?'public, max-age=86400':'private, max-age=3600'};
  for(const k of['content-length','content-range','accept-ranges'])if(r.headers.get(k))h[k]=r.headers.get(k);
  return R(req.method==='HEAD'?null:r.body,r.status,h)}
 return R('tidak ditemukan',404)}};
