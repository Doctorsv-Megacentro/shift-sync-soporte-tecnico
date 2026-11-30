/**
 * Verifica quién cubre una sede un día: los N2 y los supervisores en turno,
 * con el rol y la sede resueltos desde el departamento **de ese día**
 * (ADR-0018). Los nombres son ficticios (ADR-0011).
 */

import { describe, expect, it } from 'vitest';
import {
  coberturaDelDia,
  cubreSupervision,
  resumenCobertura,
  resumenCoberturaPorFecha,
  sedeEseDia,
  SEDES_CON_N2,
  SEDES_CON_SUPERVISOR,
} from '../../src/domain/cobertura.ts';
import { indexarOverrides, type DayOverride } from '../../src/domain/overlay.ts';
import { indexarMes } from '../../src/domain/presence.ts';
import type { ParsedMonth, ScheduleEntry, SheetPerson, ShiftValue } from '../../src/domain/types.ts';

const FECHA = '2026-11-02';

function turno(startMin: number, endMin: number): ShiftValue {
  return { kind: 'work', startMin, endMin, raw: 'x' };
}

function persona(key: string, displayName: string, department: string): SheetPerson {
  return {
    key,
    rawName: displayName,
    displayName,
    department,
    // `role`/`site` son los del mes; la cobertura NO debe fiarse de ellos.
    role: 'Otro',
    site: 'Sin sede',
    area: null,
    joinedOn: null,
    needsReview: false,
    row: 1,
  };
}

/** Un mes de un día con la gente que se le pase, cada uno en su departamento. */
function mesCon(
  gente: readonly (readonly [key: string, nombre: string, depto: string, shift?: ShiftValue])[],
  fecha = FECHA,
): ParsedMonth {
  const people = gente.map(([key, nombre, depto]) => persona(key, nombre, depto));
  const entries: ScheduleEntry[] = gente.map(([key, , depto, shift]) => ({
    personKey: key,
    date: fecha,
    department: depto,
    shift: shift ?? turno(360, 840),
  }));
  return { sheetName: 'Noviembre', hidden: false, month: '2026-11', dates: [fecha], people, entries };
}

function cambio(personKey: string, site: string | null, date = FECHA): DayOverride {
  return {
    personKey,
    date,
    kind: 'work',
    startMin: 360,
    endMin: 840,
    site,
    reason: 'Apoyo a otra sede',
    note: null,
    supportPersonKey: null,
    conflictKey: null,
    createdAt: date,
  };
}

const SIN_CAMBIOS = indexarOverrides([]);

describe('cubreSupervision', () => {
  it('acepta a un supervisor de esa misma sede', () => {
    expect(cubreSupervision('Supervisor', 'SUP MEGA', 'Megacentro', 'Megacentro')).toBe(true);
  });

  it('rechaza a un supervisor que ese día está en otra sede', () => {
    expect(cubreSupervision('Supervisor', 'SUP CC', 'Tuscania', 'Megacentro')).toBe(false);
  });

  it('excluye al supervisor de Tercerías, que no cubre operación', () => {
    expect(cubreSupervision('Supervisor', 'Supervisor Tercerias', 'Megacentro', 'Megacentro')).toBe(
      false,
    );
  });

  it('acepta a Coordinador Operaciones aunque su rol no sea Supervisor', () => {
    expect(
      cubreSupervision('Coordinador', 'COORDINADOR OPERACIONES', 'Megacentro', 'Megacentro'),
    ).toBe(true);
  });

  it('no acepta a cualquier coordinador', () => {
    expect(
      cubreSupervision('Coordinador', 'COORDINADOR SANTA ANA', 'Megacentro', 'Megacentro'),
    ).toBe(false);
  });
});

