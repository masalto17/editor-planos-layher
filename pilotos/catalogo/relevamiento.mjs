import {CATALOGO,CAT_KEYS} from '../../src/catalogo/piezas.js'
import {VERSION_DISENO} from '../../src/modelo/entidades.js'

// Instancia filas y piezas de un relevamiento externo. No infiere faltantes.
// Índices de módulo desde el origen, cotas en mm. Sin archivos de obra en el repo.
export function desdeRelevamiento({nombre,filasXZ,tramos,perfiles=[]}){
 const m=2570, pos=i=>i*m/1000
 if(!nombre||!Array.isArray(tramos)||!tramos.length)throw Error('Relevamiento incompleto')
 const sobreGrilla=i=>Number.isSafeInteger(i)&&i>=0
 if(!Object.values(filasXZ).every(sobreGrilla)||new Set(Object.values(filasXZ)).size!==Object.keys(filasXZ).length)throw Error('Filas inválidas')
 const piezas=[], ocupados=new Set()
 const filas=Object.entries(filasXZ).map(([id,i])=>({id,nombre:id,z:pos(i)}))
 function agregar(tipoId,fila,col,nivel,or='x',sube=true){
   if(!Object.hasOwn(filasXZ,fila)||!sobreGrilla(col)||!sobreGrilla(nivel)||!['x','z'].includes(or)||typeof sube!=='boolean')throw Error('Ubicación inválida')
   const familia=CAT_KEYS.find(f=>CATALOGO[f.key]?.some(t=>t.id===tipoId))
   if(!familia)throw Error('Sin referencia '+tipoId)
   const {id,...t}=CATALOGO[familia.key].find(t=>t.id===tipoId)
   const x=pos(col),y=nivel/1000,z=pos(filasXZ[fila])
   const diagonal=familia.cat==='diagonal'
   if(!['horizontalO','diagonal','celosia','vigaPuente'].includes(familia.cat)||
      (diagonal?t.ancho:t.largo)!==m/1000||(diagonal&&or!=='x'))throw Error('Pieza incompatible con el piloto')
   if(or==='z'&&!Object.values(filasXZ).includes(filasXZ[fila]+1))throw Error('Sin fila de destino')
   const clave=[fila,col,nivel,or,diagonal?(sube?'asc':'desc'):'barra'].join('-')
   // El visor original dibuja dos cordones por celosía. Reservar ambos
   // ejes nominales en cualquier orden de entrada, sin borrar piezas.
   const ejes=[clave]
   if(familia.cat==='celosia'){
     const superior=nivel+Math.round(t.alto*1000)
     ejes.push([fila,col,superior,or,'barra'].join('-'))
   }
   for(const eje of ejes){
     if(ocupados.has(eje))throw Error('Tramo repetido '+eje)
     ocupados.add(eje)
   }
   const alto=diagonal?Math.round(t.alto*1000):0
   const ubicacion=diagonal?{x1:x,x2:pos(col+1),y1:(nivel+(sube?0:alto))/1000,
     y2:(nivel+(sube?alto:0))/1000,z}:{x,y,z,orientacion:or}
   piezas.push({...t,id:'r01-'+clave,tipoId:id,categoria:familia.cat,...ubicacion})
 }
 for(const tramo of tramos)agregar(...tramo)
 agregarPerfiles(piezas,filasXZ,perfiles,m)
 return {version:VERSION_DISENO,app:'MasAlto Layout',nombre,filas,piezas}
}

// Sólo para vanos documentados. Coordenadas del eje en mm desde el borde
// izquierdo, nivel de referencia de la viga. No propone separaciones ni cargas.
function agregarPerfiles(piezas,filasXZ,perfiles,m){
 if(!Array.isArray(perfiles))throw Error('Perfiles inválidos')
 const vigas=new Set(piezas.filter(p=>p.tipoId==='VP257'&&p.orientacion==='x')
   .map(p=>[p.x,p.y,p.z].map(v=>Math.round(v*1000)).join('/')))
 const {id,...datos}=CATALOGO.stringers.find(p=>p.id==='STR257')
 if(datos.largo*1000!==m)throw Error('Longitud de perfil incompatible')
 const ocupados=new Set()
 for(const {fila,col,nivel,ejes} of perfiles){
   if(!Object.hasOwn(filasXZ,fila)||![col,nivel].every(v=>Number.isSafeInteger(v)&&v>=0)||
      !Array.isArray(ejes)||!ejes.length)throw Error('Vano inválido')
   const z=filasXZ[fila]*m
   for(const extremo of [z,z+m]){
     if(!vigas.has([col*m,nivel,extremo].join('/')))throw Error('Falta viga de extremo')
   }
   for(const eje of ejes){
     if(!Number.isSafeInteger(eje)||eje<=0||eje>=m)throw Error('Eje fuera del vano')
     const x=col*m+eje
     const clave=[x,nivel,z].join('-')
     if(ocupados.has(clave))throw Error('Perfil repetido')
     ocupados.add(clave)
     piezas.push({...datos,tipoId:id,id:'str-'+clave,categoria:'stringer',
       orientacion:'z',x:x/1000,y:nivel/1000,z:z/1000})
   }
 }
}
