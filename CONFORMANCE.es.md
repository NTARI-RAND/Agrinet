> Traducción comunitaria (borrador) — Política P2-002 de NTARI, Difusión Multilingüe Global. Fuente: CONFORMANCE.md (original en inglés, instantánea del 2026-12-31). Borrador comunitario asistido por máquina, pendiente de revisión por mantenedores regionales conforme a P2-002 §3.1. Las especificaciones técnicas centrales permanecen en inglés conforme a §2.2.
>
> ¿Encontraste un error en esta traducción? Tu corrección es una contribución
> bienvenida y valorada: haz un fork del repositorio y abre un pull request en
> <https://github.com/NTARI-RAND/Agrinet>.

> **El original en inglés es normativo.** Esta traducción se ofrece para lectura, no para interpretación: donde difiera de `CONFORMANCE.md`, rige el inglés. Las palabras clave normativas (MUST, MUST NOT, SHOULD, SHOULD NOT, MAY), los nombres de campos, las etiquetas y los identificadores se mantienen en inglés porque constituyen el contrato de conformidad.

# Conformidad — Arquitectura de Doble Faz (Janus-Facing Architecture)

La autodescripción del repositorio en los propios términos de la arquitectura, expuesta **antes** de cualquier cosa específica del producto, según la regla de orden de la arquitectura. Cada afirmación de conformidad está vinculada al mecanismo y a la verificación que la hacen cumplir, o bien se etiqueta como suplencia o como en revisión. La prosa no vinculada es marketing.

La arquitectura es la **Arquitectura de Doble Faz (JFA)** — el documento unificado de arquitectura de NTARI, documentación libre bajo el común AGPL-3.0 del proyecto.

## Declaración de rol

Agrinet es una **economía** de la **capa de Economía y Educación** de JFA — la instancia de economía de referencia: coordinación e intercambio agrícolas, que aplica las cuatro capas inferiores (sustrato, registro, pacto, gobernanza) a una actividad socioeconómica específica. Lleva su propia instancia de registro por operador y adopta la escala de evaluación del pacto en el nivel económico.

| Término de este repositorio | Rol en la arquitectura |
|---|---|
| Mycelium | el **libro mayor de diálogos por operador** — de solo adición, encadenado por hashes, sellado por diálogo |
| Operador | un **operador**: una instancia de plataforma que mantiene su propia bitácora |
| Adopción de LBTAS | el **pacto** en el nivel económico — distribuciones, nunca promedios |
| Liquidación en depósito de garantía | la postura de **fase uno** de la economía: depósito de garantía ahora, crédito después, por gobernanza |

## Invariantes y sus vínculos — según el estado de `main`

Honestidad ante todo: **la maquinaria de economía de miembros de JFA está en revisión, no en `main`.** La delimitación de la bitácora por operador, el stub de checkpoint de testigo, el modelo de operador y la contabilidad de intercambios de saldo neto cero viven en ramas de refactorización abiertas; `main` es hoy la aplicación sin ellos. Cada invariante de abajo queda vinculado cuando su rama se integra, y esta tabla se actualiza en el mismo PR (la regla de viajar juntos).

| Invariante (arquitectura) | Estado | Mecanismo comprometido |
|---|---|---|
| El libro mayor es **de solo adición**; las correcciones son entradas nuevas; una desestimación anota, nunca borra | In review (en revisión) | Mycelium: bitácoras por intercambio encadenadas por hashes; sin actualización, sin borrado |
| La unidad atómica es el **diálogo**, sellado cuando está completo y en reposo | In review (en revisión) | Sello del diálogo mantenido abierto por reclamos de daño no resueltos; a quienes no califican se les asigna un valor por defecto marcado |
| **Ninguna PII en el común** | In review (en revisión) | La cadena compromete la forma de un intercambio; la narrativa se referencia, es local del miembro y borrable |
| Cada operador mantiene su **propia bitácora**; no hay cadena global | In review (en revisión) | Delimitación de la bitácora por operador; atestiguamiento (no consenso) como modelo de no equivocación |
| Atestiguamiento con independencia; los despliegues de un solo testigo son **suplencias etiquetadas** | In review (stand-in) (en revisión; suplencia) | Stub de checkpoint de testigo; la federación es el problema abierto 2 |
| La reputación se lleva como una **distribución completa**, nunca promediada | In review (en revisión) | LBTAS v2 (la versión sin promedios) es el piso de adopción |
| Los saldos son una **función determinista del registro sellado**; los intercambios dan un saldo neto de cero | In review (en revisión) | Contabilidad de intercambios de saldo neto cero |
| La liquidación es en **depósito de garantía**; el paso al crédito es gobernanza, nunca un valor por defecto del código | Standing posture (postura permanente) | Depósito de garantía primero; cualquier paso a crédito emitido por los miembros requiere la aprobación de la Junta, aviso a la membresía y una revisión regulatoria completada |

## Suplencias y cuestiones residuales abiertas

