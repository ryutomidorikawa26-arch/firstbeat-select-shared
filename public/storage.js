'use strict';
const FBStorage=(()=>{
 const KEY='firstbeat-selection-7057-v1', DEFAULT={status:'未確認',memo:'',availability:'未確認',intro:'未実施'};
 let catalog,secret='',client=''; const fail=msg=>new Error(msg);
 const AUTH_KEY='fb-shared-key';
 async function open(){
  const invite=new URLSearchParams(location.hash.slice(1)).get('invite');
  if(invite!==null){secret=invite;}else{try{secret=localStorage.getItem(AUTH_KEY)||secret}catch{}}
  client=client||crypto.randomUUID();
  if(!secret)throw fail('招待URLから開いてね。家族から共有されたリンクが必要です。');
 }
 function remember(){
  try{localStorage.setItem(AUTH_KEY,secret);if(localStorage.getItem(AUTH_KEY)===secret&&new URLSearchParams(location.hash.slice(1)).has('invite'))history.replaceState(null,'',location.pathname+location.search);}catch{}
 }
 function clear(){secret='';try{localStorage.removeItem(AUTH_KEY)}catch{}}
 function inviteUrl(){if(!secret)throw fail('招待URLから開いてね。');return new URL('/#'+new URLSearchParams({invite:secret}),location.origin).href;}

 async function loadCatalog(){if(catalog)return catalog;let r=await fetch('/data/catalog.json');if(!r.ok)throw fail('楽曲データの読み込みに失敗しました。');let a=await r.json(),ids=new Set(a.map(s=>s.id));if(a.length!==7057||ids.size!==7057||[...ids].some(n=>!Number.isInteger(n)||n<1||n>7057))throw fail('楽曲データに不整合があります。');return catalog=a;}
 function counts(state,songs){let c={'未確認':songs.length,'採用':0,'除外':0,'保留':0};for(let d of Object.values(state.decisions)){if(d.status!=='未確認'){c['未確認']--;c[d.status]++}}return c;}
 function csvCell(v,sep,safe=false){let s=String(v??'');if(safe&&/^[\s\uFEFF]*[=+\-@]/.test(s))s="'"+s;return s.includes(sep)||/["\r\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;}
 function row(a,sep,safe=false){return a.map(v=>csvCell(v,sep,safe)).join(sep)+'\n';}
 function exportFile(path,state,songs){let d=state.decisions,c=counts(state,songs);if(path==='backup')return new Blob([JSON.stringify({catalog:KEY,decisions:d})],{type:'application/json'});if(path==='csv'){let lines=['\uFEFF',row(CSV_FIELDS.map(x=>x[0]),',')];for(let s of songs){let v={...s,...(d[s.id]||DEFAULT)};if(v.status==='除外')v.status='不採用';lines.push(row(CSV_FIELDS.map(x=>v[x[1]]),',',true))}return new Blob(lines,{type:'text/csv;charset=utf-8'});}if(path==='final'&&(c['未確認']||c['保留']))throw fail('未確認・保留の曲をすべて確認してね。');if(!['tsv','final'].includes(path))throw fail('出力形式が無効です。');if(!c['採用'])throw fail('採用曲がありません。');let lines=['\uFEFF',row(['title','artist','year','genres','aliases','difficulty'],'\t')];for(let s of [...songs].sort((a,b)=>a.id-b.id)){if(d[s.id]?.status!=='採用')continue;let aliases=[...new Set((s.reading+','+s.aliases).split(',').map(x=>x.trim()).filter(Boolean))].join(',');lines.push(row([s.title,s.artist,'',s.genre==='未分類'?'':s.genre,aliases,'unknown'],'\t'))}return new Blob(lines,{type:'text/tab-separated-values;charset=utf-8'});}

 async function request(path,body={}){if(path==='catalog')return loadCatalog();let r;try{r=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+secret},body:JSON.stringify({...body,client}),cache:'no-store',signal:AbortSignal.timeout(20000)})}catch{throw fail('通信できません。保存されていない場合があります。再接続して確認してね。')}let data;try{data=await r.json()}catch{throw fail('共有サーバーが未設定、または応答できません。')}if(!r.ok)throw Object.assign(fail(data.error||'共有サーバーのエラー'),{code:r.status});return data;}
 return {open,remember,clear,inviteUrl,request,exportFile};
})();
