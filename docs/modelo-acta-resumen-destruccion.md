# Propuesta backend: acta resumen de destrucción

## Objetivo

Registrar un acta resumen que agrupe varias actas individuales de destrucción, manteniendo los números y la trazabilidad de las actas y contramuestras originales.

Cada recepción puede originar una cabecera individual en `destructions_headers`. Sus muestras se relacionan mediante `destructions_details`, que conserva referencias a `destructionHeader`, `storage` (contramuestra) y `substance`. El resumen debe ser una entidad aparte; no debe reemplazar el número de las actas individuales.

## Modelo propuesto

### `destruction_summaries`

| Campo | Tipo sugerido | Regla |
|---|---|---|
| `id` | `BIGINT` | PK autogenerada |
| `act_number` | `VARCHAR(100)` | Obligatorio; número propio del resumen, único |
| `date_destruction` | `DATE` | Obligatorio |
| `observation` | `TEXT` | Opcional |
| `state` | `VARCHAR(30)` | Obligatorio; por ejemplo `COMPLETADO` o `CANCELADO` |
| `method_destruction_id` | `BIGINT` | FK a métodos de destrucción |
| `user_id` | `BIGINT` | FK al usuario que registra la operación |
| `created_at` | `TIMESTAMP` | Auditoría |
| `updated_at` | `TIMESTAMP` | Auditoría |
| `deleted_at` | `TIMESTAMP NULL` | Si el proyecto usa borrado lógico |

No guardar un total único que mezcle gramos y unidades. Calcular los totales desde los detalles y devolverlos separados por tipo de medida cuando corresponda.

### `destruction_summary_items`

Tabla de relación entre el resumen y cada acta individual incluida.

| Campo | Tipo sugerido | Regla |
|---|---|---|
| `id` | `BIGINT` | PK autogenerada |
| `destruction_summary_id` | `BIGINT` | FK a `destruction_summaries.id` |
| `destruction_header_id` | `BIGINT` | FK a `destructions_headers.id` |
| `source_act_number` | `VARCHAR(100)` | Copia histórica del número individual al crear el resumen |
| `created_at` | `TIMESTAMP` | Auditoría |

Restricciones recomendadas:

- `UNIQUE (destruction_summary_id, destruction_header_id)` para no agregar dos veces la misma acta al mismo resumen.
- Impedir que un acta individual pendiente se asocie a más de un resumen activo/completado. Si se permiten anulaciones y reprocesos, liberar esa restricción solo al cancelar el resumen mediante una regla transaccional.

`source_act_number` preserva el número que se imprimirá en el resumen aunque posteriormente cambie el formato o la descripción de la cabecera individual. La cabecera individual no debe renumerarse.

### Relaciones

```text
destruction_summaries 1 ─── N destruction_summary_items N ─── 1 destructions_headers
                                                                  │
                                                                  └── 1 ─── N destructions_details
                                                                                ├── storage (contramuestra)
                                                                                └── substance ─── reception
```

Los detalles no se copian ni se reasignan al resumen. Se consultan a través de las cabeceras individuales asociadas. Así se conserva la relación actual `destructions_details.destructionHeader` y `destructions_details.storage`.

## API sugerida

### Crear y completar un resumen

`POST /api/v1/destruction-summaries`

```json
{
  "act_number": "10/2025",
  "date_destruction": "2025-10-01",
  "observation": "Sin observaciones",
  "state": "COMPLETADO",
  "methodDestruction": { "id": 1 },
  "user": { "id": 5 },
  "destructionHeaderIds": [137, 138, 139]
}
```

El backend debe obtener los números individuales desde las cabeceras, por ejemplo `137`, `138`, `139`; el frontend no debe ser la fuente autoritativa de esos números.

### Consultar resumen y datos para el PDF

- `GET /api/v1/destruction-summaries` — listado paginado.
- `GET /api/v1/destruction-summaries/{id}` — cabecera, actas individuales, muestras y contramuestras.

Respuesta sugerida del detalle:

```json
{
  "id": 25,
  "act_number": "10/2025",
  "date_destruction": "2025-10-01",
  "observation": "Sin observaciones",
  "state": "COMPLETADO",
  "methodDestruction": { "id": 1, "name": "Incineración" },
  "user": { "id": 5 },
  "destructionActs": [
    { "id": 137, "act_number": "137" },
    { "id": 138, "act_number": "138" },
    { "id": 139, "act_number": "139" }
  ],
  "details": [
    {
      "id": 900,
      "destructionHeader": { "id": 137, "act_number": "137" },
      "storage": { "id": 44 },
      "substance": { "id": 701, "nue": "6859531" },
      "weight": 34.82,
      "measurement_type": "GRAMOS"
    }
  ],
  "totals": {
    "grams": 35.93,
    "units": 0
  }
}
```

## Reglas transaccionales

La creación debe ejecutarse en una transacción única:

1. Validar que `destructionHeaderIds` no esté vacío y no tenga duplicados.
2. Bloquear las cabeceras seleccionadas para evitar que dos usuarios las procesen simultáneamente.
3. Validar que todas existan, sigan pendientes y no estén asociadas a otro resumen activo/completado.
4. Cargar todos sus `destructions_details`; validar que existan detalles y evitar incluir dos veces el mismo detalle o contramuestra.
5. Crear `destruction_summaries` y sus filas `destruction_summary_items`.
6. Actualizar los estados de las cabeceras y detalles de acuerdo con la regla de negocio actual, sin modificar sus números ni reasignar sus relaciones.
7. Confirmar la transacción. Ante cualquier error, revertir todos los cambios.

El PDF debe usar `destruction_summaries.act_number` como número del resumen y listar los `source_act_number` asociados. Cada sustancia debe incluir el ID o número de su acta individual de origen para mantener la trazabilidad.

## Resultado para frontend

El frontend enviaría un solo `POST` con los IDs seleccionados, recibiría el resumen persistido y generaría/descargaría el PDF desde esa respuesta. La tabla de resúmenes podría volver a consultarlo y descargarlo después.
