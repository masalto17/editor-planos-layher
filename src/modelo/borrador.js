// La solicitud describe el origen. Las piezas editadas son la geometría vigente.
export function origenMaia(doc) {
  const grupo = doc.piezas?.find(p => p.grupo?.id === 'maia-01' ||
    (p.grupo?.aprobado === false && Array.isArray(p.grupo.pendientes)))?.grupo;
  if (!doc.maia && !grupo) return null;
  const origen = doc.maia || {};
  return {
    ...origen,
    aprobado: false,
    pendientes: Array.isArray(origen.pendientes) ? origen.pendientes : grupo?.pendientes || [],
  };
}

export function conOrigen(doc, maia) {
  const origen = origenMaia({ piezas: doc.piezas, maia });
  return origen ? { ...doc, maia: origen } : doc;
}
