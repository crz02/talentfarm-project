const prefix='talentfarm.quickslip.v1.',user='me'
function records(){
 return Object.keys(localStorage).filter(k=>k.startsWith(prefix)).map(k=>JSON.parse(localStorage.getItem(k))).sort((a,b)=>b.updated-a.updated)
}
function save(record){localStorage.setItem(prefix+record.id,JSON.stringify(record))}
const root=document.getElementById('root')
const style=document.createElement('style');style.textContent=css;document.head.append(style)
function render(){
 try{
 const url=new URL(location.hash.slice(1)||'/',location.origin),path=url.pathname
 let body
 if(path==='/new')body=create()
 else if(path==='/help')body=back+'<section><h1>How QuickSlip works</h1><h2>Record the quote</h2><p>Add your device and describe the fault. Enter the shop’s estimate, pickup time and warranty. Record your decision here and tell the shop directly.</p><h2>Track repairs</h2><p>Record the start of work, any price change and pickup. Open the repair and choose Print to keep a PDF copy.</p><h2>Keep your records</h2><p>This personal tracker saves changes in this browser. Clearing site data or leaving private browsing can erase records. It does not send messages or process payments.</p><a href="https://github.com/crz02/talentfarm-project/tree/main/server">Get the server version for shared accounts</a></section>'
 else if(path.startsWith('/job/')){
 let row=records().find(r=>r.id===path.slice(5));check(row,'This device does not have that repair.')
 body=detail(row,user)+'<div class="actions"><button id="print">Print / Save PDF</button><button class="alt" id="remove">Delete record</button></div>'
 }else body=dashboard(records(),url,user)
 root.innerHTML='<header><div class="bar"><a class="logo" href="#/">'+logo+'QuickSlip</a><nav><a href="#/">My repairs</a><a href="#/new">New repair</a><a href="#/help">Help</a></nav></div></header><main>'+body+'<footer>QuickSlip · Personal repair desk · Saved on this device</footer></main>'
 if(document.getElementById('print')){
 document.getElementById('print').onclick=()=>window.print()
 document.getElementById('remove').onclick=()=>{if(confirm('Permanently delete this repair and its history from this browser?')){localStorage.removeItem(prefix+path.slice(5));location.hash='/'}}
 }
 window.scrollTo(0,0)
 }catch(e){root.innerHTML='<main>'+back+'<section>'+esc(e instanceof Problem?e.message:'Storage is unavailable. Enable site data to use QuickSlip.')+'</section></main>'}
}
document.addEventListener('submit',async e=>{
 e.preventDefault()
 const f=new FormData(e.target)
 try{
 const route=f.has('op')?await action(null,user,f):'/?q='+encodeURIComponent(f.get('q'))+'&tab='+encodeURIComponent(f.get('tab'))
 if(location.hash==='#'+route)render();else location.hash=route
 }catch(err){alert(err instanceof Problem?err.message:'Could not save. Check browser storage and try again.')}
})
window.addEventListener('hashchange',render);render()
