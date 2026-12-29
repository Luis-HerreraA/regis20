<template>
  <div>
    <Button
      v-if="!autoOpen"
      icon="pi pi-play"
      class="p-button-text p-button-success"
      v-tooltip="'Procesar destrucción'"
      @click="openDialog"
    />

    <Dialog
      v-model:visible="visible"
      maximizable
      modal
      :style="{ width: '50rem' }"
      header="Procesar Destrucción"
    >
      <template #header>
        <span class="text-xl font-semibold">{{ dialogTitle }}</span>
      </template>

      <div
        v-if="isLoading"
        class="flex justify-content-center align-items-center"
        style="height: 250px"
      >
        <ProgressSpinner />
      </div>

      <div v-else class="dialog-content">
        <div class="grid formgrid p-fluid">
          <div class="field col-12 md:col-6">
            <label for="act_number">N° Acta <span class="required">*</span></label>
            <InputText
              id="act_number"
              v-model="form.act_number"
              placeholder="Ej: 01/2025"
              :class="{ 'p-invalid': errors.act_number }"
            />
            <small v-if="errors.act_number" class="p-error">{{ errors.act_number }}</small>
          </div>
          <small v-if="targetDestructions.length > 1" class="field col-12 text-500">
            Ingrese el número del acta resumen. Los números de las actas individuales se conservarán
            y aparecerán agrupados en el documento.
          </small>
          <small v-if="errors.source_act_number" class="field col-12 p-error">
            {{ errors.source_act_number }}
          </small>

          <div class="field col-12 md:col-6">
            <label for="date_destruction">Fecha Destrucción <span class="required">*</span></label>
            <Calendar
              id="date_destruction"
              v-model="form.date_destruction"
              dateFormat="dd/mm/yy"
              showIcon
              :class="{ 'p-invalid': errors.date_destruction }"
            />
            <small v-if="errors.date_destruction" class="p-error">{{
              errors.date_destruction
            }}</small>
          </div>

          <div class="field col-12 md:col-6">
            <label for="methodDestruction"
              >Método de Destrucción <span class="required">*</span></label
            >
            <Dropdown
              id="methodDestruction"
              v-model="form.methodDestruction"
              :options="methodsDestructions"
              optionLabel="name"
              placeholder="Seleccione un método"
              :class="{ 'p-invalid': errors.methodDestruction }"
            />
            <small v-if="errors.methodDestruction" class="p-error">{{
              errors.methodDestruction
            }}</small>
          </div>

          <div class="field col-12">
            <label for="observation">Observación</label>
            <Textarea
              id="observation"
              v-model="form.observation"
              rows="3"
              placeholder="Ingrese una observación (opcional)"
            />
          </div>
        </div>

        <!-- Sección de Sustancias Asociadas al final -->
        <div v-if="destructionDetails.length > 0" class="mt-5">
          <h5 class="mb-3">Sustancias a Destruir</h5>
          <DataTable
            :value="destructionDetails"
            size="small"
            class="p-datatable-sm"
            responsiveLayout="scroll"
          >
            <Column field="id" header="ID" style="width: 60px" />
            <Column header="Sustancia">
              <template #body="slotProps">
                {{ slotProps.data.substance?.substanceType?.name || '—' }}
              </template>
            </Column>
            <Column header="N° NUE">
              <template #body="slotProps">
                {{ slotProps.data.substance?.nue || '—' }}
              </template>
            </Column>
            <Column header="N° Acta">
              <template #body="slotProps">
                {{ slotProps.data.substance?.reception?.number || '—' }}
              </template>
            </Column>
            <Column header="Acta destrucción origen">
              <template #body="slotProps">
                {{
                  slotProps.data.destructionHeader?.id
                    ? `#${slotProps.data.destructionHeader.id} — ${slotProps.data.destructionHeader.act_number || '—'}`
                    : '—'
                }}
              </template>
            </Column>
            <Column header="ID Contramuestra">
              <template #body="slotProps">
                {{ slotProps.data.storage?.id || '—' }}
              </template>
            </Column>
            <Column field="weight" header="Peso (gr)">
              <template #body="slotProps">
                {{ slotProps.data.weight ? Number(slotProps.data.weight).toFixed(2) : '—' }}
              </template>
            </Column>
          </DataTable>
        </div>
      </div>
      <template #footer>
        <Button label="Cancelar" icon="pi pi-times" @click="closeDialog" text />
        <Button
          v-if="Number(form.methodDestruction?.id) === 1"
          label="Previsualizar incineración"
          icon="pi pi-eye"
          severity="warning"
          outlined
          @click="previewDestruction"
          :loading="isPreviewing"
          :disabled="isLoading || isSaving"
        />
        <Button
          label="Revisar y procesar"
          icon="pi pi-check"
          @click="requestUpdateDestruction"
          :disabled="isLoading || isSaving || detailsLoadFailed"
        />
      </template>
    </Dialog>

    <Dialog
      v-model:visible="reviewVisible"
      modal
      header="Revisar acta resumen"
      :style="{ width: 'min(46rem, 95vw)' }"
      :closable="!isSaving"
      :closeOnEscape="!isSaving"
    >
      <p class="mb-3">Confirme las actas que se procesarán y los datos del resumen.</p>
      <div class="grid mb-3">
        <div class="col-12 md:col-6"><strong>Actas origen:</strong> {{ targetDestructions.length }}</div>
        <div class="col-12 md:col-6"><strong>Detalles:</strong> {{ destructionDetails.length }}</div>
        <div class="col-12 md:col-6"><strong>N° acta resumen:</strong> {{ form.act_number || '—' }}</div>
        <div class="col-12 md:col-6"><strong>Fecha:</strong> {{ formatDisplayDate(form.date_destruction) }}</div>
        <div class="col-12 md:col-6"><strong>Método:</strong> {{ form.methodDestruction?.name || '—' }}</div>
        <div class="col-12"><strong>Cantidad total de detalles:</strong> {{ reviewAmountSummary }}</div>
      </div>
      <DataTable :value="targetDestructions" size="small" scrollable scrollHeight="14rem">
        <Column field="act_number" header="Acta de destrucción" />
        <Column field="id" header="ID" />
        <Column header="Cantidad">
          <template #body="slotProps">{{ Number(slotProps.data.weight || 0).toFixed(2) }}</template>
        </Column>
      </DataTable>
      <p class="text-500 mt-3 mb-0">Al confirmar, se procesarán estas actas y se descargará el PDF resumen.</p>
      <template #footer>
        <Button label="Volver a editar" text :disabled="isSaving" @click="reviewVisible = false" />
        <Button
          label="Confirmar y procesar"
          icon="pi pi-check"
          :loading="isSaving"
          :disabled="isSaving"
          @click="updateDestruction"
        />
      </template>
    </Dialog>
  </div>
