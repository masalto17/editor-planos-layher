import 'fake-indexeddb/auto'
import React from 'react'
import renderer from 'react-test-renderer'
import assert from 'node:assert/strict'
import {useDisenoState} from '../../src/modelo/estado.js'
import {desdeRelevamiento} from './relevamiento.mjs'

const {act}=renderer
let estado,root,input
globalThis.window={addEventListener(){},removeEventListener(){}}
globalThis.localStorage={getItem(){},setItem(){}}
globalThis.document={createElement(){return input={click(){}}}}
function View(){estado=useDisenoState();return null}
await act(async()=>{root=renderer.create(React.createElement(View))})
const doc=desdeRelevamiento({nombre:'QA',filasXZ:{A:0},tramos:[['HO257','A',0,200]]})
try {
  for(const numero of [1,2]){
    await act(async()=>estado.cargarDesdeArchivo())
    assert.equal(estado.cargas,numero-1)
    await act(async()=>input.onchange({target:{files:[{text:async()=>JSON.stringify(doc)}]}}))
    assert.equal(estado.cargas,numero)
    assert.equal(estado.piezas.length,1)
    act(()=>estado.commit([]))
    act(()=>estado.undo())
    assert.equal(estado.cargas,numero)
  }
  await act(async()=>estado.cargarDesdeArchivo())
  await act(async()=>input.onchange({target:{files:[{text:async()=>'{' }]}}))
  assert.equal(estado.cargas,2)
  assert.equal(estado.piezas.length,1)
} finally {act(()=>root.unmount())}
console.log('Carga diferida y edición OK')
