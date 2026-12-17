import 'fake-indexeddb/auto'
import React from 'react'
import renderer from 'react-test-renderer'
import assert from 'node:assert/strict'
import {useDisenoState} from '../../src/modelo/estado.js'
import {proyecto} from '../../src/modelo/maia.js'
import {idbGet} from '../../src/modelo/storage.js'
let m,blob,tick,root
globalThis.window={addEventListener(){},removeEventListener(){},async showSaveFilePicker(){return {async createWritable(){return {write:x=>blob=x,close(){}}}}}}
globalThis.localStorage={getItem(){},setItem(){}}
globalThis.setInterval=f=>{tick=f;return 0}
const {act}=renderer
function View(){m=useDisenoState();return null}
await act(async()=>{root=renderer.create(React.createElement(View));await new Promise(r=>setTimeout(r,40))})
const d=proyecto([15,10,1.5]).doc
act(()=>m.aplicarDiseno(d))
act(()=>m.commit(m.piezas.slice(1)))
act(()=>m.undo())
assert.equal(m.piezas.length,502)
act(()=>m.redo())
assert.equal(m.piezas.length,501)
await act(async()=>m.guardar('Prueba'))
await act(async()=>m.guardarComoArchivo('Archivo'))
assert.deepEqual(JSON.parse(await blob.text()).maia,d.maia)
tick()
await new Promise(r=>setTimeout(r,40))
assert.deepEqual((await idbGet('autosave')).maia,d.maia)
act(()=>m.nuevoDiseno())
assert.equal(m.maia,null)
await act(async()=>m.cargar('Prueba'))
assert.deepEqual(m.maia,d.maia)
assert.equal(m.piezas.length,501)
act(()=>m.aplicarDiseno({nombre:'Normal',piezas:[]}))
act(()=>m.undo())
assert.equal(m.maia,null)
assert.equal(m.piezas.length,0)
const conPA=proyecto([15,10,1.5],"cerca",[10,8,0]).doc
act(()=>m.aplicarDiseno(conPA))
const editado={...m.maia,conjunto:{...m.maia.conjunto,fila:2,techo:9000}}
act(()=>m.commit(m.piezas,editado))
act(()=>m.commit(m.piezas.slice(1)))
act(()=>m.undo())
assert.equal(m.piezas.length,502)
assert.deepEqual(m.maia,editado)
act(()=>m.undo())
assert.deepEqual(m.maia,conPA.maia)
act(()=>m.redo())
await act(async()=>m.guardar("Escena"))
act(()=>m.nuevoDiseno())
await act(async()=>m.cargar("Escena"))
assert.deepEqual(m.maia,editado)
assert.equal(m.piezas.length,502)
act(()=>root.unmount())
console.log('React + IndexedDB OK')
