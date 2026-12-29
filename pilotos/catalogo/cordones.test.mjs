import assert from 'node:assert/strict'
import {cotejarCordones} from './cordones.mjs'
const base=[0,0,2000], superior=[0,0,2500]
const datos={ejes:[base,superior,[0,2570,2500]],reticulas:[base],desde:2000}
const h={tipoId:'HO257',ref:'2607.257',categoria:'horizontalO',orientacion:'x',x:2.57,y:2.5,z:0,largo:2.57}
const c={...h,tipoId:'CEL257',ref:'2.656.257',categoria:'celosia',x:0,y:2,alto:.5}
const ver=(...ps)=>cotejarCordones(ps,datos).map(i=>i.motivo)
assert.deepEqual(ver(c,h),[])
assert.deepEqual(ver(c),['faltante'])
assert.deepEqual(ver(h),['faltante','faltante'])
assert.ok(ver(h,c,{...h,x:0}).includes('superposición'))
assert.ok(ver(h,{...h,x:0},{...h,x:0,y:2}).includes('sin respaldo o tipo distinto'))
assert.ok(ver(h,{...c,ref:'otra'}).length)
assert.ok(ver(h,{...c,alto:.51}).length)
assert.ok(ver(c,{...h,z:2.57}).length)
assert.throws(()=>cotejarCordones([],{...datos,ejes:[base]}),/Cordón/)
assert.throws(()=>cotejarCordones([],{...datos,ejes:[base,base]}),/repetido/)
console.log('Cordones y horizontales OK')
