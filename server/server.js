import worker,{page} from './worker/index.js'
import {createServer} from 'node:http'
import {randomBytes,scryptSync,timingSafeEqual} from 'node:crypto'
import {mkdirSync} from 'node:fs'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {execFile} from 'node:child_process'
import {openDB} from './database.js'
const base='http://127.0.0.1:4178'
function auth(error=''){
return page('<div class="narrow"><section><h1>Repair desk</h1><p>Sign in or create a local account. Records are saved on this computer. Use separate accounts for a customer and a technician.</p><b role="alert">'+error+'</b><form action="/account" method="post"><label>Username<input required name="name" autocomplete="username" pattern="[A-Za-z0-9_]{3,32}" placeholder="3–32 letters, numbers or underscores"></label><label>Password<input required type="password" name="password" minlength="10" maxlength="128" placeholder="At least 10 characters"></label><div class="actions"><button name="op" value="login">Sign in</button><button class="alt" name="op" value="register">Create account</button></div></form></section></div>')
}
export function application(DB){
 const sessions=new Map(),attempts=new Map()
 return async function handle(req){
 const path=new URL(req.url).pathname,token=(req.headers.get('cookie')||'').match(/(?:^|; *)qs=([0-9a-f]+)/)?.[1],session=sessions.get(token)
 const redirect=(cookie)=>new Response(null,{status:303,headers:{Location:'/','Set-Cookie':'qs='+cookie+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+(cookie?43200:0)}})
 if(req.method==='POST'&&req.headers.get('origin')!==base)return new Response('Invalid origin',{status:403})
 if(path==='/account'&&req.method==='POST'){
  let f=await req.formData(),name=String(f.get('name')||'').trim().toLowerCase(),password=String(f.get('password')||'')
  if(!/^[a-z0-9_]{3,32}$/.test(name)||password.length<10||password.length>128)return auth('Check your username and password length.')
  let tries=(attempts.get(name)||[]).filter(t=>Date.now()-t<60000)
  if(tries.length>=8)return auth('Please wait a minute before trying again.')
  attempts.set(name,[...tries,Date.now()])
  let row=DB.sql.prepare('SELECT * FROM accounts WHERE name=?').get(name)
  if(f.get('op')==='register'){
   if(row)return auth('Choose another username or sign in.')
   let salt=randomBytes(16).toString('hex')
   DB.sql.prepare('INSERT INTO accounts VALUES (?,?,?)').run(name,salt,scryptSync(password,salt,64).toString('hex'))
  }else if(!row||!timingSafeEqual(Buffer.from(row.pass,'hex'),scryptSync(password,row.salt,64)))return auth('Check your username or password.')
  attempts.delete(name);let key=randomBytes(32).toString('hex');sessions.delete(token);sessions.set(key,{name,until:Date.now()+43200000});return redirect(key)
 }
 if(path==='/signout-with-chatgpt'){sessions.delete(token);return redirect('')}
 if(!session||session.until<Date.now())return auth()
 let h=new Headers(req.headers);h.set('oai-authenticated-user-id',session.name);h.set('oai-authenticated-user-email',session.name)
 return worker.fetch(new Request(req,{headers:h}),{DB})
 }
}
if(process.argv[1]&&import.meta.url===(await import('node:url')).pathToFileURL(process.argv[1]).href){
 const dir=join(homedir(),'Library','Application Support','QuickSlip')
 mkdirSync(dir,{recursive:true,mode:0o700});process.umask(0o077)
 const handle=application(openDB(join(dir,'repairs.sqlite')))
 createServer(async(req,res)=>{
 try{
 if(req.headers.host!=='127.0.0.1:4178'||!req.url.startsWith('/')||!['GET','POST'].includes(req.method)){res.writeHead(400);return res.end()}
 let chunks=[],size=0;for await(const buf of req){size+=buf.length;if(size>65536){res.writeHead(413);return res.end()}chunks.push(buf)}
 const out=await handle(new Request(base+req.url,{method:req.method,headers:req.headers,body:req.method==='POST'?Buffer.concat(chunks):undefined}))
 res.writeHead(out.status,Object.fromEntries(out.headers));res.end(Buffer.from(await out.arrayBuffer()))
 }catch{res.writeHead(500);res.end('Could not process request.')}
 }).listen(4178,'127.0.0.1',()=>{console.log('QuickSlip is running on '+base+' — leave this window open. Press Control+C to stop.');if(process.platform==='darwin')execFile('/usr/bin/open',[base])})
}
