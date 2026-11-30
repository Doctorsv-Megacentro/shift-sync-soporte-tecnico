/**
 * Verifica la rejilla del calendario mensual de la vista de empleado: relleno
 * de lunes a domingo, meses de distinta longitud y navegación entre meses
 * (ADR-0018).
 */

import { describe, expect, it } from 'vitest';
import {
  diasConDatos,
  diasDelMes,
  moverMes,
  semanasDelMes,
} from '../../src/domain/calendario.ts';
import { esDateKey } from '../../src/domain/time.ts';

describe('diasDelMes', () => {
  it('cuenta los días de meses de 30, 31 y 28', () => {
    expect(diasDelMes('2026-11-15')).toBe(30);
    expect(diasDelMes('2026-12-01')).toBe(31);
    expect(diasDelMes('2026-02-10')).toBe(28);
  });

  it('cuenta el 29 de febrero de un año bisiesto', () => {
    expect(diasDelMes('2028-02-01')).toBe(29);
  });
});

describe('semanasDelMes', () => {
  it('rellena con huecos hasta el primer día y completa la última semana', () => {
    // El 1 de noviembre de 2026 cae en domingo: seis huecos por delante.
    const semanas = semanasDelMes('2026-11-15');
    expect(semanas[0]).toEqual([null, null, null, null, null, null, '2026-11-01']);
    expect(semanas.at(-1)?.at(-1)).toBeNull();
    expect(semanas.every((s) => s.length === 7)).toBe(true);
  });

  it('no deja huecos por delante si el mes empieza en lunes', () => {
    // El 1 de junio de 2026 es lunes.
    const semanas = semanasDelMes('2026-06-20');
    expect(semanas[0]?.[0]).toBe('2026-06-01');
  });

  it('devuelve todos los días del mes, en orden y sin repetir', () => {
    const dias = semanasDelMes('2026-11-01').flat().filter((d) => d !== null);
    expect(dias).toHaveLength(30);
    expect(dias[0]).toBe('2026-11-01');
    expect(dias.at(-1)).toBe('2026-11-30');
    expect(new Set(dias).size).toBe(30);
    expect(dias.every((d) => esDateKey(d))).toBe(true);
  });

  it('usa seis filas cuando el mes no cabe en cinco', () => {
    // 31 días que empiezan en domingo: 6 huecos + 31 = 37 celdas → 6 filas.
    expect(semanasDelMes('2026-03-01')).toHaveLength(6);
    // Febrero de 28 días que empieza en lunes cabe justo en cuatro.
    expect(semanasDelMes('2027-02-01')).toHaveLength(4);
  });

  it('da la misma rejilla para cualquier día del mismo mes', () => {
    expect(semanasDelMes('2026-11-01')).toEqual(semanasDelMes('2026-11-30'));
  });
});

describe('diasConDatos', () => {
  it('se queda solo con las fechas del mes pedido', () => {
    const fechas = ['2026-10-31', '2026-11-01', '2026-11-02', '2026-12-01'];
    expect([...diasConDatos('2026-11-15', fechas)]).toEqual(['2026-11-01', '2026-11-02']);
  });

  it('devuelve un conjunto vacío si la hoja no cubre ese mes', () => {
    expect(diasConDatos('2026-09-01', ['2026-11-01']).size).toBe(0);
  });
});

describe('moverMes', () => {
  it('avanza y retrocede un mes', () => {
    expect(moverMes('2026-11-15', 1)).toBe('2026-12-01');
    expect(moverMes('2026-11-15', -1)).toBe('2026-10-01');
  });

  it('cruza el cambio de año', () => {
    expect(moverMes('2026-12-31', 1)).toBe('2027-01-01');
    expect(moverMes('2026-01-10', -1)).toBe('2025-12-01');
  });

  it('nunca se desborda a un día 31 que el mes vecino no tiene', () => {
    expect(moverMes('2026-01-31', 1)).toBe('2026-02-01');
  });
});
