# Changelog

Formato [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/).
Versionado [SemVer](https://semver.org/lang/es/).

Cada entrada se escribe **en lenguaje de usuario**, con la ficha y el ADR entre paréntesis.

## [Sin publicar]

### Agregado

- Repositorio inicializado con la estructura del plan: andamiaje de Vite + React 19 + TypeScript
  estricto + Tailwind v4, ESLint, Vitest y Playwright, con los scripts `dev`, `check`, `test`, `e2e`
  y `docs:check` (plan §10, Fase 0).
- Integración continua en GitHub Actions: tipos, lint, pruebas, documentación, compilación y
  auditoría de las dependencias de producción. Plantilla de PR con la Definición de terminado.
- `scripts/check-docs.ts`: valida que el índice enlace toda la documentación, que cada carpeta de
  `src/features/` tenga su ficha y que los archivos de dominio y funcionalidades lleven su
  comentario de cabecera (plan §9.3).
- Documentación completa del árbol del plan §9.1: PRD y glosario, Próximamente, visión general de
  la arquitectura, modelo de datos, seguridad, formato de la hoja, catálogo de departamentos, las 16
  reglas de conflicto, tokens de diseño, mapa de pantallas, ficha de carga del horario y siete
  runbooks de operación.
- Doce ADR con las decisiones de arquitectura (ADR-0001 a ADR-0012). ADR-0005 queda **Propuesto**:
  depende de si la Google Sheet puede compartirse por enlace.
- Tokens del sistema de diseño como variables CSS en `src/ui/tokens.css` (plan §8).
- Dominio completo de lectura de la hoja (`src/domain/`: `types`, `config`, `text`, `time`, `shift`,
  `names`, `catalog`, `workbook`, `validate`, `diff`, `presence`) y `src/data/excel.ts` como único
  punto que conoce SheetJS. 189 pruebas (177 con fixtures sintéticos, 12 contra el Excel real de la
  operación) y 99.57 % de cobertura de líneas (ficha: docs/features/carga-horario.md, plan Fase 1).
- `scripts/anonimizar-excel.ts` y `tests/fixtures/horario-anon.xlsx`: el fixture con el que se prueba
  sin usar nombres reales (ADR-0011).
- `tests/local/hoja-real.test.ts` (`npm run test:local`): verifica los criterios de aceptación del
  plan §6.5 contra el Excel real; se salta sola si no existe `referencias/privado/`.
- Demo local de la vista de empleado (`src/features/demo/`): sube un `.xlsx`, busca una persona y
  muestra su semana, su día y quién más trabaja ese día, sin Supabase ni login. Pantalla desechable,
  pedida fuera del plan para validar el dominio antes de la Fase 2 (ADR-0014 **Propuesto**, ficha:
  docs/features/demo.md).

- Esquema de base de datos completo (`supabase/migrations/20261104172348_esquema_inicial.sql`): las
  8 tablas del modelo, RLS en todas, y las funciones `is_admin`, `publish_import`, `activate_import`.
  Verificado contra un stack local de Supabase, no solo leído: 21 pruebas (`tests/db/`,
  `npm run test:db`) más una prueba manual completa en el navegador con el fixture anonimizado.
- Acceso de jefatura con Google: `src/data/auth.ts`, `app/useSesion.ts`, `app/RutaJefatura.tsx` (el
  guardián de sesión y el layout con menú lateral). ADR-0006 verificado en código: con sesión pero
  sin acceso se muestra «No tienes acceso de jefatura», tanto en la interfaz como a nivel de base de
  datos (RLS).
- Pantalla **Fuente de datos** (`src/features/fuente/Fuente.tsx`): subir el Excel, resumen de lectura
  por mes con diff contra el mes anterior, publicar, historial de versiones y «Volver a esta
  versión» (ficha: docs/features/fuente.md).
- `api/hoja.ts`: exporta el `.xlsx` de una Google Sheet, siguiendo ADR-0005 (**Propuesto**; escrito
  pero sin probar contra una hoja real).
- `src/data/imports.ts` y `src/data/content-hash.ts`: arman el payload de `publish_import` a partir
  de lo que lee `domain/workbook.ts`, y el hash de contenido que evita publicar el mismo archivo dos
  veces.
- Enrutador de la aplicación con React Router (ADR-0015, **Aceptado**): `/jefe/fuente`, `/demo`, y el
  punto de entrada `/s/:slug` para los enlaces de empleado de la Fase 3.
- `get_shared_view` (`supabase/migrations/20261104180132_get_shared_view.sql`): la única función que
  `anon` puede llamar, con el horario de toda la operación y los cambios de jefatura vigentes, sin
  exponer quién los hizo (plan §5.6).
- `domain/overlay.ts` (el horario efectivo: hoja + cambios de jefatura, ADR-0003) y `domain/share.ts`
  (slug aleatorio, vencimiento, vigencia de un enlace), con 20 pruebas nuevas.
- `src/data/sharedView.ts` y `src/data/shareLinks.ts`: llaman `get_shared_view` y reconstruyen sus
  tipos de dominio; crean, consultan y revocan el enlace de «toda la operación».
- Pantalla real de empleado en `/s/:slug` (`src/features/empleado/`): buscar persona, semana, tarjeta
  del día con el cambio de jefatura si lo hay, y «quién está ese día» en sus tres alcances. **Primer
  entregable usable del MVP** (ficha: docs/features/empleado.md).
- Botón de crear/copiar/revocar el enlace de la operación en Fuente de datos
  (`src/features/fuente/EnlaceOperacion.tsx`).
- `get_admin_schedule` (`supabase/migrations/20261104190000_get_admin_schedule.sql`): RPC interna,
  solo para `is_admin()`, con el horario completo de toda la operación y los cambios vigentes, sin
  pasar por `share_links`.
- `domain/grid.ts`: agrupar personas por departamento, filtrar por nombre/sede/rol, y la posición de
  las barras de la línea de tiempo 00–24 (turno de hoy recortado a medianoche, y la parte de un turno
  de ayer que cruza, como barra punteada).
- Pantalla **Horario completo** en `/jefe/horario` (`src/features/horario/`): vista Semana (grupos
  por departamento plegables, grid con nombre fijo) y vista Día (línea de tiempo), filtros, y panel de
  vista rápida de una persona. Las Fases 5 y 7 habilitaron después edición, registro y Compartir
  (ADR-0016 **Propuesto**; ficha: docs/features/horario.md).
- `src/data/meses.ts`: la reconstrucción de jsonb a tipos de dominio, compartida entre la vista de
  empleado y el horario completo (antes vivía solo en `data/sharedView.ts`).
- `domain/presence.ts` gana `combinarMeses` (antes vivía solo en `VistaPersona.tsx`), para que el
  horario completo también navegue semanas sin cortarse en el límite de un mes.
- **Cambiar un día** en `/jefe/horario`: panel para turno, libre o vacaciones, horarios rápidos del
  departamento, aviso de descanso (avisa y no bloquea), sede del día, compañeros y apoyo, motivo y
  nota. El cambio se guarda como capa sobre la hoja y se puede deshacer desde «Cambios · n» o con
  «Volver a lo de la hoja» (ficha: docs/features/horario.md; ADR-0016 actualizado).

- **Panel y conflictos** en `/jefe/panel`: métricas del día, cobertura y las 16 reglas sobre el
  horario efectivo. Asignar cobertura guarda un cambio de un día; «Aceptar como está» no toca la
  hoja. El menú muestra cuántos quedan pendientes (ficha: docs/features/panel.md).
- **Compartir completo** en `/jefe/compartir`: enlaces para operación, semana con filtros, día,
  persona o cambio; vencimientos de 24 horas, 7 días o fin de mes; copia, vista previa, activos y
  revocación. Horario, vista rápida, aviso de cambio y registro abren el alcance correspondiente
  (ficha: docs/features/compartir.md).
- Flujo E2E de producción (`npm run e2e`) en escritorio y móvil de 390 px: publicar, crear el
  enlace de la operación, consultar, cambiar un día, deshacer y revocar (plan Fase 8).
- Runbooks de pausa de Supabase Free, respaldo con `pg_dump` y corte preparado de v1 a v2
  ([ADR-0017](docs/adr/0017-corte-escalonado-de-v1.md), **Propuesto**). Hay un proyecto Supabase
  de pruebas y Vercel `shift-sync-soporte` conectado al repo público. El corte de v1 sigue
  pendiente. No se etiqueta `v1.0.0` ni se apaga v1.
- **Vista de mes del empleado.** En su enlace, cada persona puede cambiar entre «Tu semana» y «Tu
  mes». El mes muestra el calendario completo con su turno de cada día, con los mismos colores por
  franja horaria que la semana, y los días que jefatura cambió marcados con borde punteado
  ([ADR-0018](docs/adr/0018-vista-de-mes-y-cobertura.md), ficha: docs/features/empleado.md).
- **A quién escalar.** Bajo «Quién está ese día» aparecen «N2 en locación» y «Supervisores en
  locación»: quién de esos puestos está de turno en su sede ese día, con su horario. Cada día de la
  semana y del mes lleva además el contador «N2 n · Sup n». Si la sede no tiene N2 o no tiene
  supervisor en el catálogo, lo dice en vez de enseñar una lista vacía
  ([ADR-0018](docs/adr/0018-vista-de-mes-y-cobertura.md)).

### Cambiado

- Reasignación de sede en el catálogo de departamentos, a petición de jefatura: Atención Gestión
  Salas, Activo Fijo, Administrador de Redes, Especialistas de Redes, Auxiliares de Red y Soporte,
  Coordinador de Producto, Especialistas de Producto, QA, Supervisor Tercerias y Tercerias pasan a
  Megacentro; Soporte Tecnologico y Salas pasa a Phoenix Tower. «Activo Fijo» deja de existir como
  sede, al quedar sin departamentos propios; Coordinador Operaciones queda como el único Sin sede
  (ficha: docs/datos/catalogo-departamentos.md).
- «Vista de mes» deja de ser una caja «Próximamente» en la vista de empleado: ahora funciona.
  Quedan tres (Google Calendar, Avisos para marcar, Cronómetro de horas).
- La regla de quién cubre la supervisión de una sede pasa a estar escrita una sola vez
  (`src/domain/cobertura.ts`): la usan igual el panel de conflictos de jefatura y la vista de
  empleado, así que las dos pantallas no pueden contradecirse
  ([ADR-0018](docs/adr/0018-vista-de-mes-y-cobertura.md)).

### Corregido

- Un apellido con partícula (`FUENTES DE LEON NURIA`) rompía la regla de reparto nombre/apellido del
  plan §5.5 y producía «De Leon Nuria Fuentes» en vez de «Nuria Fuentes de Leon» (ADR-0013 **Propuesto**).
- `get_shared_view` devolvía las entradas de un import duplicadas en cada mes que cubre, cuando un
  solo import abarca más de un mes calendario (el caso real: octubre y noviembre en el mismo
  archivo). Encontrado probando en el navegador con el fixture real: «Toda la operación» mostraba el
  doble de personas de las que trabajaban ese día, y una persona mostraba un departamento distinto en
  la cabecera y en la tarjeta del día. Corregido filtrando también por fecha dentro del mes de cada
  versión; regresión cubierta en `tests/db/get_shared_view.test.ts`.
- La barra punteada del turno de «ayer» en la vista Día del horario completo no se veía: usaba el
  tono de **fondo** de la categoría del turno (muy claro) como `color` del borde punteado
  (`border: 1px dashed currentColor`), casi invisible contra el fondo de la línea de tiempo.
  Corregido usando el tono de **texto**, más oscuro.
- Al reabrir un día ya cambiado, el panel no recuperaba el motivo ni la nota, así que «Guardar
  cambio» pedía elegir el motivo otra vez. Ahora precarga motivo, nota y apoyo, como el mockup.
- `save_day_override` aceptaba turnos sin horas, motivos libres y apoyos inexistentes. La base ahora
  valida el payload además de la interfaz.
- «Asignar cobertura» podía aparentar éxito cuando no había ninguna persona disponible. Ahora la
  acción permanece deshabilitada hasta que exista y se elija una opción.
- En 390 px el menú lateral de jefatura tapaba la grilla y el botón «Editar». Ahora pasa a una
  barra superior bajo 700 px, y la columna de nombre fija deja de cubrir las celdas.

### Seguridad

- `referencias/` queda fuera del control de versiones: contiene las capturas y mockups del diseño
  con nombres y horarios reales, y el Excel de la operación. Antes del cambio, un `git add .` los
  habría publicado (ADR-0011).
- `.gitignore` cubre también `.env*` (salvo `.env.example`) y los `.xlsx` que no sean fixtures.
- Cabeceras de seguridad en `vercel.json` y aviso explícito en `.env.example` de que la clave de
  servicio nunca lleva el prefijo `VITE_`.
- Vitest fijado en `~4.0` y auditoría del CI acotada a las dependencias de producción, que están
  limpias (ADR-0012).
