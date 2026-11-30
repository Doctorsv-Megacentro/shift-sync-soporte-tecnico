/**
 * Las semanas de un mes, de lunes a domingo, para pintar el calendario de la
 * vista de empleado. TypeScript puro sobre `time.ts`: un día siempre es texto
 * `YYYY-MM-DD`, nunca un `Date` (ADR-0008). Ficha: docs/features/empleado.md.
 */

import { addDays, firstOfMonth, parseDateKey, toDateKey, weekday } from './time.ts';
import type { DateKey } from './types.ts';

/** Cuántos días tiene el mes al que pertenece `key`. */
export function diasDelMes(key: DateKey): number {
  const { year, month } = parseDateKey(key);
  // `month` es 1-based, así que para `Date` ya es el mes siguiente: su día 0
  // es el último del mes que se pide.
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Las semanas del mes al que pertenece `key`, de lunes a domingo. Las celdas
 * anteriores al día 1 y posteriores al último día son `null`: son huecos del
 * calendario, no fechas prestadas del mes vecino, para que la celda vacía no
 * se pueda pulsar por error.
 */
export function semanasDelMes(key: DateKey): (DateKey | null)[][] {
  const primero = firstOfMonth(key);
  const relleno = weekday(primero); // lunes = 0 (plan §7.1)
  const total = diasDelMes(primero);

  const celdas: (DateKey | null)[] = [
    ...Array.from({ length: relleno }, () => null),
    ...Array.from({ length: total }, (_, i) => addDays(primero, i)),
  ];
  while (celdas.length % 7 !== 0) celdas.push(null);

  const semanas: (DateKey | null)[][] = [];
  for (let i = 0; i < celdas.length; i += 7) semanas.push(celdas.slice(i, i + 7));
  return semanas;
}

/**
 * Los días del mes de `key` que además vienen en la hoja. El resto se pinta
 * apagado: la hoja puede empezar un día 3 o terminar antes de fin de mes, y
 * `combinarMeses` puede traer fechas de otros meses (ADR-0016).
 */
export function diasConDatos(key: DateKey, fechas: readonly DateKey[]): ReadonlySet<DateKey> {
  const prefijo = firstOfMonth(key).slice(0, 7);
  return new Set(fechas.filter((f) => f.startsWith(prefijo)));
}

/** El primer día del mes anterior o siguiente, para las flechas ‹ ›. */
export function moverMes(key: DateKey, delta: number): DateKey {
  const { year, month } = parseDateKey(key);
  const d = new Date(Date.UTC(year, month - 1 + delta, 1));
  const salida = toDateKey(d.getUTCFullYear(), d.getUTCMonth() + 1, 1);
  if (salida === null) throw new Error(`Mes fuera de rango: ${key} + ${delta}`);
  return salida;
}
