import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const source=fs.readFileSync(new URL('../public/storage.js',import.meta.url),'utf8');
function fixture({hash='',stored='',rejectStorage=false,status=200}={}){
 const entries=new Map(stored?[['fb-shared-key',stored]]:[]), requests=[];
 const location={hash,origin:'https://example.workers.dev',pathname:'/',search:''};
 const sandbox={URL,URLSearchParams,AbortSignal,crypto,location,history:{replaceState(_,__,path){assert.equal(path,'/');location.hash=''}},localStorage:{getItem:k=>entries.get(k),setItem(k,v){if(rejectStorage)throw Error('blocked');entries.set(k,v)},removeItem:k=>entries.delete(k)},fetch:async(path,opts)=>{requests.push({path,opts});return {ok:status===200,status,json:async()=>status===200?{rev:0}:{error:'招待URLが無効です。'}}}};
 const api=vm.runInNewContext(source+'\nFBStorage',sandbox);return {api,entries,requests,location};
}
test('invite overrides old key, authenticate before persistence, remove fragment after save',async()=>{const f=fixture({hash:'#invite=new-secret-1234',stored:'old-secret-1234'});await f.api.open();assert.equal(f.entries.get('fb-shared-key'),'old-secret-1234');await f.api.request('state');assert.equal(f.requests[0].opts.headers.Authorization,'Bearer new-secret-1234');assert.equal(f.requests[0].path,'/api/state');f.api.remember();assert.equal(f.entries.get('fb-shared-key'),'new-secret-1234');assert.equal(f.location.hash,'');assert.equal(f.api.inviteUrl(),'https://example.workers.dev/#invite=new-secret-1234')});
test('existing authorized device needs no invite again',async()=>{let f=fixture({stored:'existing-secret-1234'});await f.api.open();await f.api.request('state');assert.equal(f.requests[0].opts.headers.Authorization,'Bearer existing-secret-1234')});
test('missing token stops before network',async()=>{let f=fixture();await assert.rejects(f.api.open(),/招待URL/);assert.equal(f.requests.length,0)});
test('invalid invite does not overwrite saved key',async()=>{let f=fixture({hash:'#invite=bad',stored:'old-secret-1234',status:401});await f.api.open();await assert.rejects(f.api.request('state'),e=>e.code===401);assert.equal(f.entries.get('fb-shared-key'),'old-secret-1234')});
test('storage unavailable keeps invite in address',async()=>{let f=fixture({hash:'#invite=key-123456789',rejectStorage:true});await f.api.open();await f.api.request('state');f.api.remember();assert.equal(f.location.hash,'#invite=key-123456789')});
test('special characters roundtrip and logout removes key',async()=>{let f=fixture({hash:'#invite=key%2B%26%23%3D123456789'});await f.api.open();await f.api.request('state');f.api.remember();assert.equal(new URLSearchParams(new URL(f.api.inviteUrl()).hash.slice(1)).get('invite'),'key+&#=123456789');f.api.clear();assert.equal(f.entries.has('fb-shared-key'),false);await assert.rejects(f.api.open(),/招待URL/)});
