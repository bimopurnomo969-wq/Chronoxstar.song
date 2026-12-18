// Mesin sumber langsung: memanggil API publik dari browser. Hapus file ini jika memakai mode proxy.
(()=>{'use strict';
const enc=encodeURIComponent;
const ls={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const bare=s=>String(s||'').replace(/\(.*?\)|\[.*?\]/g,'').replace(/\s[-–]\s.*$/,'').trim()||String(s||'');
const lead=a=>String(a||'').split(/\s*(?:,|&|\bfeat\.?|\bft\.?|\bx\b)\s*/i)[0];
const slug=s=>s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');
/* ===== Jaringan: timeout + abort supaya tidak lag ===== */
const jf=async(u,sig,ms=7000)=>{const c=new AbortController(),to=setTimeout(()=>c.abort(),ms),f=()=>c.abort();sig?.addEventListener('abort',f,{once:true});try{const r=await fetch(u,{signal:c.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!r.ok)throw new Error('HTTP '+r.status);return await r.json()}catch(e){throw e.name==='AbortError'?new Error(sig?.aborted?'dibatalkan':'timeout'):e}finally{clearTimeout(to);sig?.removeEventListener('abort',f)}};
const jsonp=(u,sig,ms=7000)=>new Promise((ok,no)=>{const n='_fw'+Date.now()+Math.random().toString(36).slice(2,7),s=document.createElement('script');let d=0,to;const end=()=>{d=1;clearTimeout(to);delete window[n];s.remove()};to=setTimeout(()=>{end();no(new Error('timeout'))},ms);window[n]=x=>{end();ok(x)};s.onerror=()=>{end();no(new Error('jaringan'))};sig?.addEventListener('abort',()=>{if(!d){end();no(new Error('dibatalkan'))}},{once:true});s.src=u+(u.includes('?')?'&':'?')+'output=jsonp&callback='+n;document.head.appendChild(s)});

/* ===== Sumber lagu (3 API, hasil dinormalkan ke satu bentuk) ===== */
const AU='app_name=FuwaStream';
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

const names=Object.keys(SRC),meta={};for(const n of names){const S=SRC[n];meta[n]={n:S.n,q:S.q,trend:!!S.trend,opt:!!S.opt,need:S.need}}
window.FuwaDirect={names,meta,keys:1,mapRd,ready:n=>!SRC[n].need||!!ls.get(SRC[n].need,''),search:(n,q,g)=>SRC[n].s(q,g),trend:(n,q,g)=>SRC[n].t(q,g),lyrics:fetchLy,resolve:u=>resolveIa(u.slice(3))};
})();
