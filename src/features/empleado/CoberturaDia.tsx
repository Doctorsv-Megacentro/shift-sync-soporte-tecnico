/**
 * Los N2 y los supervisores que cubren la sede de la persona ese día: a quién
 * escalar sin tener que buscarlo en la lista completa. Decisión en ADR-0018.
 * Ficha: docs/features/empleado.md.
 */

import type { CSSProperties } from 'react';
import {
  coberturaDelDia,
  SEDES_CON_N2,
  SEDES_CON_SUPERVISOR,
  type PresenteEnSede,
} from '@/domain/cobertura.ts';
import type { DayOverride } from '@/domain/overlay.ts';
import type { IndiceMes } from '@/domain/presence.ts';
import { formatFechaLarga, formatMinutes } from '@/domain/time.ts';
import type { DateKey, Role, ShiftValue, Site } from '@/domain/types.ts';
import { COLOR_ROL } from '@/ui/colorRol.ts';

function horario(shift: ShiftValue): string {
  if (shift.kind !== 'work') return '';
  return `${formatMinutes(shift.startMin)}-${formatMinutes(shift.endMin % 1440)}`;
}

function Lista({
  filas,
  vacio,
  onMostrarPersona,
  puedeAbrir,
}: {
  filas: readonly PresenteEnSede[];
  vacio: string;
  onMostrarPersona: (key: string) => void;
  puedeAbrir: boolean;
}) {
  if (filas.length === 0) {
    return <p style={estiloVacio}>{vacio}</p>;
  }

  return (
    <>
      {filas.map((fila, i) => (
        // La clave de persona puede repetirse si la hoja trae una fila
        // duplicada: se añade la posición, como en «Quién está ese día».
        <button
          key={`${fila.person.key}-${i}`}
          type="button"
          className="ss-fila-presencia"
          aria-disabled={!puedeAbrir}
          onClick={() => {
            if (puedeAbrir) onMostrarPersona(fila.person.key);
          }}
        >
          <span className="ss-punto-rol" aria-hidden style={{ background: COLOR_ROL[fila.role].borde }} />
          <span className="ss-nombre">{fila.person.displayName}</span>
          <span style={estiloEtiquetaRol(fila.role)}>{fila.role}</span>
          <span className="ss-meta">{fila.department}</span>
          <span className="ss-horario">{horario(fila.shift)}</span>
        </button>
      ))}
    </>
  );
}

export function CoberturaDia(props: {
  indice: IndiceMes;
  indiceOverrides: ReadonlyMap<string, DayOverride>;
  date: DateKey;
  /** La sede de la persona **ese día**, no la de su departamento del mes. */
  sede: Site;
  onMostrarPersona: (key: string) => void;
  puedeAbrir: boolean;
}) {
  const { indice, indiceOverrides, date, sede, onMostrarPersona, puedeAbrir } = props;

  if (sede === 'Sin sede') {
    return (
      <div className="ss-cobertura">
        <p style={estiloVacio}>Tu departamento no está asignado a una sede.</p>
      </div>
    );
  }

  const { n2, supervisores } = coberturaDelDia(indice, indiceOverrides, date, sede);

  return (
    <div className="ss-cobertura">
      <p style={estiloSubtitulo}>
        {formatFechaLarga(date)} · {sede}
      </p>

      <p style={estiloEtiqueta}>N2 en locación</p>
      <Lista
        filas={n2}
        vacio={
          SEDES_CON_N2.has(sede)
            ? `Ningún N2 de ${sede} está de turno ese día.`
            : `${sede} no tiene N2 asignado.`
        }
        onMostrarPersona={onMostrarPersona}
        puedeAbrir={puedeAbrir}
      />

      <p style={{ ...estiloEtiqueta, marginTop: 14 }}>Supervisores en locación</p>
      <Lista
        filas={supervisores}
        vacio={
          SEDES_CON_SUPERVISOR.has(sede)
            ? `Nadie cubre la supervisión de ${sede} ese día.`
            : `${sede} no tiene supervisor asignado.`
        }
        onMostrarPersona={onMostrarPersona}
        puedeAbrir={puedeAbrir}
      />
    </div>
  );
}

function estiloEtiquetaRol(role: Role): CSSProperties {
  const c = COLOR_ROL[role];
  return {
    display: 'inline-block',
    fontSize: 11,
    fontWeight: 700,
    textTransform: 'uppercase',
    padding: '2px 7px',
    borderRadius: 'var(--radio-etiqueta)',
    background: c.fondo,
    color: c.texto,
  };
}

const estiloEtiqueta: CSSProperties = {
  fontSize: 11,
  letterSpacing: '.14em',
  textTransform: 'uppercase',
  color: 'var(--apagado)',
  fontWeight: 600,
  margin: '0 0 8px',
};

const estiloSubtitulo: CSSProperties = {
  fontSize: 13,
  color: 'var(--texto-3)',
  margin: '0 0 12px',
};

const estiloVacio: CSSProperties = {
  color: 'var(--apagado)',
  fontSize: 13,
  margin: 0,
};
