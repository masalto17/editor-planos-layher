import {parseDesign} from '../../public/visualizador/model.mjs'

// Comparación de coordenadas del modelo visual. No determina capacidad ni
// sustituye la sección de obra. La cota de piso viene de la fuente externa.
export function medirPerfiles(documento, pisoMm) {
 if(!Number.isSafeInteger(pisoMm))throw Error('Falta cota de piso en mm')
 const modelo=parseDesign(JSON.stringify(documento))
 const extremos=new Map()
 for(const cara of modelo.primitives){
   if(cara.type!=='face'||documento.piezas[cara.index]?.categoria!=='stringer')continue
   const limites=extremos.get(cara.index)??[Infinity,-Infinity]
   for(const [,y] of cara.pts){
     limites[0]=Math.min(limites[0],y)
     limites[1]=Math.max(limites[1],y)
   }
   extremos.set(cara.index,limites)
 }
 const informe=[]
 documento.piezas.forEach((p,i)=>{
   if(p.categoria!=='stringer')return
   if(!Number.isFinite(p.y)||!extremos.has(i))throw Error('Perfil sin cota o geometría')
   const [baseMm,topeMm]=extremos.get(i).map(m=>Math.round(m*1000))
   informe.push({id:p.id,baseMm,topeMm,asientoMm:baseMm-Math.round(p.y*1000),sobrePisoMm:topeMm-pisoMm})
 })
 return informe
}