</template>

<script>
import { ref, computed, onMounted } from 'vue'
import { useToast } from 'primevue/usetoast'
import destructionsService from '@/services/destructionsHeaderService.js'
import destructionDetailsService from '@/services/destructionDetailsService.js'
import destructionSummariesService from '@/services/destructionSummariesService.js'
import methodsDestructionsService from '@/services/methodsDestructionsService.js'
import { generarActaDestruccionMetodo1PDF } from '@/others/generarActaDestruccionMetodo1.js'
import { generarActaDestruccionCompletadoPDF } from '@/others/generarActaDestruccionCompletado.js'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import InputNumber from 'primevue/inputnumber'
import Calendar from 'primevue/calendar'
import Dropdown from 'primevue/dropdown'
import Textarea from 'primevue/textarea'
import ProgressSpinner from 'primevue/progressspinner'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'

export default {
  name: 'EditDestruction',
  components: {
    Button,
    Dialog,
    InputText,
    InputNumber,
    Calendar,
    Dropdown,
    Textarea,
    ProgressSpinner,
    DataTable,
    Column,
  },
  props: {
    destruction: {
      type: Object,
      default: null,
    },
    destructions: {
      type: Array,
      default: () => [],
    },
    autoOpen: {
      type: Boolean,
      default: false,
    },
  },
  emits: ['updated', 'close'],

  setup(props, { emit }) {
    const toast = useToast()
    const visible = ref(false)
    const isLoading = ref(false)
    const isSaving = ref(false)
    const isPreviewing = ref(false)
    const reviewVisible = ref(false)
    const detailsLoadFailed = ref(false)
    const methodsDestructions = ref([])
    const destructionDetails = ref([])
    const targetDestructions = computed(() =>
      props.destructions.length > 0
        ? props.destructions
        : props.destruction
          ? [props.destruction]
          : [],
    )
    const dialogTitle = computed(() =>
      targetDestructions.value.length > 1
        ? `Procesar destrucción (${targetDestructions.value.length} actas)`
        : `Procesar destrucción #${targetDestructions.value[0]?.id ?? ''}`,
    )

    const stateOptions = ref([
      'PENDIENTE',
      'COMPLETADO',
      'CANCELADO',
      'BORRADOR',
      'DESTRUCCION_MASIVA',
    ])

    const form = ref({
      act_number: '',
      date_destruction: null,
      observation: '',
      state: 'COMPLETADO',
      weight: null,
      methodDestruction: null,
    })

    const reviewAmountSummary = computed(() => {
      const totals = destructionDetails.value.reduce((result, detail) => {
        const measurementType = String(
          detail?.measurement_type || detail?.substance?.measurement_type || '',
        ).toLowerCase()
        const unit = measurementType.includes('unidad') || measurementType.includes('paquete')
          ? 'und'
          : 'gr'
        const amount = unit === 'und'
          ? Number(detail?.unit_quantity ?? detail?.weight ?? 0)
          : Number(detail?.weight || 0)
        result[unit] = (result[unit] || 0) + amount
        return result
      }, {})
      return Object.entries(totals)
        .map(([unit, amount]) => `${unit === 'und' ? Math.trunc(amount) : amount.toFixed(2)} ${unit}`)
        .join(' · ') || '—'
    })

    const errors = ref({})

    const parseDateDDMMYYYY = (dateStr) => {
      if (!dateStr) return null
      const [day, month, year] = dateStr.split('-')
      return new Date(year, month - 1, day)
    }

    const openDialog = async () => {
      visible.value = true
      isLoading.value = true
      await Promise.all([loadMethodsDestructions(), loadDestructionDetails()])
      loadDestructionData()
      isLoading.value = false
    }

    const loadDestructionDetails = async () => {
      detailsLoadFailed.value = false
      try {
        const detailGroups = await Promise.all(
          targetDestructions.value.map(async (destruction) => {
            const { data } = await destructionDetailsService.getByHeaderId(destruction.id)
            const details = data.content || data || []
            return details.map((detail) => {
              const sourceHeaderId = String(
                detail.destructionHeader?.id ?? detail.destructionHeader ?? destruction.id,
              )
              const sourceHeader =
                targetDestructions.value.find(
                  (header) => String(header.id) === sourceHeaderId,
                ) || destruction
              return { ...detail, destructionHeader: sourceHeader }
            })
          }),
        )
        const uniqueDetails = new Map()
        detailGroups.flat().forEach((detail, index) => {
          const key = detail.id != null ? String(detail.id) : `detail-${index}`
          if (!uniqueDetails.has(key)) uniqueDetails.set(key, detail)
        })
        destructionDetails.value = [...uniqueDetails.values()]
        console.log('✅ Detalles de destrucción cargados:', destructionDetails.value)
      } catch (error) {
        detailsLoadFailed.value = true
        console.error('❌ Error cargando detalles de destrucción:', error)
        toast.add({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudieron cargar los detalles de la destrucción',
          life: 3000,
        })
        destructionDetails.value = []
      }
    }

    const closeDialog = () => {
      visible.value = false
      reviewVisible.value = false
      errors.value = {}
      emit('close')
    }

    const loadMethodsDestructions = async () => {
      try {
        const { data } = await methodsDestructionsService.getAll()
        methodsDestructions.value = data.content || data || []
      } catch (error) {
        console.error('❌ Error cargando métodos de destrucción:', error)
        toast.add({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudieron cargar los métodos de destrucción',
          life: 3000,
        })
      }
    }

    const loadDestructionData = () => {
      const headers = targetDestructions.value
      const firstHeader = headers[0] || {}
      const sameMethod = headers.every(
        (header) =>
          String(header.methodDestruction?.id ?? '') ===
          String(firstHeader.methodDestruction?.id ?? ''),
      )
      const sameObservation = headers.every(
        (header) => (header.observation || '') === (firstHeader.observation || ''),
      )
      form.value = {
        act_number: headers.length > 1 ? '' : firstHeader.act_number || '',
        date_destruction: '',
        observation: sameObservation ? firstHeader.observation || '' : '',
        state: 'COMPLETADO',
        weight: headers.reduce((total, header) => total + Number(header.weight || 0), 0) || null,
        methodDestruction: sameMethod ? firstHeader.methodDestruction || null : null,
      }
    }

    const formatDate = (date) => {
      if (!date) return ''
      const d = new Date(date)
      const day = String(d.getDate()).padStart(2, '0')
      const month = String(d.getMonth() + 1).padStart(2, '0')
      const year = d.getFullYear()
      return `${day}-${month}-${year}`
    }

    const formatDateIso = (date) => {
      if (!date) return ''
      const d = new Date(date)
      const day = String(d.getDate()).padStart(2, '0')
      const month = String(d.getMonth() + 1).padStart(2, '0')
      const year = d.getFullYear()
      return `${year}-${month}-${day}`
    }

    const formatDisplayDate = (date) =>
      date instanceof Date && !Number.isNaN(date.getTime())
        ? date.toLocaleDateString('es-CL')
        : '—'

    const validateForm = () => {
      errors.value = {}

      if (!form.value.act_number) {
        errors.value.act_number = 'El número de acta es requerido'
      } else if (form.value.act_number.length > 255) {
        errors.value.act_number = 'El número del acta resumen no puede superar 255 caracteres'
      }

      if (!form.value.date_destruction) {
        errors.value.date_destruction = 'La fecha de destrucción es requerida'
      }

      if (!form.value.methodDestruction) {
        errors.value.methodDestruction = 'Debe seleccionar un método de destrucción'
      }

      const sourceActTooLong = targetDestructions.value.find(
        (header) => String(header.act_number || '').length > 100,
      )
      if (targetDestructions.value.length > 1 && sourceActTooLong) {
        errors.value.source_act_number =
          `El acta individual ${sourceActTooLong.act_number} supera los 100 caracteres permitidos en el resumen.`
      }

      return Object.keys(errors.value).length === 0
    }

    const previewDestruction = async (documentType = 'destruction') => {
      if (!form.value.methodDestruction) {
        errors.value = {
          ...errors.value,
          methodDestruction: 'Debe seleccionar un método para previsualizar el acta',
        }
        toast.add({
          severity: 'warn',
          summary: 'Método requerido',
          detail: 'Seleccione el método de destrucción para determinar el formato del acta',
          life: 3000,
        })
        return
      }

      errors.value = { ...errors.value, methodDestruction: undefined }
      const previewWindow = window.open('', '_blank')

      if (!previewWindow) {
        toast.add({
          severity: 'warn',
          summary: 'Ventana bloqueada',
          detail: 'Permita las ventanas emergentes para previsualizar el acta',
          life: 4000,
        })
        return
      }

      isPreviewing.value = true
      try {
        const previewHeader = {
          ...(targetDestructions.value[0] || {}),
          act_number: form.value.act_number || null,
          date_destruction: form.value.date_destruction || null,
          observation: form.value.observation || null,
          state: 'BORRADOR',
          weight: form.value.weight,
          methodDestruction: form.value.methodDestruction,
        }
        const previewOptions = { preview: true, draft: true, previewWindow }

        if (documentType === 'incineration') {
          await generarActaDestruccionMetodo1PDF(
            previewHeader,
            previewOptions,
            destructionDetails.value,
          )
        } else {
          await generarActaDestruccionCompletadoPDF(
            previewHeader,
            destructionDetails.value,
            previewOptions,
          )
        }

        toast.add({
          severity: 'success',
          summary: 'Vista previa generada',
          detail:
            documentType === 'incineration'
              ? 'El borrador del acta de incineración se abrió en una pestaña nueva'
              : 'El borrador del acta de destrucción se abrió en una pestaña nueva',
          life: 3000,
        })
      } catch (error) {
        if (!previewWindow.closed) previewWindow.close()

        console.error('❌ Error previsualizando acta de destrucción:', error)
        toast.add({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudo previsualizar el acta de destrucción',
          life: 3000,
        })
      } finally {
        isPreviewing.value = false
      }
    }

    const updateDestruction = async () => {
      if (isSaving.value) return
      if (!validateForm()) {
        toast.add({
          severity: 'warn',
          summary: 'Atención',
          detail: 'Por favor complete todos los campos requeridos',
          life: 3000,
        })
        return
      }

      isSaving.value = true
      try {
        const payload = {
          date_destruction: formatDate(form.value.date_destruction),
          observation: form.value.observation || null,
          state: form.value.state,
          weight: Number(form.value.weight),
          methodDestruction: form.value.methodDestruction,
        }

        const updatedHeaderIds = []
        let lastUpdatedHeader = null
        try {
          for (const destruction of targetDestructions.value) {
            const { data } = await destructionsService.update(destruction.id, {
              ...payload,
              act_number:
                targetDestructions.value.length > 1
                  ? destruction.act_number
                  : form.value.act_number,
              weight:
                targetDestructions.value.length > 1
                  ? Number(destruction.weight || 0)
                  : Number(form.value.weight),
              user: destruction.user,
            })
            lastUpdatedHeader = data
            updatedHeaderIds.push(destruction.id)

            const headerId = String(destruction.id)
            const headerDetails = destructionDetails.value.filter(
              (detail) => String(detail.destructionHeader?.id ?? detail.destructionHeader) === headerId,
            )
            for (const detail of headerDetails) {
              await destructionDetailsService.update(detail.id, {
                ...detail,
                state: 'COMPLETADO',
                destructionHeader: detail.destructionHeader || destruction,
                substance: detail.substance,
                storage: detail.storage,
              })
            }
          }
        } catch (processingError) {
          if (updatedHeaderIds.length > 0) {
            toast.add({
              severity: 'warn',
              summary: 'Procesamiento parcial',
              detail: `${updatedHeaderIds.length} cabecera(s) se actualizaron antes del error. El backend actual procesa cada ID por separado y no revierte cambios previos.`,
              life: 6000,
            })
            emit('updated', { partial: true, processedIds: updatedHeaderIds })
            closeDialog()
            return
          }
          throw processingError
        }

        // Solo el flujo masivo crea un acta resumen; puede incluir una o varias actas.
        if (props.destructions.length > 0) {
          const summaryHeader = {
            ...targetDestructions.value[0],
            act_number: form.value.act_number,
            date_destruction: formatDate(form.value.date_destruction),
            observation: form.value.observation || null,
            weight: Number(form.value.weight),
            methodDestruction: form.value.methodDestruction,
          }

          const summaryPayload = {
            actNumber: form.value.act_number.trim(),
            dateDestruction: formatDateIso(form.value.date_destruction),
            observation: form.value.observation || null,
            methodDestructionId: Number(form.value.methodDestruction?.id),
            destructionHeaderIds: targetDestructions.value.map((header) => header.id),
          }

          try {
            await destructionSummariesService.create(summaryPayload)
          } catch (summaryError) {
            console.error('Error guardando el acta resumen de destrucción:', summaryError)
            toast.add({
              severity: 'error',
              summary: 'Resumen no registrado',
              detail:
                summaryError.response?.data?.message ||
                'Las actas individuales se procesaron, pero no se pudo registrar el resumen. Contacte soporte antes de volver a procesarlas.',
              life: 7000,
            })
            emit('updated', { partial: true, processedIds: updatedHeaderIds })
            closeDialog()
            return
          }

          try {
            await generarActaDestruccionMetodo1PDF(
              summaryHeader,
              {},
              destructionDetails.value,
            )
            toast.add({
              severity: 'success',
              summary: 'Acta resumen lista',
              detail: 'El PDF se descargó y también está disponible en la pestaña Actas resumen.',
              life: 5000,
            })
          } catch (reportError) {
            console.error('Error generando el PDF del acta resumen de destrucción:', reportError)
            toast.add({
              severity: 'warn',
              summary: 'Resumen registrado; PDF no descargado',
              detail: 'El resumen quedó guardado y puede volver a descargarse desde la pestaña de resúmenes.',
              life: 6000,
            })
          }
        }

        reviewVisible.value = false
        emit('updated', lastUpdatedHeader)
        closeDialog()
      } catch (error) {
        console.error('❌ Error actualizando destrucción:', error)
        toast.add({
          severity: 'error',
          summary: 'Error',
          detail: error.response?.data?.message || 'No se pudo actualizar la destrucción',
          life: 3000,
        })
      } finally {
        isSaving.value = false
      }
    }

    const requestUpdateDestruction = () => {
      if (!validateForm()) {
        toast.add({
          severity: 'warn',
          summary: 'Revisa los datos',
          detail: 'Completa los campos requeridos antes de procesar las actas.',
          life: 4000,
        })
        return
      }
      reviewVisible.value = true
    }

    onMounted(() => {
      if (props.autoOpen) openDialog()
    })

    return {
      visible,
      isLoading,
      isSaving,
      isPreviewing,
      detailsLoadFailed,
      reviewVisible,
      reviewAmountSummary,
      formatDisplayDate,
      form,
      errors,
      methodsDestructions,
      destructionDetails,
      targetDestructions,
      dialogTitle,
      stateOptions,
      openDialog,
      closeDialog,
      previewDestruction,
      updateDestruction,
      requestUpdateDestruction,
    }
  },
}
</script>

<style scoped>
.dialog-content {
  padding: 1rem 0;
}

.required {
  color: red;
}

.field {
  margin-bottom: 1rem;
}

label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
}
</style>
