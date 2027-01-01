from pathlib import Path
import re
s=Path('server/worker/index.js').read_text()
s=s[:s.index('export default')]
def splice(a,b,x):
 global s
 i=s.index(a);s=s[:i]+x+s[s.index(b,i):]
splice('const headers=', 'class Problem','const redirect=path=>path\n')
splice('  await db.prepare','  return redirect',"""  check(kind==='personal')
  save({id,customer:user,shop:user,revision:1,updated:now,data:JSON.stringify(d)})
""")
splice(" if(op==='join'){","  check(j&&j.revision"," {\n  j=records().find(row=>row.id===id)\n")
splice(" if(op==='join')event","if(op==='cancel')"," ")
splice(' let r=await db.prepare',' return redirect',""" save({...j,revision:j.revision+1,updated:now,data:JSON.stringify(d)})
""")
splice('export const page=', 'const back=', '')
splice('<label>How will you use','<label>' if False else "`+input('device'",'<input type="hidden" name="kind" value="personal">')
s=s.replace('You can connect the other person after saving.','Only this browser will store your record.').replace('Visible to both people on this repair. ','').replace('Create a personal record to track a repair yourself, or start a shared repair and send the other person a code.','Save the device, fault and shop quote to start tracking your repair.').replace('<a class="btn alt" href="/join">Join with code</a>','<a class="btn alt" href="/help">How it works</a>').replace('Keep estimates, approvals and warranty details together, from the first quote to pickup.','Track quotes, pickup and warranty details. Your repairs stay in this browser on this device.').replace('action="/action"','action="./"')
s=s.replace("const url=k=>'/?tab='","const url=k=>'/?tab='").replace('href="/','href="#/').replace('href="'+chr(36)+'{esc(url(k))}', 'href="#'+chr(36)+'{esc(url(k))}')
Path('quickslip.js').write_text(s+Path('browser.js').read_text())
