import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const html=readFileSync(new URL('Referencia-6x4.html',import.meta.url),'utf8')
const {P,groups,weight,W,D}=Function(html.split('<script>')[1].split("$('totals')")[0]+';return {P,groups,weight,W,D}')()
assert.deepEqual(Object.fromEntries(groups),{HUS060:35,CO:35,V100:35,HO257:88,VP257:28,STR257:120,FEN18:63})
assert.equal(new Set(P.map(p=>[p.type,p.a,p.b].join('/'))).size,P.length)
for(let x=0;x<=W;x+=2570)for(let z=0;z<=D;z+=2570)
 for(const t of ['HUS060','CO','V100'])assert.equal(P.filter(p=>p.type===t&&p.a[0]===x&&p.a[2]===z).length,1)
const panels=P.filter(p=>p.type==='FEN18')
assert.equal(panels.reduce((s,{a,b})=>s+(b[0]-a[0])*(b[2]-a[2]),0),158517600)
for(const {a,b} of panels)for(const q of panels)if(a!==q.a)assert.ok(b[0]<=q.a[0]||q.b[0]<=a[0]||b[2]<=q.a[2]||q.b[2]<=a[2])
assert.equal(weight.toFixed(1),'5179.1')
