const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const money=v=>'₹'+Number(v).toLocaleString('en-IN'),date=v=>new Date(v).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'}),code=()=>crypto.randomUUID().replaceAll('-','').slice(0,20).toUpperCase()
const types=['Charging port','Battery','Screen or display','Power button','Camera','Speaker','Microphone','Keyboard','Headphone jack','Storage','Water damage','Software','Diagnosis only','Other']
const headers={'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','Referrer-Policy':'same-origin','X-Content-Type-Options':'nosniff'}
const redirect=url=>new Response(null,{status:303,headers:{Location:url,'Cache-Control':'no-store'}})
class Problem extends Error{}
function check(ok,msg='This action is unavailable. Refresh the repair and try again.'){if(!ok)throw new Problem(msg)}
const total=q=>q.parts+q.labour
async function action(db,user,f){
 const str=(k,n=100)=>String(f.get(k)||'').trim().slice(0,n)
 const required=(k,n)=>{let x=str(k,n);check(x,'Please complete all required fields.');return x}
 const num=(k,max=999999)=>{let x=required(k);check(/^\d+$/.test(x)&&+x<=max,'Enter a whole number from 0 to '+max+'.');return +x}
 let op=str('op'),id=str('id'),now=Date.now(),j,d,who
 if(op==='new'){
  id=crypto.randomUUID();let kind=required('kind');check(['customer','shop','personal'].includes(kind))
  let personal=kind==='personal'
  d={device:required('device',90),part:required('part',70),fault:required('fault',800),label:str('label',80),state:'Requested',personal,history:[{now,event:'Repair created',by:personal?'Owner':kind==='customer'?'Customer':'Technician'}]}
  await db.prepare('INSERT INTO repairs VALUES(?,?,?,?,?,?,?)').bind(id,kind==='shop'?null:user,kind==='customer'?null:user,personal?null:code(),1,now,JSON.stringify(d)).run()
  return redirect('/job/'+id)
 }
 if(op==='join'){
  j=await db.prepare('SELECT * FROM repairs WHERE invite=?').bind(required('invite').toUpperCase().replace(/[ -]/g,'')).first()
  check(j&&j.customer!==user&&j.shop!==user,'This code is invalid, already used or belongs to you.')
  id=j.id;d=JSON.parse(j.data);who=j.shop?'Customer':'Technician'
  j.customer ||= user;j.shop ||=user;j.invite=null
 }else{
  j=await db.prepare('SELECT * FROM repairs WHERE id=? AND (shop=? OR customer=?)').bind(id,user,user).first()
  check(j&&j.revision===num('rev',1e9),'This repair changed or is unavailable. Open it again from your inbox.')
  d=JSON.parse(j.data);who=d.personal?'Owner':j.shop===user?'Technician':'Customer'
 }
 let shop=j.shop===user,client=j.customer===user,state=d.state,event
 if(op==='join')event='Joined the repair'
 else if(op==='rotate'){check(j.invite);j.invite=code();event='Replaced the invitation code'}
 else if(op==='cancel'){check(['Requested','Estimate ready'].includes(state)&&!d.accepted);d.state='Cancelled';j.invite=null;event='Request cancelled'}
 else if(op==='quote'){
  check(shop&&['Requested','Estimate ready','Approved','In repair','Price change'].includes(state))
  const q={work:required('work',500),parts:num('parts'),labour:num('labour'),fee:d.accepted?d.accepted.fee:num('fee'),days:num('days',3650),pickup:required('pickup',16)}
  check(Number.isFinite(Date.parse(q.pickup+'+05:30'))&&Date.parse(q.pickup+'+05:30')>now,'Choose a future pickup time in India.')
  check(q.fee<=total(q),'The diagnosis fee cannot exceed the estimate.')
  d.quote=q;d.state=d.accepted?'Price change':'Estimate ready';event=(d.accepted?'Paused for revised approval':'Estimate issued')+' · '+money(total(q))+' · '+q.work
 }else if(op==='approve'||op==='decline'){
  check(client&&['Estimate ready','Price change'].includes(state))
  if(op==='approve'){d.accepted=d.quote;d.state='Approved';event='Approved '+money(total(d.quote))}
  else{d.state='Declined';d.due=d.accepted?d.accepted.fee:0;event='Declined repair · '+money(d.due)+' due'}
 }else if(op==='start'){check(shop&&state==='Approved');d.state='In repair';event='Work started'}
 else if(op==='ready'){check(shop&&state==='In repair');d.state='Ready';d.due=total(d.accepted);event='Ready for collection'}
 else if(op==='collect'){
  check(shop&&['Ready','Declined'].includes(state));check(d.personal||required('pin')===d.pin,'The pickup code does not match. Ask the customer to check their slip.')
  d.state=state==='Ready'?'Completed':'Returned';d.closed=now;d.pin=null;event='Device handed over · '+money(d.due)
 }else if(op==='claim'){
  check(client&&state==='Completed'&&d.accepted.days>0&&now<=d.closed+d.accepted.days*86400000,'Warranty period has ended.')
  d.state='Claim open';d.claim=required('claim',500);event='Same-fault claim opened · '+d.claim
 }else if(op==='resolve'){check(shop&&state==='Claim open');d.state='Completed';event='Claim resolved · '+required('resolution',500);d.claim=null}
 else throw new Problem('Unknown action.')
 if(!d.personal&&!d.pin&&['Ready','Declined'].includes(d.state))d.pin=String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000)
 d.history.unshift({now,event,by:who})
 let r=await db.prepare('UPDATE repairs SET customer=?,shop=?,invite=?,revision=revision+1,updated=?,data=? WHERE id=? AND revision=?').bind(j.customer,j.shop,j.invite,now,JSON.stringify(d),id,j.revision).run()
 check(r.meta.changes===1,'Someone updated this repair. Refresh to see the latest changes.')
 return redirect('/job/'+id)
}
const css=`
*{box-sizing:border-box}body{margin:0;background:#f4f7f6;color:#112f31;font:1rem/1.55 system-ui,sans-serif}main,.bar{max-width:1090px;margin:auto;padding:0 24px}header{background:white;border-bottom:1px solid #dce7e5}.bar,.row,nav,.actions{display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap}.bar{min-height:78px;padding-block:15px}.logo{display:flex;align-items:center;gap:10px;font-weight:800;font-size:1.35rem;letter-spacing:-1px}a{color:#056a5d;text-decoration:none;font-weight:650}a:hover{text-decoration:underline}.logo,.job{color:inherit}nav a{font-size:.92rem}main{padding-block:36px}h1,h2,h3,p{margin:0 0 12px}h1,h2,h3{letter-spacing:-.04em;line-height:1.15}h1{font-size:clamp(2rem,4vw,2.75rem)}h2{font-size:1.45rem}h3{font-size:1.12rem}p,small,time{color:#516965}small,time{font-size:.88rem}section,aside,details,.job{border:1px solid #d7e4e0;background:white;border-radius:18px;padding:24px;margin:16px 0}section>:last-child,aside>:last-child{margin-bottom:0}.hero{position:relative;overflow:hidden;background:#093f3b;color:white;padding:36px;border:none;margin:0 0 28px}.hero p{color:#d4eee6;max-width:520px}.hero>div{position:relative;z-index:1;max-width:66%}.hero svg{position:absolute;right:3%;top:0;width:32%;height:100%}.hero .btn{background:#a5f1cd;color:#103d37}.hero .alt{background:transparent;border-color:#7aaea3;color:white}.actions{justify-content:flex-start;margin-top:20px;gap:10px}button,.btn,input,textarea,select{font:inherit;border-radius:10px;padding:11px 16px;border:1px solid transparent}button,.btn{display:inline-block;background:#006b5d;color:white;font-weight:650;cursor:pointer;text-align:center}button:hover,.btn:hover{filter:brightness(1.1);text-decoration:none}.alt{color:#0a6054;background:white;border-color:#b5cec9}input,textarea,select{width:100%;background:#fff;color:inherit;border-color:#b7cbc8;margin-top:6px;min-width:0}select{appearance:none;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='12'%3E%3Cpath d='M2 2l7 7 7-7' fill='none' stroke='%23112f31' stroke-width='2'/%3E%3C/svg%3E") right 14px center no-repeat;padding-right:40px}label{display:block;font-weight:600;margin:14px 0}label input,label textarea,label select{font-weight:400}textarea{min-height:96px}summary{cursor:pointer;font-weight:700}.cols,.pair{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(0,1fr);gap:20px}.pair{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.narrow{max-width:730px;margin:auto}.tag{display:inline-block;background:#dbf5e9;color:#136450;font-size:.88rem;font-weight:700;border-radius:100px;padding:5px 13px}.amber{background:#fff0cc;color:#724800}.job{display:grid;grid-template-columns:1fr auto;align-items:center;gap:10px;font-weight:400;margin:10px 0}.job:hover{border-color:#00795f;text-decoration:none}.job b{font-size:1.1rem}.filter{display:flex;gap:8px;flex-wrap:wrap;margin:16px 0}.filter a{padding:7px 14px;border-radius:22px;color:#445e5b;font-size:.91rem}.filter .current{background:#123f39;color:white}.empty{text-align:center;padding:38px 20px}.empty p{max-width:450px;margin:auto}.field,.event{padding:12px 0;border-bottom:1px solid #e3ebe8}.field{display:flex;justify-content:space-between;gap:12px}.field b{text-align:right}.event:last-child{border:none}.big{font-size:1.65rem;font-weight:750;letter-spacing:-1px}.callout{background:#e1f6ed;padding:16px;border-radius:12px;margin:12px 0}code{display:block;user-select:all;letter-spacing:.04em;font-weight:bold;margin:12px 0}body{overflow-wrap:anywhere}.back{display:inline-block;margin-bottom:18px}.actions form{margin:0}footer{margin-top:32px;font-size:.88rem;color:#546964}*:focus-visible{outline:3px solid #dc8c26;outline-offset:2px}
@media(max-width:720px){.cols,.pair{display:block}.hero>div{max-width:none}.hero svg{display:none}.hero,section,aside,details,.job{padding:18px}main,.bar{padding-inline:15px}main{padding-block:20px}.job{grid-template-columns:1fr;justify-items:start}.actions>*{flex:1 1 auto}.actions button{width:100%}.bar{gap:9px}nav{gap:12px}.filter{gap:0}.filter a{padding:7px 10px}.hero h1{font-size:1.9rem}}
@media print{header,.actions,form,details,.back,.invite,footer{display:none}.cols{display:block}section,aside{break-inside:avoid}body{background:white}}
`
const logo='<svg width="38" height="38" viewBox="0 0 40 40"><rect width="40" height="40" rx="12" fill="#006b5d"/><path d="M11 30V9h18v21l-5-3-4 3-4-3z" fill="#abf3d3"/><path d="m15 18 4 4 7-8" stroke="#07584d" stroke-width="3" fill="none"/></svg>'
const art=`<svg viewBox="0 0 300 230" aria-hidden="true"><g fill="none" stroke="#3b756a"><circle cx="153" cy="116" r="106"/><circle cx="153" cy="116" r="82"/></g><g transform="rotate(-13 125 115)"><rect x="65" y="24" width="108" height="184" rx="21" fill="#062825" stroke="#65cdad" stroke-width="3"/><rect x="72" y="31" width="94" height="169" rx="15" fill="#186258"/><path d="M102 40h35M107 191h25" stroke="#90d1bb" stroke-width="5" stroke-linecap="round"/></g><g transform="rotate(10 180 110)"><path d="M125 44h111v140l-14-8-14 8-14-8-14 8-14-8-14 8-14-8-13 8z" fill="#f3fff8"/><path d="M144 69h46M144 91h73M144 108h58M144 125h70M144 149h36" stroke="#7fcdb0" stroke-width="7" stroke-linecap="round"/><circle cx="228" cy="154" r="31" fill="#abf0c6" stroke="#093f3b" stroke-width="5"/><path d="m214 153 10 10 18-21" fill="none" stroke="#095346" stroke-width="6" stroke-linecap="round"/></g></svg>`
export const page=(body,email='')=>new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>QuickSlip | Repair desk</title><style>${css}</style><header><div class="bar"><a class="logo" href="/">${logo}QuickSlip</a>${email?'<nav><a href="/">Repairs</a><a href="/join">Join with code</a><a href="/help">Help</a></nav>':''}</div></header><main>${body}<footer>${email?'Signed in as '+esc(email)+' · <a href="/signout-with-chatgpt?return_to=/" target="_top">Sign out</a>':''}</footer></main></html>`,{headers})
const back='<a class="back" href="/">All repairs</a>',field=(k,v)=>'<div class="field"><span>'+k+'</span><b>'+esc(v)+'</b></div>',input=(name,title,val='',props='required')=>'<label>'+title+'<input name="'+name+'" value="'+esc(val)+'" '+props+'></label>',area=(name,title,val='')=>'<label>'+title+'<textarea required maxlength="500" name="'+name+'">'+esc(val)+'</textarea></label>',send=(t,c='')=>'<button class="'+c+'">'+esc(t)+'</button>',form=(op,j,body)=>'<form action="/action" method="post"><input type="hidden" name="op" value="'+op+'">'+(j?'<input type="hidden" name="id" value="'+j.id+'"><input type="hidden" name="rev" value="'+j.revision+'">':'')+body+'</form>',status=d=>'<span class="tag '+(['Price change','Estimate ready','Claim open'].includes(d.state)?'amber':'')+'">'+d.state+'</span>'
const options='<datalist id="parts">'+types.map(x=>'<option value="'+x+'">').join('')+'</datalist>'
function create(){return back+'<div class="narrow"><h1>New repair</h1><p>Start with the device and fault. You can connect the other person after saving.</p><section>'+form('new',null,`<label>How will you use this repair?<select name="kind"><option value="personal">Personal record · manage it myself</option><option value="customer">I’m the customer · invite a technician</option><option value="shop">I’m the technician · invite a customer</option></select></label>`+input('device','Device and model','','required maxlength="90" placeholder="e.g. Samsung Galaxy A54"')+input('part','Part or service','','required list="parts" maxlength="70" placeholder="Search parts or type your own"')+options+area('fault','What needs fixing?')+input('label','Shop or customer name (optional)','','maxlength="80"')+'<p>Visible to both people on this repair. Leave out passwords, PINs and payment details.</p>'+send('Save repair'))+'</section></div>'}
function dashboard(rows,u,user){
 let q=(u.searchParams.get('q')||'').trim(),tab=u.searchParams.get('tab')||'all'
 const jobs=rows.map(j=>({...j,d:JSON.parse(j.data)})).filter(({d,id})=>[id.slice(0,8),d.label,d.device,d.part,d.fault,d.quote?.work].join(' ').toLowerCase().includes(q.toLowerCase()))
 let closed=j=>['Completed','Cancelled','Returned'].includes(j.d.state)
 let filters={all:['All',()=>true],active:['Active',j=>!closed(j)],ready:['Pickups',j=>['Ready','Declined'].includes(j.d.state)],closed:['Closed',closed]}
 const url=k=>'/?tab='+k+'&q='+encodeURIComponent(q)
 let list=jobs.filter((filters[tab]||filters.all)[1])
 return `<section class="hero"><div><h1>My repairs</h1><p>Keep estimates, approvals and warranty details together, from the first quote to pickup.</p><div class="actions"><a class="btn" href="/new">＋ New repair</a><a class="btn alt" href="/join">Join with code</a></div></div>${art}</section>
 <div class="row"><h2>Repair inbox</h2><form class="row" style="flex-wrap:nowrap;max-width:100%"><input type="hidden" name="tab" value="${esc(tab)}"><input type="search" style="margin:0" aria-label="Search repairs" placeholder="Device, part or name" name="q" value="${esc(q)}"><button class="alt">Search</button></form></div>
 <div class="filter">${Object.entries(filters).map(([k,[n,fn]])=>'<a class="'+(tab===k?'current':'')+'" href="'+esc(url(k))+'">'+n+' '+jobs.filter(fn).length+'</a>').join('')}</div>`+
 (list.map(({d,id,updated,shop})=>`<a class="job" href="/job/${id}"><div><small>${d.personal?'Personal':shop===user?'Technician':'Customer'} · QS-${id.slice(0,8).toUpperCase()} · ${date(updated)}</small><br><b>${esc(d.device)} · ${esc(d.part)}</b><br>${esc(d.label)} ${d.quote?money(d.due??total(d.quote)):''}</div>${status(d)}</a>`).join('')||'<section class="empty">'+logo+(rows.length?'<h2>No matching repairs</h2><a href="/">Clear filters</a>':'<h2>No repairs yet</h2><p>Create a personal record to track a repair yourself, or start a shared repair and send the other person a code.</p><a class="btn" style="margin-top:18px" href="/new">Create your first repair</a>')+'</section>')
}
function detail(j,user){
 const d=JSON.parse(j.data),s=d.state,shop=j.shop===user,customer=j.customer===user,q=d.quote,a=d.accepted
 const act=(op,t,c='')=>form(op,j,send(t,c)),wrap=x=>'<section>'+x+'</section>'
 let next='',quote='',account=d.personal?'Personal record':shop?'Technician':'Customer'
 if(q)quote=wrap('<h2>'+(['Declined','Returned','Cancelled'].includes(s)?'Estimate history':s==='Price change'?'Revised estimate':'Repair estimate')+'</h2><p>'+esc(q.work)+'</p>'+field('Parts',money(q.parts))+field('Labour',money(q.labour))+(s==='Price change'?field('Previously approved',money(total(a))):'')+field('Total',money(total(q)))+field('Pickup (IST)',q.pickup.replace('T',' '))+field('Part warranty',q.days+' days')+field('Diagnosis if cancelled after approval',money(q.fee)))
 if(s==='Requested'&&!shop)next='<h2>Waiting for an estimate</h2><p>Your technician can enter the quote after joining.</p>'
 if(['Estimate ready','Price change'].includes(s)){
  let fee=a?a.fee:0
  next='<h2>'+(a?'Work paused':'Review the estimate')+'</h2><p>'+esc(q.work)+'</p>'+field('Parts and labour',money(q.parts)+' + '+money(q.labour))+(a?field('Previously approved',money(total(a))):'')+field('Total if approved',money(total(q)))+field('If declined now',money(fee))+'<p>Pickup '+esc(q.pickup.replace('T',' '))+' IST · '+q.days+' days of part coverage. After approval, declining a revised price costs '+money(q.fee)+' for diagnosis.</p>'+(customer?'<div class="actions">'+act('approve','Approve '+money(total(q)))+act('decline','Decline · '+money(fee),'alt')+'</div>':'<p>Waiting for the customer to decide. Work cannot proceed until approval.</p>')
 }
 if(s==='Approved')next='<h2>Approved · '+money(total(a))+'</h2>'+(shop?act('start','Start repair'):'The technician can now start work.')
 if(s==='In repair')next='<h2>Repair in progress</h2>'+(shop?act('ready','Mark ready for pickup'):'Check back for pickup confirmation.')
 if(shop&&['Requested','Estimate ready','Approved','In repair','Price change'].includes(s)){
  const num=(k,t,v,max=999999)=>input(k,t,v,'required type="number" min="0" max="'+max+'" step="1"')
  let content=form('quote',j,input('work','Repair and parts',q?.work||d.part,'list="parts" maxlength="500" required')+options+'<div class="pair">'+num('parts','Parts (₹)',q?.parts??'')+num('labour','Labour (₹)',q?.labour??'')+'</div>'+(!a?num('fee','Diagnosis fee after approval (₹)',q?.fee??0):field('Agreed diagnosis fee',money(a.fee)))+input('pickup','Pickup date and time (IST)',q?.pickup,'required type="datetime-local"')+num('days','Warranty in days (0 for none)',q?.days??0,3650)+'<p>'+(a?'Submitting this change pauses work until a new approval. ':'')+'Enter the full estimate, including all parts and labour.</p>'+send(d.personal?'Save estimate':'Send estimate'))
  next+=s==='Requested'?'<h2>Prepare an estimate</h2>'+content:'<details><summary>Revise estimate</summary>'+content+'</details>'
 }
 if(s==='Ready'||s==='Declined')next='<h2>Collect device · '+money(d.due)+'</h2>'+(s==='Declined'?'<p>Repair declined. Only the agreed fee applies.</p>':'')+(d.personal?act('collect','Record pickup'):customer?'<p>Show this pickup code only at handover.</p><strong class="big">'+d.pin+'</strong>':form('collect',j,input('pin','Customer pickup code','','required inputmode="numeric" pattern="[0-9]{6}"')+send('Verify and finish pickup')))
 if(d.closed){
  next='<h2>Pickup record</h2>'+field('Handed over',date(d.closed))+field('Final charge',money(d.due))+'<p>This record does not process or confirm payment.</p>'
  if(s!=='Returned'){
   let until=d.closed+a.days*86400000
   next+=field('Warranty',a.days?'Until '+date(until):'No coverage')
   if(s==='Claim open')next+='<h3>Open claim</h3><p>'+esc(d.claim)+'</p>'+(shop?form('resolve',j,area('resolution','Resolution')+send('Resolve claim')):'Awaiting technician response.')
   else if(customer&&a.days&&Date.now()<=until)next+='<details><summary>Report the same fault</summary>'+form('claim',j,area('claim','What happened again?')+send('Open warranty claim'))+'</details>'
  }
 }
 let invite=j.invite?'<section class="invite"><h2>Connect '+(shop?'your customer':'your technician')+'</h2><p>Share this one-time code privately. The first other signed-in person to join can see this repair and its history.</p><code>'+j.invite+'</code><p>They open QuickSlip, choose Join with code and paste it there.</p>'+act('rotate','Replace code','alt')+'</section>':''
 return back+'<div class="row"><div><small>'+account+' · QS-'+j.id.slice(0,8).toUpperCase()+'</small><h1>'+esc(d.device)+'</h1></div>'+status(d)+'</div><div class="cols"><div>'+invite+(next?wrap(next):'')+quote+(!a&&['Requested','Estimate ready'].includes(s)?'<details><summary>Cancel this request</summary>'+act('cancel','Confirm cancellation','alt')+'</details>':'')+'</div><div><aside><h2>'+esc(d.part)+'</h2><p>'+esc(d.fault)+'</p>'+esc(d.label)+'<div class="actions"><a href="/job/'+j.id+'">Refresh status</a></div></aside><aside><h2>Activity</h2>'+d.history.map(h=>'<div class="event"><small>'+date(h.now)+' · '+h.by+'</small><br>'+esc(h.event)+'</div>').join('')+'</aside></div></div>'
}
export default {async fetch(req,env){
 const u=new URL(req.url),path=u.pathname,user=req.headers.get('oai-authenticated-user-id'),email=req.headers.get('oai-authenticated-user-email')||'QuickSlip user',db=env.DB
 if(!user)return page('<section class="hero"><div><h1>Repairs without surprises</h1><p>Agree on the cost, approve changes and keep your repair history in one place.</p><a class="btn" target="_top" href="/signin-with-chatgpt?return_to=/">Sign in with ChatGPT</a></div>'+art+'</section>')
 try{
 if(req.method==='POST'){
 check(path==='/action'&&req.headers.get('origin')===u.origin,'Reopen QuickSlip to continue.')
 return await action(db,user,await req.formData())
 }
 if(path==='/new')return page(create(),email)
 if(path==='/join')return page(back+'<div class="narrow"><h1>Join a repair</h1><section><p>Use the code from the customer or technician. Joining gives you access to this repair and its history.</p>'+form('join',null,input('invite','One-time code')+send('Join repair'))+'</section></div>',email)
 if(path==='/help')return page(back+'<div class="narrow"><h1>Using QuickSlip</h1><section><h2>Tracking a repair on your own?</h2><p>Choose New repair and Personal record. Enter the quote from your shop and record each step yourself. These entries are your own notes.</p><h2>Working together?</h2><p>Select customer or technician when creating a repair. Give the other person the site address and private code. They need access to the site and their own sign-in. Each repair has two roles. Only the customer can accept a price.</p><h2>What happens at pickup?</h2><p>The customer shows a six-digit code. The technician verifies it before handing over the device. Pay the shop directly. Print the repair page to save a PDF.</p><h2>How do I see updates?</h2><p>Use Refresh status on the repair. No email or SMS is sent. Dates use India time. Warranty periods start at pickup.</p></section></div>',email)
 if(path.startsWith('/job/')){
 const j=await db.prepare('SELECT * FROM repairs WHERE id=? AND (shop=? OR customer=?)').bind(path.slice(5),user,user).first()
 check(j,'Repair unavailable for this account.');return page(detail(j,user),email)
 }
 if(path!=='/')return new Response('Not found',{status:404})
 const rows=await db.prepare('SELECT * FROM repairs WHERE shop=? OR customer=? ORDER BY updated DESC').bind(user,user).all()
 return page(dashboard(rows.results,u,user),email)
 }catch(e){if(!(e instanceof Problem))console.error(e.message);return page(back+'<section><h2>Could not complete this request</h2><p>'+esc(e instanceof Problem?e.message:'Please try again. Check the repair status before resubmitting.')+'</p><a href="/">Return to repairs</a></section>',email)}
}}