describe('coberturaDelDia', () => {
  it('separa los N2 de los supervisores de esa sede', () => {
    const indice = indexarMes(
      mesCon([
        ['a', 'Ana', 'MEGA N2'],
        ['b', 'Beto', 'SUP MEGA'],
        ['c', 'Carla', 'MEGA N1'],
      ]),
    );
    const { n2, supervisores } = coberturaDelDia(indice, SIN_CAMBIOS, FECHA, 'Megacentro');
    expect(n2.map((p) => p.person.displayName)).toEqual(['Ana']);
    expect(supervisores.map((p) => p.person.displayName)).toEqual(['Beto']);
  });

  it('no mezcla sedes', () => {
    const indice = indexarMes(
      mesCon([
        ['a', 'Ana', 'MEGA N2'],
        ['b', 'Beto', 'CC N2'],
      ]),
    );
    expect(
      coberturaDelDia(indice, SIN_CAMBIOS, FECHA, 'Tuscania').n2.map((p) => p.person.key),
    ).toEqual(['b']);
  });

  it('deja fuera al supervisor de Tercerías aunque su sede sea Megacentro', () => {
    const indice = indexarMes(mesCon([['a', 'Ana', 'SUPERVISOR TERCERIAS']]));
    expect(coberturaDelDia(indice, SIN_CAMBIOS, FECHA, 'Megacentro').supervisores).toHaveLength(0);
  });

  it('cuenta a Coordinador Operaciones cuando un cambio lo manda a la sede', () => {
    const indice = indexarMes(mesCon([['a', 'Ana', 'COORDINADOR OPERACIONES']]));
    // Sin cambio su sede es «Sin sede», así que no cubre ninguna locación.
    expect(coberturaDelDia(indice, SIN_CAMBIOS, FECHA, 'Megacentro').supervisores).toHaveLength(0);
    const conCambio = indexarOverrides([cambio('a', 'Megacentro')]);
    expect(coberturaDelDia(indice, conCambio, FECHA, 'Megacentro').supervisores).toHaveLength(1);
  });

  it('mueve a la persona a la sede del cambio de jefatura', () => {
    const indice = indexarMes(mesCon([['a', 'Ana', 'MEGA N2']]));
    const conCambio = indexarOverrides([cambio('a', 'Tuscania')]);
    expect(coberturaDelDia(indice, conCambio, FECHA, 'Megacentro').n2).toHaveLength(0);
    expect(coberturaDelDia(indice, conCambio, FECHA, 'Tuscania').n2).toHaveLength(1);
  });

  it('usa el rol del departamento del día, no el de la persona', () => {
    const indice = indexarMes(mesCon([['a', 'Ana', 'MEGA N2']]));
    const [fila] = coberturaDelDia(indice, SIN_CAMBIOS, FECHA, 'Megacentro').n2;
    // La persona del mes venía como rol «Otro» y sede «Sin sede».
    expect(fila?.person.role).toBe('Otro');
    expect(fila?.role).toBe('N2');
    expect(fila?.department).toBe('MEGA N2');
  });

  it('ignora a quien no está de turno', () => {
    const indice = indexarMes(
      mesCon([
        ['a', 'Ana', 'MEGA N2', { kind: 'off', raw: 'Libre' }],
        ['b', 'Beto', 'SUP MEGA', { kind: 'vacation', raw: 'Vacaciones' }],
      ]),
    );
    const cobertura = coberturaDelDia(indice, SIN_CAMBIOS, FECHA, 'Megacentro');
    expect(cobertura.n2).toHaveLength(0);
    expect(cobertura.supervisores).toHaveLength(0);
  });

  it('ordena por hora de entrada y, a igual hora, por nombre', () => {
    const indice = indexarMes(
      mesCon([
        ['a', 'Zoe', 'MEGA N2', turno(360, 840)],
        ['b', 'Ana', 'MEGA N2', turno(360, 840)],
        ['c', 'Berta', 'MEGA N2', turno(300, 780)],
      ]),
    );
    expect(
      coberturaDelDia(indice, SIN_CAMBIOS, FECHA, 'Megacentro').n2.map((p) => p.person.displayName),
    ).toEqual(['Berta', 'Ana', 'Zoe']);
  });

  it('devuelve listas vacías en una sede sin N2 ni supervisor', () => {
    const indice = indexarMes(mesCon([['a', 'Ana', 'PHOENIX N1']]));
    const cobertura = coberturaDelDia(indice, SIN_CAMBIOS, FECHA, 'Phoenix Tower');
    expect(cobertura.n2).toHaveLength(0);
    expect(cobertura.supervisores).toHaveLength(0);
  });

  it('no se cae en un día sin entradas', () => {
    const indice = indexarMes(mesCon([['a', 'Ana', 'MEGA N2']]));
    expect(coberturaDelDia(indice, SIN_CAMBIOS, '2026-11-09', 'Megacentro').n2).toHaveLength(0);
  });
});

describe('sedeEseDia', () => {
  const entry: ScheduleEntry = {
    personKey: 'a',
    date: FECHA,
    department: 'MEGA N2',
    shift: turno(360, 840),
  };

  it('toma la sede del cambio de jefatura si lo hay', () => {
    expect(sedeEseDia(entry, SIN_CAMBIOS)).toBe('Megacentro');
    expect(sedeEseDia(entry, indexarOverrides([cambio('a', 'Tuscania')]))).toBe('Tuscania');
  });

  it('ignora una sede que no es del catálogo', () => {
    expect(sedeEseDia(entry, indexarOverrides([cambio('a', 'Inventada')]))).toBe('Megacentro');
  });
});

describe('qué sedes tienen cada puesto, según el catálogo', () => {
  it('solo tres sedes tienen N2', () => {
    expect([...SEDES_CON_N2].sort()).toEqual(['Megacentro', 'Phoenix Tower', 'Tuscania']);
  });

  it('solo dos sedes tienen supervisor, y Tercerías no cuenta', () => {
    expect([...SEDES_CON_SUPERVISOR].sort()).toEqual(['Megacentro', 'Tuscania']);
  });

  it('Phoenix Tower tiene N2 pero ningún supervisor: hay que poder decirlo', () => {
    expect(SEDES_CON_N2.has('Phoenix Tower')).toBe(true);
    expect(SEDES_CON_SUPERVISOR.has('Phoenix Tower')).toBe(false);
  });
});

describe('resumenCobertura', () => {
  const indice = indexarMes(
    mesCon([
      ['a', 'Ana', 'MEGA N2'],
      ['b', 'Beto', 'MEGA N2'],
      ['c', 'Carla', 'SUP MEGA'],
    ]),
  );

  it('cuenta los N2 y los supervisores de la sede', () => {
    expect(resumenCobertura(indice, SIN_CAMBIOS, FECHA, 'Megacentro')).toEqual({
      n2: 2,
      supervisores: 1,
    });
  });

  it('resuelve varias fechas de una pasada', () => {
    const mapa = resumenCoberturaPorFecha(indice, SIN_CAMBIOS, [FECHA, '2026-11-09'], 'Megacentro');
    expect(mapa.get(FECHA)).toEqual({ n2: 2, supervisores: 1 });
    expect(mapa.get('2026-11-09')).toEqual({ n2: 0, supervisores: 0 });
  });
});
