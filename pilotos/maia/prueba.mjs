import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const script=readFileSync(new URL('Layout-MAIA.html',import.meta.url),'utf8').split('<script>')[1].split('const $=')[0]
const {mm,model}=Function(script+';return {mm,model}')()
assert.equal(mm('1,50'),1500)
for(const v of ['0','-1','2,3456','','1e3']) assert.throws(()=>mm(v))
const sample=mode=>model([15000,10000,1500,2570,mode])
assert.equal(sample('nearest').x.at(-1),15420)
assert.equal(sample('max').z.at(-1),7710)
assert.throws(()=>model([1200,10000,1500,2570,'max']))
for(const m of [1570,2070,2570])for(let a=1;a<=30;a++)for(let b=1;b<=30;b++){
 const data=model([a*m,b*m,1500,m,'nearest'])
 assert.equal(data.x.length,a+1)
 assert.equal(data.z.length,b+1)
 assert.equal(data.parts,null)
 assert.equal(data.structuralApproval,false)
 for(const axis of [data.x,data.z])axis.forEach((v,i)=>assert.equal(v,i*m))
}
// Simulación del formulario y del enlace de descarga sin navegador
const ui=Object.fromEntries(['params','dims','diff','plan','summary','status','accept','save'].map(id=>[id,{}]))
ui.params.elements=['15','10','1,50','2,57','nearest'].map(value=>({value}))
let saved
const document={getElementById:id=>ui[id],createElement:()=>({click(){saved=this.download}})}
Function('document','setTimeout',readFileSync(new URL('Layout-MAIA.html',import.meta.url),'utf8').split('<script>')[1].split('</script>')[0])(document,fn=>fn())
assert.equal(ui.dims.textContent,'15,42 × 10,28 m')
assert.ok(ui.save.hidden)
ui.accept.onclick()
ui.save.onclick()
assert.equal(saved,'Planta-MasAlto.json')
ui.params.elements[0].value='-2'
ui.params.oninput()
assert.ok(ui.save.hidden&&ui.accept.disabled)
