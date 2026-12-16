import {conjunto} from './conjunto.js'
import { generarEscenario } from '../catalogo/estructuras.js'
import { VERSION_DISENO } from './entidades.js'

function mm(s) {
  const v=String(s).trim().replace(',','.')
  if (!/^\d{1,2}(\.\d{1,3})?$/.test(v)||Number(v)<=0) throw Error('Usá metros positivos con hasta tres decimales.')
  return Math.round(Number(v)*1000)
}
export function interpretar(texto) {
  const m=texto.trim().toLowerCase().replace(/\s+/g,' ')
    .replace(/(\d) coma (\d+)/g,'$1,$2')
    .replace(/ de (boca|ancho)(?= por )/,'')
    .replace(/ de (fondo|profundidad)(?=,? (piso|altura))/,'')
    .replace('piso a un metro y medio','piso a 1,50')
    .match(/^(?:escenario\s+)?(\d+(?:[.,]\d+)?)\s*(?:m|metros)?\s*(?:x|×|por)\s*(\d+(?:[.,]\d+)?)\s*(?:m|metros)?,?\s+(?:piso (?:a )?|altura )?(\d+(?:[.,]\d+)?)\s*(?:m|metros)?[.]?$/)
  if(!m) throw Error('Probá «15 por 10 piso a 1,50». Torres, accesos y extras requieren revisión.')
  return m.slice(1)
}
export function proyecto(datos,criterio='cerca', extras) {
  const [w,d,h]=datos.map(mm)
  const round={cerca:Math.round,max:Math.floor,min:Math.ceil}[criterio]
  if(!round||!Number.isFinite(h)||h<600||h>2800) throw Error('Altura del piloto entre 0,60 y 2,80 m.')
  const a=round(w/2570),b=round(d/2570)
  if(!(a>=1&&a<=20&&b>=1&&b<=10)) throw Error('Se admiten 1–20 módulos de boca y 1–10 de fondo.')
  let id=0
  const opts={modulacion:2.57,modulosAncho:a,modulosProfundidad:b,alturaPiso:h/1000}
  const {piezas,grupo,faltantes}=generarEscenario({...opts,grupoId:'maia-01',nuevoId:()=> 'maia-'+(++id)})
  const strings=piezas.filter(p=>p.categoria==='stringer')
  const issues=new Set(faltantes)
  if(new Set(strings.map(p=>[p.x,p.y,p.z].join('/'))).size!==strings.length) issues.add('Stringers superpuestos')
  if(strings.length!==a*b*5) issues.add('Revisar cantidad simulada de stringers')
  for(const cat of ['base','collarin','vertical']){
    const pos=new Set(piezas.filter(p=>p.categoria===cat).map(p=>[Math.round(p.x*1000),Math.round(p.z*1000)].join('/')))
    for(let i=0;i<=a;i++)for(let j=0;j<=b;j++)if(!pos.has(i*2570+'/'+j*2570))issues.add('Falta '+cat+' en un cruce')
  }
  const area=piezas.filter(p=>p.categoria==='fenolico').reduce((s,p)=>s+Math.round(p.largo*1000)*Math.round(p.anchoPlat*1000),0)
  if(area!==a*b*2570**2)issues.add('Área de fenólicos inconsistente')
  const items=new Map()
  for(const p of piezas){
    if(!p.tipoId||!p.ref||!Number.isFinite(p.peso))issues.add('Referencia o peso faltante')
    const row=items.get(p.tipoId)||{nombre:p.nombre,ref:p.ref,n:0}
    row.n++
    items.set(p.tipoId,row)
  }
  const pendientes=['Nivel terminado y regulación','Vigas y horizontales coincidentes en el nivel superior','Stringers, juntas y fijaciones','Diagonales, accesos y protecciones','Cargas, terreno y estabilidad']
  Object.assign(grupo,{nombre:'BORRADOR · '+a+' × '+b+' · piso '+h/1000+' m',pendientes,aprobado:false})
  const filas=Array.from({length:b+1},(_,i)=>({id:'ABCDEFGHIJK'[i],nombre:'ABCDEFGHIJK'[i],z:i*2570/1000}))
  const doc={version:VERSION_DISENO,nombre:'BORRADOR MAIA '+a+'x'+b+' piso '+h+'mm',piezas,filas,maia:{aprobado:false,pendientes,solicitudMm:[w,d,h],criterio,errores:[...issues]}}
  if(extras){
    const [t,r,fila]=extras
    const {torre,techo}=conjunto({a,b,h},[mm(t),mm(r),fila])
    doc.maia.conjunto={a,b,h,torre,techo,fila}
    pendientes.push('Torres PA y techo conceptuales sin despiece ni uniones')
  }
  return {doc,items:[...items.values()],a,b,w,d,h,errors:[...issues]}
}

