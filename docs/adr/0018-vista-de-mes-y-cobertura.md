# 0018 — Vista de mes del empleado y cobertura de N2 / supervisores

- Estado: Aceptado
- Fecha: 2026-11-30
- Relacionado: [ADR-0003](0003-cambios-como-capa.md), [ADR-0009](0009-catalogo-en-codigo.md),
  [ADR-0016](0016-horario-completo-fase-4.md), plan §7.1, §7.7, §7.8,
  [docs/features/empleado.md](../features/empleado.md)

## Contexto

Hasta hoy un empleado solo veía **su semana** (la tira de 7 días) y **su día**. La «Vista de mes»
estaba en el plan §7.7 como caja apagada «Próximamente», con `mockups/v1/Main.dc.html` como única
referencia.

Faltaba además algo que no estaba en ningún mockup: cuando alguien mira su día **no sabe quién es
el N2 ni quién el supervisor de su sede que están de turno**, que es justo la gente a la que hay
que escalar. El bloque «Quién está ese día» no sirve para eso: con alcance *Mismo horario* solo
salen quienes comparten entrada y salida exactas, así que un N2 que entra una hora después no
aparece; y con *Toda la operación* salen ~70 personas sin distinguir a quién acudir.

Jefatura pidió las dos cosas juntas y entregó dos capturas de referencia (en tema oscuro, que la
app no tiene): un calendario mensual y un panel «Compañeros de turno» + «Supervisores en
locación».

## Decisión

1. **La vista de mes vive solo en la vista de empleado** (`/s/:slug`), como conmutador
   `Tu semana` / `Tu mes` dentro de la tarjeta que ya existía. El horario completo de jefatura
   **no cambia**: sigue siendo Semana y Día.
2. **Cada celda del mes muestra el turno de la persona** (número, punto de color y rango) **y
   debajo el contador `N2 n · Sup n`** de su sede ese día. La tira semanal recibe el mismo
   contador.
3. **El color es por franja horaria**, reutilizando `COLOR_CATEGORIA` (mañana / tarde / noche /
   libre / vacaciones), y **no** el verde-trabajo / azul-descanso de la captura. Un turno de noche
   se ve igual en el mes, en la semana y en la rejilla de jefatura. No se añade ningún token.
4. **Un cambio de jefatura se marca con borde punteado naranja**, no con un punto. El naranja de
   «tarde» (`--turno-tarde-texto`, `#8f4108`) y el de «cambio» (`--cambio-jefatura`, `#b4530b`)
   son casi el mismo color, y el punto de la celda ya significa la franja. El borde punteado es
   además la señal que la rejilla de jefatura ya usa (`horario.css`).
5. **«Quién está ese día» se queda como está** (chips *Mismo horario* / *Mi equipo* / *Toda la
   operación* y grupos «Entran HH:MM · n»). Debajo se añaden dos sub-bloques nuevos: **«N2 en
   locación»** y **«Supervisores en locación»**. No se adopta el desplegable «Entran (n)» de la
   captura, que sustituiría un componente ya aprobado.
6. **«Supervisor en locación» es la regla que ya usaban los conflictos**: rol `Supervisor` en esa
   sede, **excluyendo** `Supervisor Tercerías`, **más** el departamento `Coordinador Operaciones`
   aunque su rol no sea `Supervisor`. Para no tener dos definiciones, `cubreSupervision()` se
   **mueve** de `domain/conflicts/cobertura-supervision.ts` a `domain/cobertura.ts` y la regla de
   conflicto la importa de ahí.
7. **El rol y la sede se resuelven desde la entrada del día**, no desde `person.role`:
   `resolveDepartment(entry.department).role` y `siteDelDia(info.site, override)`. `person.role`
   viene del primer departamento visto en el mes (`data/meses.ts`) y se equivoca si alguien cambia
   de departamento a mitad de mes; y un cambio de jefatura con `site` lo manda de apoyo a otra
   sede ese día concreto.

## Consecuencias

- **Phoenix Tower tiene N2 pero ningún departamento de supervisión**, y Atento, Santa Ana y San
  Miguel no tienen ninguno de los dos. Por eso los bloques nunca se quedan en blanco: distinguen
  «ningún N2 de {sede} está de turno ese día» de «{sede} no tiene N2 asignado». Las sedes que
  tienen cada puesto se **derivan del catálogo** (`SEDES_CON_N2`, `SEDES_CON_SUPERVISOR`), no se
  escriben a mano, así que añadir un departamento en `config.ts` las actualiza solo (ADR-0009).
- Si el departamento de la persona es «Sin sede» (Redes, QA, Tercerías…), el bloque lo dice en vez
  de enseñar listas vacías.
- La sede que manda es **la del día seleccionado**. Si un cambio de jefatura mueve a la persona a
  otra sede ese día, los contadores de todo el mes pasan a contar esa otra sede mientras ese día
  esté seleccionado. Es coherente —siempre es «tu sede»— y solo se nota con un cambio de apoyo.
- A 390 px la celda se queda en número y color: el rango y el contador se ocultan y se leen en la
  tarjeta del día, que está justo debajo (plan §7.8-3).
- «Vista de mes» sale de la lista de Próximamente del plan §7.1 y §7.7, de
  `docs/producto/proximamente.md` y de la tarjeta de la interfaz. Quedan tres cajas.
- `ordenarPresentes()` pasa a ser genérica para que la fila de cobertura pueda llevar el rol del
  día sin perder el tipo ni repetir el criterio de orden.

## Alternativas consideradas

- **La vista de mes también en jefatura.** Era la opción natural (una pestaña Mes junto a Día y
  Semana), pero lo que jefatura necesita ya lo da el panel de conflictos: «sede sin supervisor» se
  calcula y se lista. El mes resuelve un problema del empleado, no de jefatura.
- **Colorear por trabajo / descanso, como la captura.** Más limpio de un vistazo, pero el mismo
  día se vería de un color en el mes y de otro en la semana. Se descartó por coherencia; el punto
  de color sigue estando, solo que significa la franja.
- **Un predicado nuevo `esSupervisor()` para la vista.** Habría dado un segundo criterio de
  supervisión distinto del que ya calcula el panel: el empleado vería un supervisor que el panel
  no cuenta, o al revés.

## Cómo verificarlo

- `tests/domain/calendario.test.ts` (rejilla del mes) y `tests/domain/cobertura.test.ts` (quién
  cubre, Tercerías excluido, Coordinador Operaciones incluido, cambio de sede, rol del día).
- `tests/domain/conflicts.test.ts` sigue verde sin tocarlo: es la red que protege mover
  `cubreSupervision()`.
- `tests/e2e/flujo-completo.spec.ts` entra en «Tu mes», comprueba la rejilla, elige un día y
  vuelve a «Tu semana».
- Probado a mano contra el entorno de pruebas en la nube con una persona de Tuscania: el mes de
  noviembre completo, los contadores por día, y los bloques con los 4 N2 y los 3 supervisores de
  esa sede. A 390 px el mes no desborda y las celdas miden 44 px (`--tactil-min`).
