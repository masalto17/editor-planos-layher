import Conjunto from './Conjunto.jsx'
import {recuperar} from '../modelo/conjunto.js'
import Coincidencias from './Coincidencias.jsx'
import React,{useState,useMemo} from 'react'
import {interpretar,proyecto} from '../modelo/maia.js'
const fmt=n=>(n/1000).toFixed(2).replace('.',',')
function bajar(ext,data){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([data],{type:ext==='json'?'application/json':'text/csv'}))
 a.download='Borrador-MAIA.'+ext
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
export default function Maia({insertar,origen}){
 const previo=recuperar(origen)
 const [completo,activar]=useState(true)
 const [extras,ajustar]=useState(['10','8',0])
 function cambiar(i,v){ajustar(extras.map((x,j)=>i===j?v:x));confirmar(false)}
 const [val,set]=useState(['15','10','1,50']),[criterio,modo]=useState('cerca'),[ok,confirmar]=useState(false)
 const [texto,editar]=useState(''),[error,avisar]=useState('')
 const r=useMemo(()=>{try{return proyecto(val,criterio,completo?extras:null)}catch(e){return {error:e.message}}},[val,criterio,completo,extras])
 const {a,b,w,d,doc,items}=r
 const listo=ok&&!error&&!r.error&&!r.errors.length
 return <div className="maia" onKeyDown={e=>e.stopPropagation()}>
 <style>{'.maia{font:15px/1.45 system-ui;color:#162231;background:white;padding:12px;border-radius:12px}.maia *{box-sizing:border-box}.maia input,.maia select,.maia button{border:1px solid #b8c3cc;border-radius:8px;padding:10px;font:inherit;max-width:100%;background:white;color:inherit;margin:4px 0}.maia input:not([type=checkbox]),.maia select{width:100%;font-size:16px}.maia button{cursor:pointer;background:#b50716;color:white;border:0;margin-right:6px}.maia button:disabled{background:#dce1e6;color:#56626f;cursor:default}.maia aside{background:#fff1d6;padding:10px;margin:10px 0}.maia td{border-bottom:1px solid #ddd;padding:5px}.maia p{margin:8px 0}.maia summary{cursor:pointer;padding:8px 0;font-weight:bold}'}</style>
  {previo&&<details open><summary>Conjunto del diseño abierto</summary><Conjunto c={previo}/><p>La plataforma de referencia conserva las medidas iniciales. Editá PA y techo en el plano.</p></details>}
 <b>{previo?'Nuevo pedido':'MAIA'} · Módulo 2,57 m</b>
 <div><button aria-pressed={completo} style={{background:completo?'#b50716':'#374555'}} onClick={()=>{activar(true);confirmar(false)}}>Escenario + PA</button>
 <button aria-pressed={!completo} style={{background:!completo?'#b50716':'#374555'}} onClick={()=>{activar(false);confirmar(false)}}>Solo piso</button></div>
 {completo&&<small>Nuevo · Dos torres de sonido y techo vinculados al piso. Esquema conceptual · Medidas editables abajo.</small>}
 {completo&&!error&&!r.error&&<Conjunto c={recuperar(doc.maia)} compacto/>}
 <p>Dictá o escribí las medidas del piso</p>
 <input aria-label="Pedido" placeholder="15 por 10 piso a 1,50" value={texto} onChange={e=>{editar(e.target.value);confirmar(false);avisar(e.target.value?'Aplicá el pedido para actualizar las medidas.':'')}}/>
 <button onClick={()=>{try{set(interpretar(texto));avisar('');confirmar(false)}catch(e){avisar(e.message)}}}>Aplicar pedido</button>
 {error&&<aside role="alert">{error}</aside>}
 <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:6}}>{['Boca','Fondo','Piso'].map((t,i)=><label key={t}>{t} (m)<input inputMode="decimal" value={val[i]} onChange={e=>{const v=[...val];v[i]=e.target.value;set(v);editar('');avisar('');confirmar(false)}}/></label>)}</div>
 <select aria-label="Ajuste" value={criterio} onChange={e=>{modo(e.target.value);confirmar(false)}}><option value="cerca">Más cercano</option><option value="max">No exceder</option><option value="min">Cubrir como mínimo</option></select>
 {completo&&<><div style={{display:'flex',gap:6}}>{['Torres','Techo'].map((t,i)=><label key={t}>{t} desde suelo (m)<input inputMode="decimal" value={extras[i]} onChange={e=>cambiar(i,e.target.value)}/></label>)}</div>
 <label>Torres laterales · posición<select value={extras[2]} onChange={e=>cambiar(2,Number(e.target.value))}>{Array.from({length:10},(_,i)=><option key={i} value={i}>{i?'Retiro '+fmt(i*2570)+' m':'Al frente'}</option>)}</select></label></>}
 {r.error?<aside>{r.error}</aside>:!error&&<>
 <p><b>{fmt(a*2570)} × {fmt(b*2570)} m</b> · {a} × {b} módulos</p>
 <p>Diferencia en boca {fmt(a*2570-w)} m · fondo {fmt(b*2570-d)} m</p>
 {!completo&&<svg style={{display:'block',width:'100%',maxHeight:245,background:'#162331',borderRadius:10}} viewBox={[-.45,-.45,a+.9,b+1.25].join(' ')}>
 {Array.from({length:a+1},(_,i)=><path key={i} d={'M'+i+' 0v'+b} stroke="#9fd1e9" strokeWidth=".025"/>)}
 {doc.filas.map((f,j)=><g key={f.id}><path d={'M0 '+(b-j)+'h'+a} stroke={j?'#9fd1e9':'#ff4650'} strokeWidth=".045"/><text x="-.34" y={b-j+.08} fill="white" fontSize=".25">{f.id}</text></g>)}
 <text x={a/2} y={b+.5} textAnchor="middle" fontSize=".22" fill="white">Frente</text></svg>}
 {completo&&<Conjunto c={recuperar(doc.maia)} detalle/>}
 <details><summary>{doc.piezas.length} piezas del piso simuladas · Ver detalle</summary><table style={{width:'100%'}}><tbody>{items.map(i=><tr key={i.ref}><td>{i.nombre}<br/><small>{i.ref}</small></td><td>{i.n}</td></tr>)}</tbody></table></details>
 <Coincidencias piezas={doc.piezas} filas={doc.filas}/>
 <aside><b>Borrador para revisión</b><br/>{doc.maia.pendientes.join(' · ')}{r.errors.map(t=><p key={t}>{t}</p>)}</aside>
 <p style={{fontSize:12}}>Plano esquemático preliminar realizado únicamente con fines presupuestarios y comerciales. No utilizar como guía de armado ni documentación técnica definitiva. Debe ser verificado y aprobado por un ingeniero estructural matriculado antes de su construcción.</p>
 <label><input type="checkbox" checked={ok} onChange={e=>confirmar(e.target.checked)}/> Confirmo las medidas del borrador</label><br/>
 {insertar&&<button disabled={!listo} onClick={()=>insertar(doc)}>Abrir en el editor</button>}
 <button disabled={!listo} onClick={()=>bajar('json',JSON.stringify(doc))}>JSON Layout</button>
 <button disabled={!listo} onClick={()=>bajar('csv','\uFEFFBorrador sin verificar;Referencia;Cantidad simulada\r\n'+items.map(i=>[i.nombre,i.ref,i.n].join(';')).join('\r\n'))}>CSV del piso</button>
 </>}
 </div>
}
