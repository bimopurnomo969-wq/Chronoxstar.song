(()=>{'use strict';try{if(top!==self)document.documentElement.style.display='none'}catch{document.documentElement.style.display='none'}
const $=s=>document.querySelector(s),enc=encodeURIComponent;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=s=>{s=Math.max(0,Math.floor(+s||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const ls={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const bare=s=>String(s||'').replace(/\(.*?\)|\[.*?\]/g,'').replace(/\s[-–]\s.*$/,'').trim()||String(s||'');
const lead=a=>String(a||'').split(/\s*(?:,|&|\bfeat\.?|\bft\.?|\bx\b)\s*/i)[0];
const slug=s=>s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');
const key=t=>slug(bare(t.title))+'|'+slug(lead(t.artist));
const hue=s=>Math.abs([...String(s)].reduce((a,c)=>(a*31+c.charCodeAt(0))|0,7))%360;
const okUrl=u=>typeof u==='string'&&(/^https:\/\//.test(u)||location.protocol!=='https:'&&/^http:\/\//.test(u));
const toast=m=>{const e=$('#toast');e.textContent=m;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2800)};
const cov=(t,c='')=>`<div class="c ${c}" style="--hu:${hue(t.title)}"><i>${esc((t.title||'♪')[0])}</i>${okUrl(t.cover)?`<img loading="lazy" decoding="async" referrerpolicy="no-referrer" src="${esc(t.cover)}" alt="">`:''}</div>`;

const jf=async(u,sig,ms=9000)=>{const c=new AbortController(),to=setTimeout(()=>c.abort(),ms),f=()=>c.abort();sig&&sig.addEventListener('abort',f,{once:true});try{const r=await fetch(u,{signal:c.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!r.ok)throw new Error('HTTP '+r.status);return await r.json()}catch(e){throw e.name==='AbortError'?new Error(sig&&sig.aborted?'dibatalkan':'timeout'):e}finally{clearTimeout(to);sig&&sig.removeEventListener('abort',f)}};
const RANK={audius:0,jamendo:0,archive:1,deezer:2,napster:3,itunes:3,radio:4};
let E,names=[],ready=()=>0,act=()=>[];const lbl=n=>(E&&E.meta[n]&&E.meta[n].n)||n;
async function proxyEngine(base){base=base.replace(/\/+$/,'');const c=await jf(base+'/api/cfg');if(!c||!Array.isArray(c.src))throw new Error('proxy tidak valid');const meta={},on=new Set();
 for(const x of c.src){meta[x.id]={n:String(x.n),q:x.q,trend:!!x.trend,opt:!!x.opt};if(x.on)on.add(x.id)}
 return{names:c.src.map(x=>x.id),meta,keys:0,ready:n=>on.has(n),search:(n,q,g)=>jf(base+'/api/s?src='+enc(n)+'&q='+enc(q),g),trend:(n,q,g)=>jf(base+'/api/t?src='+enc(n),g),lyrics:(t,a)=>jf(base+'/api/l?title='+enc(t)+'&artist='+enc(a)).catch(()=>null),resolve:async u=>u}}
const loadJs=s=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=s;e.onload=ok;e.onerror=()=>no(new Error('gagal memuat '+s));document.head.appendChild(e)});
/* ===== Anti-tumpuk: gabung lagu sama dari banyak sumber jadi satu ===== */
const inter=ls_=>{const o=[],n=Math.max(0,...ls_.map(l=>l.length));for(let i=0;i<n;i++)for(const l of ls_)if(l[i])o.push(l[i]);return o};
const merge=list=>{const m=new Map();for(const t of list){const k=key(t),o=m.get(k);if(!o){m.set(k,{...t,alts:[]});continue}
 const w=RANK[t.src]<RANK[o.src]?t:o,l=w===t?o:t,alts=[...(o.alts||[])];
 if(w===t&&!alts.some(a=>a.src===o.src))alts.push({src:o.src,audio:o.audio});
 if(w===o&&t.src!==o.src&&!alts.some(a=>a.src===t.src))alts.push({src:t.src,audio:t.audio});
 m.set(k,{...w,cover:w.cover||l.cover,album:w.album||l.album,dur:w.dur||l.dur,alts:alts.filter(a=>a.src!==w.src)})}return[...m.values()]};
const cache=new Map();let ctl;
async function fetchAll(kind,q,ns,upd){ctl?.abort();const c=ctl=new AbortController(),res={},st={};let pend=0;
 const flush=()=>{clearTimeout(pend);pend=0;if(!c.signal.aborted)upd(merge(inter(ns.map(x=>res[x]||[]))).slice(0,60),st,Object.keys(st).length===ns.length)};
 if(!ns.length)return upd([],st,true);
 await Promise.all(ns.map(async n=>{const k=kind+'|'+n+'|'+q,t0=performance.now();let r=cache.get(k);
  try{r=r||await E[kind==='s'?'search':'trend'](n,q,c.signal);if(cache.size>80)cache.delete(cache.keys().next().value);cache.set(k,r);st[n]={ok:1,n:r.length,ms:Math.round(performance.now()-t0)}}
  catch(e){if(c.signal.aborted)return;r=[];st[n]={ok:0,e:e.message}}
  res[n]=r;Object.keys(st).length===ns.length?flush():pend||(pend=setTimeout(flush,80))}))}

/* ===== Lirik: LRCLIB (sinkron) lalu lyrics.ovh ===== */
const parseLrc=s=>s.split('\n').flatMap(l=>{const m=[...l.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)],x=l.replace(/\[.*?\]/g,'').trim();return m.map(a=>({t:+a[1]*60+ +a[2],s:x}))}).filter(o=>o.s).sort((a,b)=>a.t-b.t);
async function fetchLy(t){const r=await E.lyrics(t.title,t.artist);if(!r||typeof r!=='object')return null;
 const syn=typeof r.lrc==='string'&&r.lrc?parseLrc(r.lrc):null,plain=typeof r.plain==='string'?r.plain:'';if(!plain&&!(syn&&syn.length))return null;
 return{syn:syn&&syn.length?syn:null,plain:plain||syn.map(x=>x.s).join('\n'),from:String(r.from||'')}}


/* ===== Data pengguna ===== */
const clean=a=>Array.isArray(a)?a.filter(t=>t&&typeof t==='object'&&typeof t.uid==='string'&&typeof t.title==='string'&&typeof t.artist==='string'&&typeof t.audio==='string'&&(okUrl(t.audio)||/^ia:/.test(t.audio))).slice(0,500):[];
let liked=clean(ls.get('fw_liked',[])),recent=clean(ls.get('fw_recent',[]));
const isLiked=t=>liked.some(x=>x.uid===t.uid);
function like(t){const k=liked.findIndex(x=>x.uid===t.uid);k<0?liked.unshift(t):liked.splice(k,1);liked=liked.slice(0,500);ls.set('fw_liked',liked);syncLikes();toast(k<0?'Ditambahkan ke Disukai':'Dihapus dari Disukai')}
function syncLikes(){document.querySelectorAll('.lk').forEach(b=>{const u=b.id==='plk'?cur?.uid:b.closest('[data-u]')?.dataset.u,o=liked.some(x=>x.uid===u);b.classList.toggle('on',o);b.textContent=o?'♥':'♡'})}

/* ===== Pemutar ===== */
const A=new Audio();A.preload='auto';
let Q=[],qi=-1,cur=null,altI=0,shuf=0,rep=0,fails=0,full=0,seeking=0,L=null,li=-1,lreq=0;const lc=new Map();
let stok=0;
async function setSrc(u,f){const k=++stok;full=f;if(L)renderLy();let url=u;
 if(u.startsWith('ia:'))try{url=await E.resolve(u)}catch{if(k===stok)A.onerror();return}
 if(k!==stok)return;if(!okUrl(url))return A.onerror();A.src=url;A.play().catch(e=>{if(e.name==='NotAllowedError')toast('Tekan tombol putar')})}
function play(list,i){Q=list.slice();qi=i;load()}
function load(){const t=Q[qi];if(!t)return;cur=t;altI=0;L=t.live?0:null;li=-1;$('#sk').disabled=!!t.live;$('#sk').value=0;$('#tc').textContent='0:00';$('#td').textContent=t.live?'Live':fmt(t.dur);setSrc(t.audio,t.full);paintNP();
 recent=[t,...recent.filter(x=>x.uid!==t.uid)].slice(0,50);ls.set('fw_recent',recent);t.live?renderLy():getLyrics(t);marks()}
function next(auto){if(!Q.length)return;let n;if(shuf&&Q.length>1){do n=Math.random()*Q.length|0;while(n===qi)}else n=qi+1;
 if(n>=Q.length){if(rep===1||!auto)n=0;else{A.pause();return}}qi=n;load()}
function prev(){if(A.currentTime>3||qi<=0){A.currentTime=0;return}qi--;load()}
const pp=()=>{$('#pp').textContent=A.paused?'▶':'❚❚'};
A.onended=()=>rep===2?(A.currentTime=0,A.play().catch(()=>{})):next(1);
A.onerror=()=>{if(!cur)return;const a=(cur.alts||[])[altI++];
 if(a){toast('Beralih ke '+lbl(a.src));setSrc(a.audio,a.src==='audius')}
 else if(++fails<4){toast('Lagu tidak bisa diputar, dilewati');next(1)}else{toast('Gagal memutar. Periksa koneksi internet.');A.pause()}};
A.onplaying=()=>{fails=0;pp()};A.onpause=pp;A.onloadedmetadata=tick;A.ontimeupdate=tick;
function tick(){const d=isFinite(A.duration)?A.duration:0,c=A.currentTime||0;
 if(!seeking){$('#tc').textContent=fmt(c);if(d)$('#sk').value=c/d*1000}
 $('#td').textContent=cur?.live?'Live':fmt(d||cur?.dur);if(full&&L?.syn)hl(c)}
function hl(c){let i=-1;const s=L.syn;for(let k=0;k<s.length&&s[k].t<=c;k++)i=k;if(i===li)return;li=i;
 const ps=$('#lb').querySelectorAll('p[data-t]');ps.forEach((p,k)=>p.classList.toggle('on',k===i));ps[i]?.scrollIntoView({block:'center',behavior:'smooth'})}
function paintNP(){const t=cur;
 $('#np').innerHTML=t?`${cov(t,'sm')}<div class="ti"><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></div><button id="plk" class="lk" aria-label="Suka">♡</button>`:'<span class="dim">Pilih lagu untuk mulai</span>';
 $('#lh').innerHTML=t?`${cov(t,'big')}<h2>${esc(t.title)}</h2><p class="dim">${esc(t.artist)}${t.album?' – '+esc(t.album):''}</p>`:'';
 if(t&&'mediaSession' in navigator)try{navigator.mediaSession.metadata=new MediaMetadata({title:t.title,artist:t.artist,album:t.album,artwork:t.cover?[{src:t.cover}]:[]})}catch{}syncLikes()}
function marks(){document.querySelectorAll('.r').forEach(r=>r.classList.toggle('now',r.dataset.u===cur?.uid))}
async function getLyrics(t){const id=++lreq;renderLy();let r=lc.get(t.uid);if(r===undefined){r=await fetchLy(t)||0;lc.set(t.uid,r);if(lc.size>100)lc.delete(lc.keys().next().value)}if(id!==lreq)return;L=r;renderLy()}
function renderLy(){const b=$('#lb');
 if(!cur){b.innerHTML='<p class="dim">Pilih lagu untuk melihat lirik.</p>';return}
 if(L===null){b.innerHTML='<p class="dim">Memuat lirik…</p>';return}
 if(L===0){b.innerHTML=`<p class="dim">${cur.live?'Radio langsung tidak memiliki lirik.':'Lirik tidak ditemukan untuk lagu ini.'}</p>`;return}
 if(L.syn&&full){b.innerHTML=L.syn.map(l=>`<p data-t="${l.t}">${esc(l.s)}</p>`).join('');li=-1;tick()}
 else b.innerHTML=(L.syn?'<p class="dim" style="font-size:12px;font-weight:400;cursor:auto">Pratinjau 30 detik diambil dari tengah lagu, jadi lirik tidak disinkronkan.</p>':'')+`<pre>${esc(L.plain)}</pre>`;
 b.insertAdjacentHTML('beforeend',`<small>Sumber lirik: ${esc(L.from)}</small>`)}
$('#lb').addEventListener('click',e=>{const p=e.target.closest('p[data-t]');if(p&&full&&isFinite(A.duration))A.currentTime=+p.dataset.t});
$('#pp').onclick=()=>{if(!cur)return toast('Pilih lagu dulu');A.paused?A.play().catch(()=>{}):A.pause()};
$('#nx').onclick=()=>next();$('#pv').onclick=prev;
$('#sh').onclick=e=>{shuf=!shuf;e.currentTarget.classList.toggle('on',shuf)};
$('#rp').onclick=e=>{rep=(rep+1)%3;e.currentTarget.classList.toggle('on',rep>0);e.currentTarget.textContent=rep===2?'↻¹':'↻'};
$('#sk').oninput=e=>{seeking=1;const d=A.duration;if(isFinite(d))$('#tc').textContent=fmt(e.target.value/1000*d)};
$('#sk').onchange=e=>{const d=A.duration;if(isFinite(d))A.currentTime=e.target.value/1000*d;seeking=0};
A.volume=ls.get('fw_vol',80)/100;$('#vo').value=A.volume*100;
$('#vo').oninput=e=>{A.volume=e.target.value/100;A.muted=false;ls.set('fw_vol',+e.target.value)};
$('#mu').onclick=()=>{A.muted=!A.muted;$('#mu').textContent=A.muted?'×':'♪'};
const lyr=v=>$('#app').classList.toggle('lyr',v);
$('#ly').onclick=()=>lyr(!$('#app').classList.contains('lyr'));$('#cl').onclick=()=>lyr(false);
$('#np').addEventListener('click',e=>{if(e.target.closest('#plk')){if(cur)like(cur)}else if(cur)lyr(true)});
if('mediaSession' in navigator)for(const[a,f]of[['play',()=>A.play()],['pause',()=>A.pause()],['previoustrack',prev],['nexttrack',()=>next()]])try{navigator.mediaSession.setActionHandler(a,f)}catch{}
addEventListener('keydown',e=>{const tg=e.target.tagName,rg=e.target.type==='range';if(!cur||tg==='TEXTAREA'||tg==='INPUT'&&!rg)return;
 if(e.code==='Space'){if(tg==='BUTTON')return;e.preventDefault();A.paused?A.play().catch(()=>{}):A.pause()}
 else if(e.code==='ArrowRight'&&!rg&&!cur.live)A.currentTime+=5;else if(e.code==='ArrowLeft'&&!rg&&!cur.live)A.currentTime-=5;
 else if(e.key==='n')next();else if(e.key==='p')prev();else if(e.key==='l')like(cur)});

/* ===== Tampilan ===== */
const V=$('#view');let view='home',flt='all',qq='',curList=[];
const skel=n=>'<div class="sk">'+'<i></i>'.repeat(n)+'</div>';
const row=(t,i)=>`<div class="r${cur&&cur.uid===t.uid?' now':''}" tabindex="0" data-u="${esc(t.uid)}" data-i="${i}"><span class="n">${i+1}</span><div class="t2">${cov(t)}<div class="ti"><b>${esc(t.title)}</b><small><span class="bg">${t.live?'Live':t.full?'Penuh':'30 dtk'}</span>${esc(t.artist)}</small></div></div><span class="al">${esc(t.album)}</span><button class="lk${isLiked(t)?' on':''}" aria-label="Suka">${isLiked(t)?'♥':'♡'}</button><button class="qa" aria-label="Tambah ke antrean">+</button><span class="du">${t.dur?fmt(t.dur):''}</span></div>`;
const list=l=>l.map(row).join('');
const errBox=st=>`<p class="dim">Tidak ada hasil.${Object.values(st).length&&Object.values(st).every(s=>!s.ok)?' Semua sumber gagal dihubungi. Periksa koneksi internet, dan buka file ini langsung di browser atau hosting sendiri, bukan dari pratinjau terbatas.':''}</p>`;
function nav(v){ctl?.abort();view=v;document.querySelectorAll('#side [data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===v));$('#main').scrollTop=0;render()}
function render(){({home,search:searchView,test:testView}[view]||libView)()}
function home(){const h=new Date().getHours(),g=h<11?'Selamat pagi':h<15?'Selamat siang':h<19?'Selamat sore':'Selamat malam';
 const G=['Pop','Rock','Lo-fi','Hip hop','Jazz','EDM','Indie','K-pop','Dangdut','Akustik','Klasik','Reggae'];
 V.innerHTML=`<h1>${g}</h1><div class="gr">${G.map((x,i)=>`<button class="g" data-g="${x}" style="--hu:${i*30}">${x}</button>`).join('')}</div><h2>Sedang populer</h2><div id="hl">${skel(8)}</div>`;
 fetchAll('t','',names.filter(n=>E.meta[n].trend&&ready(n)),(l,st,done)=>{if(view!=='home')return;curList=l;$('#hl').innerHTML=l.length?list(l):done?errBox(st):skel(8)})}
function libView(){const arr={liked,recent,queue:Q}[view],T={liked:'Lagu disukai',recent:'Terakhir diputar',queue:'Antrean'}[view];curList=arr;
 V.innerHTML=`<h1>${T}</h1>`+(arr.length?list(arr):'<p class="dim">Belum ada lagu. Cari lagu lalu tekan ♡ atau +.</p>')}
function searchView(){V.innerHTML=`<div class="ch">${['all',...names].map(n=>`<button data-f="${esc(n)}" class="${flt===n?'on':''}">${esc(n==='all'?'Semua':lbl(n))}</button>`).join('')}</div><div id="meta"></div><div id="sl"></div>`;
 if(!qq)$('#sl').innerHTML='<p class="dim">Ketik judul lagu, artis, atau album.</p>';else doSearch()}
function doSearch(){const q=qq;if(flt!=='all'&&!ready(flt)){$('#sl').innerHTML='<p class="dim">Sumber ini butuh kunci API. Isi di menu Tes API.</p>';return}$('#sl').innerHTML=skel(8);$('#meta').innerHTML='';
 fetchAll('s',q,flt==='all'?act():[flt],(l,st,done)=>{if(view!=='search'||q!==qq)return;curList=l;
  $('#meta').innerHTML=Object.entries(st).map(([n,s])=>`<span class="${s.ok?'ok':'bad'}">${esc(lbl(n))}: ${s.ok?s.n+' lagu, '+s.ms+' ms':'gagal: '+esc(s.e)}</span>`).join('')+`<span>${l.length} lagu unik</span>`;
  $('#sl').innerHTML=l.length?list(l):done?errBox(st):skel(8)})}
let dt;$('#q').addEventListener('input',e=>{clearTimeout(dt);dt=setTimeout(()=>{qq=e.target.value.trim().slice(0,100);if(!qq){if(view==='search')nav('home');return}view==='search'?doSearch():nav('search')},350)});
V.addEventListener('click',e=>{
 const g=e.target.closest('[data-g]');if(g){$('#q').value=qq=g.dataset.g;flt='all';return nav('search')}
 const f=e.target.closest('[data-f]');if(f){flt=f.dataset.f;return searchView()}
 if(e.target.id==='go')return runTests();
 const r=e.target.closest('.r');if(!r)return;const i=+r.dataset.i,t=curList[i];if(!t)return;
 if(e.target.closest('.lk'))return like(t);
 if(e.target.closest('.qa')){Q.push(t);if(qi<0){qi=0;load()}if(view==='queue')libView();return toast('Ditambahkan ke antrean')}
 if(view==='queue'){qi=i;load()}else play(curList,i)});
V.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.classList.contains('r'))e.target.click()});
$('#side').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b)nav(b.dataset.v)});

