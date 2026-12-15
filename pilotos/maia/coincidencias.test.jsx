import React from 'react'
import assert from 'node:assert/strict'
import renderer from 'react-test-renderer'
import Validaciones from '../../src/ui/ValidacionesEstructura.jsx'
import Maia from '../../src/ui/Maia.jsx'
import {proyecto} from '../../src/modelo/maia.js'
const {doc}=proyecto([15,10,1.5])
let ids,closed=false
const app=renderer.create(<Validaciones visible piezas={doc.piezas} filas={doc.filas} onCerrar={()=>closed=true} setPiezasSeleccionadas={v=>ids=v}/>)
const buttons=app.root.findAllByType('button').filter(b=>b.props.children==='Seleccionar par')
assert.equal(buttons.length,30)
buttons[0].props.onClick()
assert.ok(closed)
assert.deepEqual(ids.map(id=>doc.piezas.find(p=>p.id===id).categoria),['vigaPuente','horizontalO'])
const maia=renderer.create(<Maia/>)
assert.ok(JSON.stringify(maia.toJSON()).includes('pares coincidentes'))
console.log('Panel, selección y vista previa OK')
