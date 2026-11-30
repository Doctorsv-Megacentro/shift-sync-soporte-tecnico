/**
 * El calendario del mes de la persona: una celda por día con su turno y
 * cuántos N2 y supervisores cubren la sede ese día. Decisión en ADR-0018.
 * Ficha: docs/features/empleado.md.
 */

import type { CSSProperties } from 'react';
import { semanasDelMes } from '@/domain/calendario.ts';
import type { ResumenCobertura } from '@/domain/cobertura.ts';
import { buscarOverride, type DayOverride } from '@/domain/overlay.ts';
import { diaDe, resumirSemana, type IndiceMes } from '@/domain/presence.ts';
import { shiftCategory } from '@/domain/shift.ts';
import { formatDuration, formatMinutes } from '@/domain/time.ts';
import type { DateKey, ShiftCategory, ShiftValue } from '@/domain/types.ts';
import { COLOR_CATEGORIA, ETIQUETA_CATEGORIA } from '@/ui/colorRol.ts';

const CABECERA = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

/** Las cinco categorías de la leyenda, en el orden en el que se leen. */
const CATEGORIAS: readonly ShiftCategory[] = ['manana', 'tarde', 'noche', 'libre', 'vacaciones'];

/** `18:00-06:00`, o la palabra que toque. Igual que la tira semanal. */
function textoCelda(shift: ShiftValue | undefined): string {
  if (shift === undefined) return '';
  switch (shift.kind) {
    case 'work':
      return `${formatMinutes(shift.startMin)}-${formatMinutes(shift.endMin % 1440)}`;
    case 'off':
      return 'Libre';
    case 'vacation':
      return 'Vacaciones';
    case 'unknown':
      return '';
  }
}

export function VistaMes(props: {
  /** Cualquier día del mes a pintar. */
  mes: DateKey;
  indice: IndiceMes;
  personaKey: string;
  indiceOverrides: ReadonlyMap<string, DayOverride>;
  /** Cobertura ya calculada de una pasada, para no recorrer el mes 30 veces. */
  cobertura: ReadonlyMap<DateKey, ResumenCobertura>;
  /** Los días que la hoja cubre de verdad; el resto va apagado. */
  conDatos: ReadonlySet<DateKey>;
  diaSeleccionado: DateKey;
  onDiaSeleccionado: (d: DateKey) => void;
  hoy: DateKey;
  /** `false` en un enlace de alcance «día»: se ve el mes, no se navega. */
  puedeElegir: (fecha: DateKey) => boolean;
}) {
  const {
    mes,
    indice,
    personaKey,
    indiceOverrides,
    cobertura,
    conDatos,
    diaSeleccionado,
    onDiaSeleccionado,
    hoy,
    puedeElegir,
  } = props;

  const semanas = semanasDelMes(mes);
  const resumen = resumirSemana(indice, personaKey, [...conDatos]);

  return (
    <>
      <div className="ss-mes" role="grid" aria-label="Calendario del mes">
        <div className="ss-mes-cab" role="row">
          {CABECERA.map((d) => (
            <div key={d} role="columnheader">
              {d}
            </div>
          ))}
        </div>

        {semanas.map((semana, i) => (
          <div className="ss-mes-fila" role="row" key={`${mes}-s${i}`}>
            {semana.map((fecha, j) => {
              if (fecha === null) {
                return <div className="ss-mes-hueco" role="gridcell" key={`h${i}-${j}`} aria-hidden />;
              }

              const entry = conDatos.has(fecha) ? diaDe(indice, personaKey, fecha) : null;
              const categoria = entry !== null ? shiftCategory(entry.shift) : null;
              const color = categoria === null ? undefined : COLOR_CATEGORIA[categoria];
              const resumenDia = cobertura.get(fecha);
              const tieneCambio = buscarOverride(indiceOverrides, personaKey, fecha) !== null;
              const elegible = conDatos.has(fecha) && puedeElegir(fecha);

              return (
                <button
                  type="button"
                  role="gridcell"
                  key={fecha}
                  className={`ss-mes-celda${tieneCambio ? ' cambiada' : ''}`}
                  disabled={!elegible}
                  aria-current={fecha === hoy ? 'date' : undefined}
                  aria-pressed={fecha === diaSeleccionado}
                  aria-label={`${fecha.slice(-2)} · ${textoCelda(entry?.shift) || 'sin datos'}`}
                  onClick={() => onDiaSeleccionado(fecha)}
                  style={color === undefined ? undefined : { background: color.fondo }}
                >
                  <span className="ss-mes-alto">
                    <span className="ss-mes-numero">{Number(fecha.slice(-2))}</span>
                    {/*
                      El punto dice la franja del turno. Un cambio de jefatura
                      NO se marca con otro punto: el naranja de «tarde» y el de
                      «cambio» son casi el mismo color. Se marca con el borde
                      punteado, que es la señal que jefatura ya usa en su
                      rejilla (horario.css).
                    */}
                    {color !== undefined && (
                      <span className="ss-mes-punto" aria-hidden style={{ background: color.texto }} />
                    )}
                  </span>
                  <span
                    className="ss-mes-horario"
                    style={color === undefined ? undefined : { color: color.texto }}
                  >
                    {textoCelda(entry?.shift)}
                  </span>
                  {resumenDia !== undefined && conDatos.has(fecha) && (
                    <span className="ss-mes-cobertura">
                      N2 {resumenDia.n2} · Sup {resumenDia.supervisores}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className="ss-mes-leyenda">
        {CATEGORIAS.map((c) => (
          <span key={c} style={estiloChipLeyenda}>
            <span
              aria-hidden
              style={{ ...estiloPuntoLeyenda, background: COLOR_CATEGORIA[c]?.texto }}
            />
            {ETIQUETA_CATEGORIA[c]}
          </span>
        ))}
        <span style={estiloChipLeyenda}>
          <span
            aria-hidden
            style={{
              display: 'inline-block',
              width: 12,
              height: 12,
              borderRadius: 3,
              border: '2px dashed var(--cambio-jefatura)',
            }}
          />
          Cambiado por jefatura
        </span>
      </div>

      <p style={{ fontSize: 13, color: 'var(--texto-3)', marginTop: 10, marginBottom: 0 }}>
        {resumen.turnos} {resumen.turnos === 1 ? 'turno' : 'turnos'} · {formatDuration(resumen.minutos)}{' '}
        en el mes · «N2» y «Sup» son quienes cubren tu sede ese día
      </p>
    </>
  );
}

const estiloChipLeyenda: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  fontSize: 12,
  color: 'var(--texto-3)',
};

const estiloPuntoLeyenda: CSSProperties = {
  display: 'inline-block',
  width: 8,
  height: 8,
  borderRadius: '50%',
};