/* ===== Tes API dan nilai ===== */
function testView(){V.innerHTML='<h1>Tes API dan nilai</h1><p class="dim">Menguji sumber lagu, pencarian, lirik, cover, dan logika pemutar. Nilai adalah jumlah tes yang lulus.</p><button class="bt" id="go">Jalankan tes</button><div id="tr"></div><div id="kk"><h2>Kunci API opsional</h2><p class="dim">Jamendo dan Napster gratis. Daftar di situs developer mereka, lalu tempel kuncinya agar sumber itu aktif.</p><input class="ky" data-k="fw_jamendo" placeholder="Jamendo client_id" aria-label="Jamendo"><input class="ky" data-k="fw_napster" placeholder="Napster apikey" aria-label="Napster"></div>';
 if(!E.keys)$('#kk').remove();else document.querySelectorAll('.ky').forEach(i=>i.value=ls.get(i.dataset.k,''))}
V.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.k;if(k){ls.set(k,e.target.value.trim());cache.clear();toast('Kunci disimpan')}});
async function runTests(){const R=[],btn=$('#go');btn.disabled=true;
 const d=()=>{const o=$('#tr');if(!o)return;const v=R.filter(r=>r.ok!==null),p=v.filter(r=>r.ok).length;o.innerHTML=`<div class="sc">Nilai: ${p}/${v.length} lulus (${v.length?Math.round(p/v.length*100):0}%)</div>`+R.map(r=>`<div class="tt"><b class="${r.ok===null?'dim':r.ok?'ok':'bad'}">${r.ok===null?'–':r.ok?'✓':'✗'}</b><span>${esc(r.n)}</span><em>${esc(r.v)}</em></div>`).join('')},a=(n,ok,v)=>{R.push({n,ok:ok===null?null:!!ok,v:v||''});d()};
 const mk=(src,id,title,artist,cover)=>({uid:src+':'+id,src,title,artist,album:'',cover,audio:src+'.mp3',dur:200,full:src==='audius'?1:0});
 a('Format waktu 125 dtk menjadi 2:05',fmt(125)==='2:05');
 a('Judul beda versi dianggap sama',key({title:'Yellow (Remastered 2011)',artist:'Coldplay'})===key({title:'Yellow - 2011 Remaster',artist:'Coldplay feat. X'}));
 a('Judul beda tidak digabung',key({title:'Yellow',artist:'Coldplay'})!==key({title:'Clocks',artist:'Coldplay'}));
 const m=merge([mk('itunes',1,'Yellow','Coldplay','c.jpg'),mk('deezer',2,'yellow','COLDPLAY',''),mk('audius',3,'Yellow (Live)','Coldplay','')]);
 a('Lagu sama dari 3 sumber jadi 1 baris',m.length===1,m.length+' baris');
 a('Sumber penuh diutamakan, cover dan cadangan terjaga',m[0]?.src==='audius'&&m[0].cover==='c.jpg'&&m[0].alts.length===2);
 a('Selang-seling antar sumber',JSON.stringify(inter([[1,2],[3]]))==='[1,3,2]');
 a('Parser LRC',parseLrc('[01:02.50]Halo\n[00:01.00]Hai')[0].s==='Hai'&&parseLrc('[01:02.50]Halo')[0].t===62.5);
 a('Teks berbahaya di-escape',!esc('<img onerror=x>').includes('<'));
 ls.set('fw_t',1);a('Penyimpanan lokal (suka, riwayat)',ls.get('fw_t',0)===1);
 a('Elemen audio tersedia',typeof Audio==='function');
 E.mapRd&&a('Radio http disaring saat halaman HTTPS',E.mapRd([{url_resolved:'http://a',name:'A',stationuuid:'1'},{url_resolved:'https://b',name:'B',stationuuid:'2'}]).length===(location.protocol==='https:'?1:2),location.protocol);
 const px=(window.FUWA||{}).proxy;
 a('CSP aktif (meta)',!!document.querySelector('meta[http-equiv="Content-Security-Policy"]'));
 a('Crawler diblokir (noindex)',!!document.querySelector('meta[name=robots][content*=noindex]'));
 a('Tidak ada skrip inline',![...document.scripts].every(s=>s.src===''&&false)&&[...document.scripts].every(s=>!!s.src));
 a('Tidak ada URL di atribut DOM selain gambar',![...document.querySelectorAll('*')].some(e=>e.tagName!=='IMG'&&e.tagName!=='META'&&[...e.attributes].some(t=>/https?:\/\//.test(t.value))));
 a('Mode sumber',true,px?'proxy: URL API dan kunci hanya ada di server':'langsung: URL API terlihat di tab Network browser');
 if(px)a('Semua gambar lewat proxy',[...document.images].every(i=>i.src.startsWith(px.replace(/\/+$/,'')+'/c/')));
 const jobs=names.map(async n=>{const S=E.meta[n],q=S.q||'coldplay yellow';if(!ready(n))return a('API '+S.n+': pencarian',null,'dilewati, belum ada kunci');
  const t0=performance.now();
  try{const r=await E.search(n,q);a('API '+S.n+': pencarian',r.length&&r[0].audio&&r[0].title,r.length+' hasil, '+Math.round(performance.now()-t0)+' ms, cover '+r.filter(x=>x.cover).length+'/'+r.length)}catch(e){a('API '+S.n+': pencarian',0,e.message)}
  if(S.trend)try{const r=await E.trend(n,'');a('API '+S.n+': populer',r.length>0,r.length+' lagu')}catch(e){a('API '+S.n+': populer',0,e.message)}});
 jobs.push((async()=>{try{const r=await fetchLy({title:'Yellow',artist:'Coldplay'});a('API lirik',r&&r.plain,r?r.from+(r.syn?', sinkron '+r.syn.length+' baris':', teks biasa'):'tidak ada')}catch(e){a('API lirik',0,e.message)}})());
 await Promise.all(jobs);btn.disabled=false}

async function boot(){try{const px=(window.FUWA||{}).proxy;if(px&&!/^https:\/\//.test(px))throw new Error('config.js: proxy harus diawali https://');
  if(px)E=await proxyEngine(px);else{await loadJs('direct.js');E=window.FuwaDirect}}
 catch(e){V.innerHTML='<h1>Mesin sumber gagal dimuat</h1><p class="dim">'+esc(e.message)+'. Periksa config.js atau koneksi internet.</p>';return}
 names=E.names;ready=E.ready;act=()=>names.filter(n=>!E.meta[n].opt&&E.ready(n));paintNP();pp();nav('home')}
addEventListener('error',e=>{if(e.target&&e.target.tagName==='IMG')e.target.remove()},true);
boot();
})();
