import {application} from './server.js'
import {openDB} from './database.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'qs-')),file=path.join(dir,'test.sqlite'),base='http://127.0.0.1:4178'
let db=openDB(file),app=application(db),cookies={},id
const request=(u,url,form)=>app(new Request(base+url,{headers:{origin:base,cookie:cookies[u]||''},method:form?'POST':'GET',body:form?new URLSearchParams(form):undefined}))
async function sign(u,op='register'){let r=await request(u,'/account',{name:u,password:'local-only-test-1234',op});assert.equal(r.status,303);cookies[u]=r.headers.get('set-cookie').split(';')[0]}
const job=()=>db.sql.prepare('select * from repairs where id=?').get(id||"")
const record=()=>JSON.parse(job().data)
async function post(u,op,data={},fail=false){
 let r=await request(u,'/action',{op,id,rev:job()?.revision||0,...data})
 if(fail){assert.match(await r.text(),/Could not complete/);return}
 assert.equal(r.status,303,await r.text());id=r.headers.get('location').split('/')[2]
 let view=await request(u,'/job/'+id);assert.match(await view.text(),/Activity/)
}
assert.equal((await request('anonymous','/')).headers.get('referrer-policy'),'same-origin')
for(const origin of ['null','https://example.org']){
 const res=await app(new Request(base+'/account',{method:'POST',headers:{origin},body:new URLSearchParams()}))
 assert.equal(res.status,403)
}
for(let u of ['customer','tech','other'])await sign(u)
let u='customer',t='tech',item={device:'My phone',part:'USB C',fault:'Loose port'},q={work:'New port',parts:350,labour:150,days:30,fee:50,pickup:'2099-02-02T15:00'}
await post(u,'new',{...item,kind:'customer'});let invite=job().invite
await post(t,'join',{invite});await post('other','join',{invite},true)
assert.doesNotMatch(await (await request('other','/job/'+id)).text(),/Loose port/)
await post(t,'quote',q);await post(t,'approve',{},true);await post(u,'approve');await post(t,'start')
await post(t,'quote',{...q,parts:700});await post(t,'ready',{},true);await post(u,'approve');await post(t,'start');await post(t,'ready')
assert.equal(record().due,850);assert.doesNotMatch(await (await request(t,'/job/'+id)).text(),new RegExp(record().pin))
await post(t,'collect',{pin:'bad'},true);await post(t,'collect',{pin:record().pin});await post(u,'claim',{claim:'Loose again'});await post(t,'resolve',{resolution:'Fixed'})
db.sql.close();db=openDB(file);app=application(db);await sign(u,'login');assert.match(await(await request(u,'/')).text(),/My phone/);assert.equal(record().state,'Completed')
await post(u,'new',{...item,kind:'personal'});await post(u,'quote',q);await post(u,'approve');await post(u,'quote',{...q,parts:700});await post(u,'decline');assert.equal(record().due,50);await post(u,'collect');assert.equal(record().state,'Returned')
db.sql.close();fs.rmSync(dir,{recursive:true});console.log('PASS: accounts, roles, invitation, isolation, revision lock, pickup, claims, restart, personal repair, decline')
