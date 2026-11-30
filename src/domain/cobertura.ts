/**
 * Quién cubre una sede un día: los N2 y los supervisores en turno. Alimenta el
 * contador del calendario y el bloque «Supervisores en locación» de la vista
 * de empleado. Ficha: docs/features/empleado.md, decisión en ADR-0018.
 */

import { resolveDepartment } from './catalog.ts';
import { CATALOGO, SUPERVISOR_EXCLUIDO_DE_COBERTURA } from './config.ts';
import { siteDelDia } from './conflicts/contexto.ts';
import { buscarOverride, type DayOverride } from './overlay.ts';
import { ordenarPresentes, type IndiceMes, type Presente } from './presence.ts';
import { esTurno } from './shift.ts';
import { normalize } from './text.ts';
import type { DateKey, Role, ScheduleEntry, Site } from './types.ts';

const DEPTO_EXCLUIDO = normalize(SUPERVISOR_EXCLUIDO_DE_COBERTURA);
const COORDINACION = 'COORDINADOR OPERACIONES';

/**
 * Qué sedes tienen a quién, según el catálogo (ADR-0009). Se derivan de él y
 * no se escriben a mano para que añadir un departamento en `config.ts` las
 * actualice solo. Sirven para distinguir «hoy no hay nadie de turno» de «esta
 * sede no tiene ese puesto», que son dos mensajes distintos: hoy Phoenix
 * Tower tiene N2 pero ningún departamento de supervisión.
 */
function sedesConRol(cuenta: (depto: string, role: Role) => boolean): ReadonlySet<Site> {
  const sedes = new Set<Site>();
  for (const [depto, entrada] of CATALOGO) {
    if (cuenta(depto, entrada.role)) sedes.add(entrada.site);
  }
  return sedes;
}

export const SEDES_CON_N2: ReadonlySet<Site> = sedesConRol((_, role) => role === 'N2');

export const SEDES_CON_SUPERVISOR: ReadonlySet<Site> = sedesConRol(
  (depto, role) => role === 'Supervisor' && depto !== DEPTO_EXCLUIDO,
);

/**
 * ¿Esta persona cubre la supervisión de `sede` ese día?
 *
 * Vive aquí, y no en la regla de conflicto que la estrenó, para que el panel
 * de jefatura y la vista de empleado digan lo mismo:
 * `conflicts/cobertura-supervision.ts` importa esta misma función.
 *
 * Un `Supervisor` de esa sede cuenta, **salvo** el de Tercerías, que no cubre
 * operación; y `Coordinador Operaciones` cuenta aunque su rol no sea
 * `Supervisor`.
 */
export function cubreSupervision(
  role: Role,
  department: string,
  siteDia: Site,
  sede: Site,
): boolean {
  if (siteDia !== sede) return false;
  if (normalize(department) === DEPTO_EXCLUIDO) return false;
  if (role === 'Supervisor') return true;
  return normalize(department) === COORDINACION;
}

/**
 * La sede donde de verdad estuvo esa persona ese día: la del cambio de
 * jefatura si lo hubo, si no la de su departamento.
 */
export function sedeEseDia(
  entry: ScheduleEntry,
  indiceOverrides: ReadonlyMap<string, DayOverride>,
): Site {
  const info = resolveDepartment(entry.department);
  return siteDelDia(info.site, buscarOverride(indiceOverrides, entry.personKey, entry.date));
}

/** Una fila de cobertura: la persona, su turno y el rol **de ese día**. */
export interface PresenteEnSede extends Presente {
  /**
   * El rol del departamento de ese día. Puede no ser el de
   * `person.role`, que es el del primer departamento visto en el mes.
   */
  readonly role: Role;
  readonly department: string;
}

export interface CoberturaDia {
  readonly n2: readonly PresenteEnSede[];
  readonly supervisores: readonly PresenteEnSede[];
}

/**
 * Los N2 y los supervisores en turno en `sede` ese día.
 *
 * El rol y la sede se resuelven desde la entrada **del día**
 * (`resolveDepartment(entry.department)` + el cambio de jefatura), no desde
 * `person.role`: alguien puede cambiar de departamento a mitad de mes, y un
 * cambio de jefatura puede mandarlo a otra sede ese día concreto.
 */
export function coberturaDelDia(
  indice: IndiceMes,
  indiceOverrides: ReadonlyMap<string, DayOverride>,
  date: DateKey,
  sede: Site,
): CoberturaDia {
  const n2: PresenteEnSede[] = [];
  const supervisores: PresenteEnSede[] = [];

  for (const entry of indice.porFecha.get(date) ?? []) {
    if (!esTurno(entry.shift)) continue;
    const person = indice.personas.get(entry.personKey);
    if (person === undefined) continue;

    const info = resolveDepartment(entry.department);
    const siteDia = siteDelDia(
      info.site,
      buscarOverride(indiceOverrides, entry.personKey, entry.date),
    );
    const fila: PresenteEnSede = {
      person,
      shift: entry.shift,
      role: info.role,
      department: entry.department,
    };

    if (info.role === 'N2' && siteDia === sede) n2.push(fila);
    if (cubreSupervision(info.role, entry.department, siteDia, sede)) supervisores.push(fila);
  }

  return { n2: ordenarPresentes(n2), supervisores: ordenarPresentes(supervisores) };
}

/** El contador `N2 n · Sup n` de una celda del calendario. */
export interface ResumenCobertura {
  readonly n2: number;
  readonly supervisores: number;
}

export function resumenCobertura(
  indice: IndiceMes,
  indiceOverrides: ReadonlyMap<string, DayOverride>,
  date: DateKey,
  sede: Site,
): ResumenCobertura {
  const { n2, supervisores } = coberturaDelDia(indice, indiceOverrides, date, sede);
  return { n2: n2.length, supervisores: supervisores.length };
}

/**
 * El resumen de varias fechas de una pasada. El calendario lo pide para un
 * mes entero: calcularlo celda a celda recorrería las entradas 30 veces.
 */
export function resumenCoberturaPorFecha(
  indice: IndiceMes,
  indiceOverrides: ReadonlyMap<string, DayOverride>,
  fechas: readonly DateKey[],
  sede: Site,
): Map<DateKey, ResumenCobertura> {
  const salida = new Map<DateKey, ResumenCobertura>();
  for (const fecha of fechas) {
    salida.set(fecha, resumenCobertura(indice, indiceOverrides, fecha, sede));
  }
  return salida;
}
