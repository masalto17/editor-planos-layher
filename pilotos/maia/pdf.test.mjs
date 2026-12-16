// Ejecutar con Node y pdftotext (Poppler).
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {exportarPDF} from '../../src/export/pdfExporter.js'
import {proyecto} from '../../src/modelo/maia.js'
import {migrarDiseno} from '../../src/modelo/entidades.js'
import {conOrigen} from '../../src/modelo/borrador.js'

async function paginas(doc, cantidad) {
  const original=JSON.stringify(doc)
  const archivo=await exportarPDF({...doc,nombreDiseno:'Prueba'})
  const hojas=execFileSync('pdftotext',['-layout',archivo,'-'],{encoding:'utf8'})
    .split('\f').filter(s=>s.trim()).map(s=>s.replace(/\s+/g,' '))
  assert.equal(hojas.length,cantidad)
  hojas.forEach((s,i)=>{
    assert.ok(s.includes('Pág. '+(i+1)+' / '+cantidad))
    assert.ok(s.includes('BORRADOR MAIA'))
  })
  assert.equal(JSON.stringify(doc),original)
  return hojas.at(-1)
}
const cwd=process.cwd(), dir=mkdtempSync(join(tmpdir(),'maia-pdf-'))
try {
  process.chdir(dir)
  const doc=proyecto([15,10,1.5]).doc
  const escena=await paginas(proyecto([15,10,1.5],'cerca',[10,8,1]).doc,3)
  assert.match(escena,/Escenario original/)
  assert.match(escena,/Ancho total 20,56 m/)
  assert.match(escena,/Torres y techo sin despiece/)
  const inicial=await paginas(doc,2)
  assert.match(inicial,/Pares coincidentes: 30 .*Completos: 30 .*Parciales: 0/)
  assert.ok(inicial.includes('E 1,500 Z 10,280 X'))
  const vigas=doc.piezas.filter(p=>p.categoria==='vigaPuente')
  vigas[0].y+=0.01
  vigas[1].x+=0.1
  vigas[1].largo-=0.1
  const copia=migrarDiseno(JSON.parse(JSON.stringify(conOrigen(doc,doc.maia))))
  const cambio=await paginas(copia,2)
  assert.match(cambio,/Pares coincidentes: 29 .*Completos: 28 .*Parciales: 1/)
  assert.ok(cambio.includes('0,100 / 2,570 *'))
  copia.piezas=copia.piezas.filter(p=>p.categoria!=='vigaPuente')
  assert.ok(!(await paginas(copia,1)).includes('Pares coincidentes'))
  const grande=await paginas(proyecto([51.4,25.7,1.5]).doc,4)
  assert.ok(grande.includes('Pares coincidentes: 220'))
  assert.ok(grande.includes('48,830 / 51,400'))
  console.log('PDF OK · 30, 29, 0 y 220 pares · edición, reapertura y paginación')
} finally {
  process.chdir(cwd)
  rmSync(dir,{recursive:true,force:true})
}
