// Detecta quando o motorista "cruza" um marco de quilometragem
// (1.000 km, 10.000 km, 50.000 km, e a cada 50.000 km depois disso).

const EARLY_MILESTONES_KM = [1000, 10000, 50000];
const STEP_KM_AFTER_FIRST = 50000;

/**
 * Dado o total ANTES e DEPOIS de uma atualização, retorna o maior marco
 * cruzado nessa atualização (ou null se nenhum foi cruzado). Se mais de um
 * marco for cruzado de uma vez (ex: o app ficou off-line e sincronizou um
 * pedaço grande de estrada), só o maior é retornado — para não empilhar
 * várias telas de parabéns de uma vez.
 */
export function findCrossedMilestoneKm(prevMeters, newMeters) {
  const prevKm = prevMeters / 1000;
  const newKm = newMeters / 1000;
  let crossed = null;

  for (const marco of EARLY_MILESTONES_KM) {
    if (prevKm < marco && newKm >= marco) {
      crossed = marco;
    }
  }

  if (newKm >= STEP_KM_AFTER_FIRST) {
    const prevStep = Math.floor(prevKm / STEP_KM_AFTER_FIRST);
    const newStep = Math.floor(newKm / STEP_KM_AFTER_FIRST);
    if (newStep > prevStep) {
      crossed = newStep * STEP_KM_AFTER_FIRST;
    }
  }

  return crossed;
}

export default { findCrossedMilestoneKm };
