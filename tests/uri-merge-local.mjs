import assert from "node:assert/strict";
import {createHmac} from "node:crypto";
// Runs against a local server only, like uri-photo-local.mjs, after uri-local-integration.mjs has created the owner.
const base="http://localhost:3000",secret="local-only-secret-for-tests-0000";
const payload=Buffer.from(JSON.stringify({subject:"owner",displayName:"owner",avatarUrl:"",expiresAt:Math.floor(Date.now()/1000)+3600})).toString("base64url");
const cookie=`memory_capsule_session=${payload}.${createHmac("sha256",secret).update(payload).digest("base64url")}`;
async function call(path,{method="GET",data,body,origin=base,auth=true}={}){const headers={...(auth?{cookie}:{}),...(method!=="GET"?{origin}:{}),...(data?{"content-type":"application/json"}:{}),...(body?{"content-type":"image/png"}:{})};const r=await fetch(`${base}/api/uri/${path}`,{method,headers,body:body||(data?JSON.stringify(data):undefined)});return {status:r.status,body:(r.headers.get("content-type")||"").includes("json")?await r.json():null};}
const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=","base64");
const created=[];
async function album(title,count,extra={}){let r=await call("entries",{method:"POST",data:{kind:"memory",title,startDate:"2026-11-20",...extra}});assert.equal(r.status,201);const id=r.body.id,photos=[];created.push(id);for(let i=0;i<count;i++){r=await call(`photos/${id}`,{method:"POST",body:png});assert.equal(r.status,201);photos.push(r.body.id);}return {id,photos};}
const live=async id=>(await call("entries")).body.entries.find(e=>e.id===id),trashed=async id=>(await call("entries?deleted=1")).body.entries.find(e=>e.id===id);
const merge=async(s,t,over={},opts={})=>call("entries/merge",{method:"POST",data:{sourceId:s,sourceVersion:(await live(s))?.version??1,targetId:t,targetVersion:(await live(t))?.version??1,...over},...opts});
const restore=async id=>call(`entries/${id}`,{method:"PATCH",data:{action:"restore",version:(await trashed(id)).version}});
const same=(a,b)=>assert.deepEqual([...a].sort(),[...b].sort());
try {
 // The source is older, so its photos would sort first and steal the cover if it were not pinned.
 const a=await album("Merge A",3,{body:"甲的文字"}),b=await album("Merge B",2,{body:"乙的文字"});
 let r=await call(`photos/${a.photos[2]}`,{method:"DELETE"});assert.equal(r.status,200);
 r=await merge(a.id,b.id,{},{origin:"https://outside.example"});assert.equal(r.status,403,"cross-site denied");
 r=await merge(a.id,b.id,{},{auth:false});assert.equal(r.status,401,"anonymous denied");
 r=await merge(a.id,a.id);assert.equal(r.status,400,"same album");
 r=await merge(a.id,b.id,{targetVersion:99});assert.equal(r.status,409,"stale target");
 r=await merge(a.id,b.id,{sourceVersion:99});assert.equal(r.status,409,"stale source");
 same((await live(a.id)).photos,a.photos.slice(0,2));same((await live(b.id)).photos,b.photos);
 r=await merge(a.id,b.id);assert.equal(r.status,200);assert.equal(r.body.moved,3);
 let row=await live(b.id);same(row.photos,[...b.photos,...a.photos.slice(0,2)]);assert.equal(row.coverPhotoId,b.photos[0],"target cover kept");assert.equal(row.title,"Merge B");assert.equal(row.body,"乙的文字\n\n甲的文字");
 assert.equal(await live(a.id),undefined);assert.ok(await trashed(a.id));
 r=await call(`photos/${a.photos[0]}`);assert.equal(r.status,200,"moved photo is readable");
 r=await call("photos/trash");assert.ok(r.body.photos.some(p=>p.id===a.photos[2]),"a photo removed earlier can still be restored");
 r=await merge(a.id,b.id);assert.equal(r.status,404,"already merged");
 r=await restore(a.id);assert.equal(r.status,200);
 row=await live(b.id);same(row.photos,b.photos);assert.equal(row.body,"乙的文字");same((await live(a.id)).photos,a.photos.slice(0,2));assert.equal((await live(a.id)).body,"甲的文字");
 // A chain is undone one step at a time.
 const c=await album("Merge C",0);
 assert.equal((await merge(a.id,b.id)).status,200);assert.equal((await merge(b.id,c.id)).status,200);
 row=await live(c.id);assert.equal(row.photos.length,4);assert.equal(row.coverPhotoId,b.photos[0],"empty album takes the source cover");
 r=await restore(a.id);assert.equal(r.status,409);assert.match(r.body.error,/Merge B/);
 assert.equal((await restore(b.id)).status,200);assert.equal((await live(c.id)).photos.length,0);assert.equal((await live(b.id)).photos.length,4);
 // Words written after the merge survive the undo.
 row=await live(b.id);r=await call(`entries/${b.id}`,{method:"PATCH",data:{kind:"memory",title:"Merge B",body:"後來改寫",startDate:"2026-11-20",version:row.version}});assert.equal(r.status,200);
 assert.equal((await restore(a.id)).status,200);row=await live(b.id);assert.equal(row.body,"後來改寫");same(row.photos,b.photos);same((await live(a.id)).photos,a.photos.slice(0,2));
 // Emptying the bin after a merge must not delete the photos that moved.
 assert.equal((await merge(a.id,b.id)).status,200);r=await call(`purge/${a.id}?version=${(await trashed(a.id)).version}`,{method:"DELETE"});assert.equal(r.status,200);
 same((await live(b.id)).photos,[...b.photos,...a.photos.slice(0,2)]);r=await call(`photos/${a.photos[0]}`);assert.equal(r.status,200);
 // Refusals leave both albums alone.
 const long=await album("Merge long",1,{body:"字".repeat(1999)});r=await merge(long.id,b.id);assert.equal(r.status,400);assert.match(r.body.error,/2000/);assert.equal((await live(long.id)).photos.length,1);
 r=await call("entries",{method:"POST",data:{kind:"note",title:"Merge note"}});created.push(r.body.id);r=await merge(long.id,r.body.id);assert.equal(r.status,400,"only memory albums");
 // Two merges of one album at once: exactly one wins.
 const d=await album("Merge D",2),e=await album("Merge E",0);const [x,y]=await Promise.all([merge(d.id,b.id),merge(d.id,e.id)]);assert.equal([x,y].filter(v=>v.status===200).length,1);
 const total=(await live(b.id)).photos.filter(p=>d.photos.includes(p)).length+(await live(e.id)).photos.length;assert.equal(total,2,"no photo lost or duplicated");
 console.log("Local merge passed: access, versions, cover, text, undo, chains, purge, limits and races.");
} finally {
 for(const id of created){const row=await live(id);if(row)await call(`entries/${id}?version=${row.version}`,{method:"DELETE"});}
}
