import React from 'react'
import assert from 'node:assert/strict'
import renderer from 'react-test-renderer'
import Validaciones from '../../src/ui/ValidacionesEstructura.jsx'

const filas = [{id:'A',z:0},{id:'B',z:2.57}]
const piezas = ['base','collarin','vertical'].flatMap((categoria,i)=>
  [1,2].map(n=>({id:categoria+n,categoria,x:0,z:2.57,y:[0,.5,.52][i],largo:[.5,.02,1][i]})))
const original = JSON.stringify(piezas)
const acciones = []
const panel = lista => <Validaciones visible piezas={lista} filas={filas}
  verFila={id=>acciones.push(id)} setPiezasSeleccionadas={ids=>acciones.push(ids)}
  onCerrar={()=>acciones.push('cerrar')}/>
const app = renderer.create(panel(piezas))
const botones = ()=> app.root.findAllByType('button').filter(b=>b.props.children==='Seleccionar grupo')
assert.equal(botones().length,3)
botones()[2].props.onClick()
assert.deepEqual(acciones,['B',['vertical1','vertical2'],'cerrar'])
assert.equal(JSON.stringify(piezas),original)
app.update(panel(piezas.slice(0,-1)))
assert.equal(botones().length,2)
app.update(panel(piezas.filter((_,i)=>i%2===0)))
assert.equal(botones().length,0)
console.log('Grupos, fila y selección sin modificar el documento OK')
const individuales = () => app.root.findAllByType('button').filter(b=>b.findAllByType('strong').length)
for (const categoria of ['vertical','base','collarin']) {
  const par = piezas.filter(p=>p.categoria===categoria)
  for (const desplazamiento of [0,.1]) {
    const lista = [par[0],{...par[1],y:par[1].y+desplazamiento*par[1].largo}]
    app.update(panel(lista))
    assert.equal(individuales().length,2)
    individuales().forEach((b,i)=>{
      acciones.length=0
      b.props.onClick()
      assert.deepEqual(acciones,['B',[lista[i].id],'cerrar'])
    })
  }
  app.update(panel([par[0],par[0]]))
  assert.equal(individuales().length,0)
  assert.equal(botones().length,0)
}
app.unmount()
console.log('Selección individual por familia y tramo OK')