- **Suplencia de un solo testigo.** Hasta que testigos independientes contrafirmen los checkpoints del operador, la no equivocación del registro es autoatestiguada y se etiqueta como tal.
- **El crédito no está activado.** El depósito de garantía es lo opuesto al crédito y se describe llanamente como tal; el arranque en tres fases (primero el volumen y la integridad mostrada) rige cuándo cambia eso.
- **La federación entre operadores** existe en forma provisional (pares inscritos en el registro, manejo provisional de conflictos reconocido como tal); los checkpoints atestiguados son el objetivo nombrado para la no equivocación entre operadores.

## Declaración de dependencias

Adopta la escala del pacto (LBTAS, piso v2) y lleva su propia instancia de registro. Independiente del coordinador del sustrato de cómputo — una economía depende de las capas que tiene debajo, nunca de una economía hermana ni de un coordinador en particular.

## Notas específicas del producto (al final, según la regla de orden)

### Lecturas acotadas de la aplicación

Las páginas de conversaciones conservan la frontera de cuenta y de propietario en cada
escaneo. El directorio de cuentas aplica una lista de permitidos a los campos de
descubrimiento, ofrece una ubicación aproximada solo tras la aceptación expresa de
compartirla y excluye la reputación escalar. Las continuaciones cifradas vinculan la
cuenta, la colección, los filtros y el límite. Las pruebas HTTP de colecciones y la
verificación con DynamoDB Local ejercitan estas fronteras. Véase
[Paginación de colecciones](backend/docs/collection-pagination.md).

La economía de referencia. Su modelo de operador/federación es la referencia nombrada para el objetivo de diseño de frontend-como-operador del sustrato.

El chat privado de la aplicación usa el `userId` de la cuenta de backend verificada como
propietario inmutable de la conversación. Las rutas de conversaciones/mensajes y las
descargas de adjuntos hacen cumplir esa frontera; las claves de integración compartidas no
aportan ninguna identidad de participante. Las filas heredadas sin propietario permanecen
inaccesibles a la espera de una asignación explícita por parte del operador. Vínculos:
`backend/middleware/chatAuth.js`, `conversationOwner.js`, `attachmentOwner.js`, las
escrituras condicionales del modelo de conversación y
`backend/__tests__/conversationAccess.test.js`. Esto no promueve el chat privado a diálogo
sellado del común ni cambia las afirmaciones en revisión sobre el libro mayor de más
arriba. SSE usa la misma identidad verificada del propietario antes de los encabezados del
flujo, lo cual está implementado en `backend/lib/conversationStreams.js` y verificado por
`backend/__tests__/conversationStreams.test.js`. El feed global sin restricciones queda
retirado. Los flujos caducan con el token de la cuenta y se cierran cuando se elimina
localmente su elemento padre, tras una limpieza de mensajes reintentable. Los flujos se
desconectan antes de superar su límite de búfer de salida por conexión. Las protecciones
compartidas de solicitudes/capacidad se vinculan a la cuenta verificada; se requiere Redis
entre réplicas. Los vínculos incluyen `backend/middleware/streamConcurrency.js`,
`backend/__tests__/streamCapacity.test.js` y la prueba opcional con Redis real
`streamSharedCapacity.test.js`. La capacidad compartida no proporciona entrega de eventos
entre réplicas ni invalidación por eliminación. Véase
`backend/docs/conversation-ownership.md` para los límites de migración y de integración de
clientes.

La API de mensajes de la aplicación admite recibos de reintento opcionales, delimitados al
llamante autenticado y a la conversación. Son metadatos operativos privados, no entradas de
diálogo sellado ni del común; almacenan hashes y referencias de mensajes, no narrativa.
Esto no promueve ningún vínculo en revisión de más arriba. Véase
[`backend/docs/retry-safe-messages.md`](backend/docs/retry-safe-messages.md) para la
protección, los requisitos de despliegue, los límites ante caídas y las verificaciones
ejecutables.

### Planificador de huerto en el navegador

La página `/garden-planner` de Next.js es una ayuda de planificación local del miembro, no
un libro mayor ni una nueva implementación de protocolo. Reutiliza la utilidad existente
de huerto por pie cuadrado para el espaciado, las reglas de cultivos adyacentes y las
estimaciones fijas de maduración. La interfaz de usuario declara los límites de esas
estimaciones.

El guardado es explícito y local del navegador; la exportación/importación en JSON
versionado proporciona una copia portátil y editable sin servicios de cuenta ni de
proveedor. El formato contiene solo la versión, la fecha de siembra y la disposición de
los cultivos. No se envía al registro compartido ni a la federación. No cambia ningún
vínculo de liquidación, pacto, reputación, identidad ni gobernanza, y los estados en
revisión de más arriba siguen en revisión.

`frontend/tests/gardenPlanner.test.cjs` verifica los totales de cultivos, las fechas de
cosecha en día bisiesto, los conflictos entre cultivos adyacentes, el impacto del cambio de
tamaño, la ida y vuelta portátil, las importaciones inválidas y los errores de
almacenamiento. Esto es verificación de funcionalidad, no una afirmación de que este
repositorio haga cumplir ahora los invariantes delegados de JFA.
