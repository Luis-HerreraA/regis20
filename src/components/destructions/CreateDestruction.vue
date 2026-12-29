<template>
  <div>
    <!-- Botón para abrir dialog solo si no hay substances (modo standalone) -->
    <Button
      v-if="!substances || substances.length === 0"
      label="Nueva Destrucción"
      icon="pi pi-plus"
      @click="openDialog"
    />

    <!-- Contenido directo cuando se pasan substances (modo embebido) -->
    <div v-if="substances && substances.length > 0">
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
              v-model="form.methodDestructionId"
              :options="methodsDestructions"
              optionLabel="name"
              optionValue="id"
              placeholder="Seleccione un método"
              :class="{ 'p-invalid': errors.methodDestructionId }"
            />
            <small v-if="errors.methodDestructionId" class="p-error">{{
              errors.methodDestructionId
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

        <!-- Mostrar almacenamientos seleccionados al final -->
        <div class="mt-4">
          <h4 class="mb-2">Almacenamientos Seleccionados</h4>
          <DataTable
            :value="substances"
            class="p-datatable-sm"
            responsiveLayout="scroll"
            :rows="5"
            :paginator="substances.length > 5"
          >
            <Column field="id" header="N° Muestra" :style="{ width: '100px' }" />
            <Column header="N° NUE" :style="{ width: '120px' }">
              <template #body="slotProps">
                {{ slotProps.data.substance?.nue || slotProps.data.substance?.id || '—' }}
              </template>
            </Column>
            <Column header="N° Acta" :style="{ width: '120px' }">
              <template #body="slotProps">
                {{ slotProps.data.substance?.reception?.number || '—' }}
              </template>
            </Column>
            <Column header="Cantidad" :style="{ width: '140px' }">
              <template #body="slotProps">
                {{ formatStorageAmount(slotProps.data) }} {{ getStorageUnitLabel(slotProps.data) }}
              </template>
            </Column>
          </DataTable>

          <div class="mt-3 flex justify-content-end">
            <p class="text-lg font-bold" v-if="!hasMixedUnits">
              Total:
              <span class="text-primary">{{ formattedTotalAmount }} {{ totalUnitLabel }}</span>
            </p>
            <p class="text-sm text-500" v-else>Selección con distintos tipos de medición</p>
          </div>
        </div>
      </div>

      <div class="flex justify-content-end gap-2 mt-3">
        <Button label="Cancelar" icon="pi pi-times" @click="handleCancel" text />
        <Button
          label="Revisar y guardar"
          icon="pi pi-check"
          @click="requestSaveDestruction"
          :disabled="isLoading || isSaving"
        />
      </div>
    </div>

    <!-- Dialog solo para modo standalone -->
    <Dialog
      v-if="!substances || substances.length === 0"
      v-model:visible="visible"
      maximizable
      modal
      :style="{ width: '50rem' }"
      header="Nueva Destrucción"
    >
      <template #header>
        <span class="text-xl font-semibold">Nueva Destrucción</span>
      </template>

      <div
        v-if="isLoading"
        class="flex justify-content-center align-items-center"
        style="height: 250px"
      >
        <ProgressSpinner />
      </div>

      <div v-else class="dialog-content">
        <!-- Mostrar almacenamientos seleccionados si existen -->
        <div v-if="substances && substances.length > 0" class="mb-4">
          <h4 class="mb-2">Almacenamientos Seleccionados</h4>
          <DataTable
            :value="substances"
            class="p-datatable-sm"
            responsiveLayout="scroll"
            :rows="5"
            :paginator="substances.length > 5"
          >
            <Column field="id" header="N° Muestra" :style="{ width: '100px' }" />
            <Column header="N° NUE" :style="{ width: '120px' }">
              <template #body="slotProps">
                {{ slotProps.data.substance?.nue || slotProps.data.substance?.id || '—' }}
              </template>
            </Column>
            <Column header="N° Acta" :style="{ width: '120px' }">
              <template #body="slotProps">
                {{ slotProps.data.substance?.reception?.number || '—' }}
              </template>
            </Column>
            <Column header="Cantidad" :style="{ width: '140px' }">
              <template #body="slotProps">
                {{ formatStorageAmount(slotProps.data) }} {{ getStorageUnitLabel(slotProps.data) }}
              </template>
            </Column>
          </DataTable>

          <div class="mt-3 flex justify-content-end">
            <p class="text-lg font-bold" v-if="!hasMixedUnits">
              Total:
              <span class="text-primary">{{ formattedTotalAmount }} {{ totalUnitLabel }}</span>
            </p>
            <p class="text-sm text-500" v-else>Selección con distintos tipos de medición</p>
          </div>
        </div>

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
              v-model="form.methodDestructionId"
              :options="methodsDestructions"
              optionLabel="name"
              optionValue="id"
              placeholder="Seleccione un método"
              :class="{ 'p-invalid': errors.methodDestructionId }"
            />
            <small v-if="errors.methodDestructionId" class="p-error">{{
              errors.methodDestructionId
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
      </div>

      <template #footer>
        <Button label="Cancelar" icon="pi pi-times" @click="closeDialog" text />
        <Button
          label="Revisar y guardar"
          icon="pi pi-check"
          @click="requestSaveDestruction"
          :disabled="isLoading || isSaving"
        />
      </template>
    </Dialog>

    <Dialog
      v-model:visible="reviewVisible"
      modal
      header="Revisar destrucción"
      :style="{ width: 'min(46rem, 95vw)' }"
      :closable="!isSaving"
      :closeOnEscape="!isSaving"
    >
      <p class="mb-3">
        Confirme los datos antes de crear el acta de destrucción y su resumen.
      </p>
      <div class="grid mb-3">
        <div class="col-12 md:col-6"><strong>N° de acta:</strong> {{ form.act_number }}</div>
        <div class="col-12 md:col-6"><strong>Fecha:</strong> {{ formatDisplayDate(form.date_destruction) }}</div>
        <div class="col-12 md:col-6"><strong>Método:</strong> {{ selectedMethodName }}</div>
        <div class="col-12 md:col-6"><strong>Contramuestras:</strong> {{ substances.length }}</div>
        <div class="col-12"><strong>Cantidad total:</strong> {{ amountSummary }}</div>
      </div>
      <DataTable :value="substances" size="small" scrollable scrollHeight="16rem">
        <Column header="Muestra">
          <template #body="slotProps">{{ slotProps.data.substance?.nsubstance || slotProps.data.id }}</template>
        </Column>
        <Column header="Acta origen">
          <template #body="slotProps">{{ slotProps.data.substance?.reception?.number || '—' }}</template>
        </Column>
        <Column header="Cantidad">
          <template #body="slotProps">
            {{ formatStorageAmount(slotProps.data) }} {{ getStorageUnitLabel(slotProps.data) }}
          </template>
        </Column>
      </DataTable>
      <template #footer>
        <Button label="Volver a editar" text :disabled="isSaving" @click="reviewVisible = false" />
        <Button
          label="Confirmar y guardar"
          icon="pi pi-check"
          :loading="isSaving"
          :disabled="isSaving"
          @click="saveDestruction"
        />
      </template>
    </Dialog>
  </div>
</template>

<script>
import { ref, computed, watch, onMounted } from 'vue'
import { useToast } from 'primevue/usetoast'
import destructionsService from '@/services/destructionsHeaderService.js'
import destructionDetailsService from '@/services/destructionDetailsService.js'
import destructionSummariesService from '@/services/destructionSummariesService.js'
import methodsDestructionsService from '@/services/methodsDestructionsService.js'
import storagesService from '@/services/storagesService.js'
import usersService from '@/services/usersService.js'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import InputText from 'primevue/inputtext'
import InputNumber from 'primevue/inputnumber'
import Calendar from 'primevue/calendar'
import Dropdown from 'primevue/dropdown'
import Textarea from 'primevue/textarea'
import ProgressSpinner from 'primevue/progressspinner'

export default {
  name: 'CreateDestruction',
  components: {
    Button,
    Dialog,
    DataTable,
    Column,
    InputText,
    InputNumber,
    Calendar,
    Dropdown,
    Textarea,
    ProgressSpinner,
  },
  props: {
    substances: {
      type: Array,
      default: () => [],
    },
  },
  emits: ['created', 'close'],

  setup(props, { emit }) {
    const toast = useToast()
    const visible = ref(false)
    const isLoading = ref(false)
    const isSaving = ref(false)
    const reviewVisible = ref(false)
    const methodsDestructions = ref([])

    const stateOptions = ref(['PENDIENTE', 'COMPLETADO', 'CANCELADO', 'BORRADOR'])

    const form = ref({
      act_number: '',
      date_destruction: null,
      observation: '',
      state: 'COMPLETADO',
      methodDestructionId: null,
    })

    const errors = ref({})

    const isUnitMeasurementType = (measurementType) => {
      const normalizedMeasurementType = String(measurementType || '')
        .trim()
        .toLowerCase()

      return (
        normalizedMeasurementType.includes('unidad') ||
        normalizedMeasurementType.includes('paquete')
      )
    }

    const getStorageUnitLabel = (storage) => {
      const measurementType = storage?.measurement_type || storage?.substance?.measurement_type
      return isUnitMeasurementType(measurementType) ? 'und' : 'gr'
    }

    const getStorageAmount = (storage) => {
      if (getStorageUnitLabel(storage) === 'und') {
        return Number(
          storage?.unit_quantity !== undefined && storage?.unit_quantity !== null
            ? storage.unit_quantity
            : storage?.counter_sample_quantity || 0,
        )
      }

      return Number(storage?.counter_sample_quantity || 0)
    }

    const formatStorageAmount = (storage) => {
      const amount = getStorageAmount(storage)
      return getStorageUnitLabel(storage) === 'und' ? String(Math.trunc(amount)) : amount.toFixed(2)
    }

    const hasMixedUnits = computed(() => {
      if (!props.substances || props.substances.length === 0) return false
      const labels = new Set(props.substances.map((storage) => getStorageUnitLabel(storage)))
      return labels.size > 1
    })

    const totalAmount = computed(() => {
      if (!props.substances || props.substances.length === 0) return 0
      return props.substances.reduce((total, storage) => total + getStorageAmount(storage), 0)
    })

    const totalUnitLabel = computed(() => {
      if (!props.substances || props.substances.length === 0 || hasMixedUnits.value) return ''
      return getStorageUnitLabel(props.substances[0])
    })

    const formattedTotalAmount = computed(() => {
      if (totalUnitLabel.value === 'und') return String(Math.trunc(totalAmount.value))
      return totalAmount.value.toFixed(2)
    })

    const amountSummary = computed(() => {
      const totals = props.substances.reduce(
        (result, storage) => {
          const unit = getStorageUnitLabel(storage)
          result[unit] = (result[unit] || 0) + getStorageAmount(storage)
          return result
        },
        {},
      )
      return Object.entries(totals)
        .map(([unit, amount]) => `${unit === 'und' ? Math.trunc(amount) : amount.toFixed(2)} ${unit}`)
        .join(' · ') || '—'
    })

    const selectedMethodName = computed(
      () => methodsDestructions.value.find((method) => String(method.id) === String(form.value.methodDestructionId))?.name || '—',
    )

    const formatDisplayDate = (date) =>
      date instanceof Date && !Number.isNaN(date.getTime())
        ? date.toLocaleDateString('es-CL')
        : '—'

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

    // Cargar métodos automáticamente cuando se pasan substances
    watch(
      () => props.substances,
      async (newVal) => {
        if (newVal && newVal.length > 0) {
          isLoading.value = true
          await loadMethodsDestructions()
          isLoading.value = false
        }
      },
      { immediate: true },
    )

    const openDialog = async () => {
      visible.value = true
      isLoading.value = true
      await loadMethodsDestructions()
      isLoading.value = false
    }

    const closeDialog = () => {
      visible.value = false
      resetForm()
    }

    const handleCancel = () => {
      emit('close')
      resetForm()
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

    const validateForm = () => {
      errors.value = {}

      if (!form.value.act_number) {
        errors.value.act_number = 'El número de acta es requerido'
      }

      if (!form.value.date_destruction) {
        errors.value.date_destruction = 'La fecha de destrucción es requerida'
      }

      if (!form.value.methodDestructionId) {
        errors.value.methodDestructionId = 'Debe seleccionar un método de destrucción'
      }

      // Validar que haya cantidad total calculada
      if (totalAmount.value <= 0) {
        toast.add({
          severity: 'warn',
          summary: 'Atención',
          detail: 'No hay almacenamientos seleccionados o la cantidad total es 0',
          life: 3000,
        })
        return false
      }

      return Object.keys(errors.value).length === 0
    }

    const requestSaveDestruction = () => {
      if (!validateForm()) {
        toast.add({
          severity: 'warn',
          summary: 'Atención',
          detail: 'Por favor complete todos los campos requeridos',
          life: 3000,
        })
        return
      }

      reviewVisible.value = true
    }

    const saveDestruction = async () => {
      if (isSaving.value || !validateForm()) return

      isSaving.value = true
      try {
        const userId = parseInt(localStorage.getItem('user_id')) || 1
        const methodDestruction = methodsDestructions.value.find(
          (method) => String(method.id) === String(form.value.methodDestructionId),
        )
        const { data: user } = await usersService.getById(userId)

        // 1. Crear el destruction_header
        const headerPayload = {
          act_number: form.value.act_number,
          date_destruction: formatDate(form.value.date_destruction),
          observation: form.value.observation || null,
          state: form.value.state,
          weight: totalAmount.value,
          methodDestruction,
          user,
        }

        console.log('📤 Creando destruction header:', headerPayload)
        const { data: createdHeader } = await destructionsService.create(headerPayload)
        console.log('✅ Destruction header creado:', createdHeader)

        // 2. Crear un destruction_detail por cada storage
        let detailErrorCount = 0
        const detailErrorIds = []
        const storageUpdateErrorIds = []
        if (props.substances && props.substances.length > 0) {
          let successCount = 0
          let errorCount = 0

          for (const storage of props.substances) {
            try {
              const normalizedMeasurementType = String(
                storage.measurement_type || storage.substance?.measurement_type || '',
              )
                .trim()
                .toLowerCase()
              const usesUnits =
                normalizedMeasurementType.includes('unidad') ||
                normalizedMeasurementType.includes('paquete')
              const detailAmount = getStorageAmount(storage)

              const detailPayload = {
                state: 'COMPLETADO',
                weight: detailAmount,
                measurement_type:
                  storage.measurement_type || storage.substance?.measurement_type || null,
                unit_quantity: usesUnits ? detailAmount : null,
                destructionHeader: createdHeader,
                substance: storage.substance,
                storage: storage,
              }

              console.log('📤 Creando destruction detail:', detailPayload)
              await destructionDetailsService.create(detailPayload)

              // Actualizar el estado del storage a "Enviado a destrucción"
              try {
                const storageUpdatePayload = {
                  id: storage.id,
                  substance: storage.substance,
                  storageLocation: storage.storageLocation,
                  counter_sample_quantity: detailAmount,
                  measurement_type:
                    storage.measurement_type || storage.substance?.measurement_type || null,
                  unit_quantity:
                    storage.unit_quantity !== undefined && storage.unit_quantity !== null
                      ? storage.unit_quantity
                      : usesUnits
                        ? Number(storage.counter_sample_quantity || 0)
                        : null,
                  description: storage.description,
                  state: 'Enviado a destrucción',
                  created_at: storage.created_at,
                }

                console.log('📤 Actualizando storage:', storageUpdatePayload)
                await storagesService.update(storage.id, storageUpdatePayload)
              } catch (updateError) {
                storageUpdateErrorIds.push(storage.id)
                console.warn(
                  '⚠️ No se pudo actualizar estado del storage:',
                  storage.id,
                  updateError,
                )
              }

              successCount++
            } catch (detailError) {
              console.error('❌ Error creando detail para storage:', storage.id, detailError)
              errorCount++
              detailErrorIds.push(storage.substance?.nsubstance || storage.id)
            }
          }

          console.log(`✅ Details creados: ${successCount} exitosos, ${errorCount} con error`)
          detailErrorCount = errorCount

        }

        let summaryCreated = false
        let summaryCreationFailed = false
        if (props.substances && props.substances.length > 0 && detailErrorCount === 0) {
          try {
            await destructionSummariesService.create({
              actNumber: form.value.act_number,
              dateDestruction: formatDateIso(form.value.date_destruction),
              observation: form.value.observation || null,
              methodDestructionId: Number(form.value.methodDestructionId),
              destructionHeaderIds: [createdHeader.id],
            })
            summaryCreated = true
          } catch (summaryError) {
            summaryCreationFailed = true
            console.error('Error registrando el acta resumen de contramuestras:', summaryError)
          }
        }

        emit('created', createdHeader)
        reviewVisible.value = false
        toast.add({
          severity: summaryCreationFailed || detailErrorCount > 0 || storageUpdateErrorIds.length > 0 ? 'warn' : 'success',
          summary: detailErrorCount > 0
            ? 'Destrucción creada parcialmente; resumen no registrado'
            : summaryCreationFailed
              ? 'Destrucción creada; resumen no registrado'
              : 'Éxito',
          detail: detailErrorCount > 0
            ? `La destrucción se creó, pero ${detailErrorCount} detalle(s) fallaron y no se creó el acta resumen.`
            : summaryCreationFailed
              ? 'La destrucción y sus detalles se guardaron, pero no se pudo registrar el acta resumen.'
              : summaryCreated
                ? 'Destrucción y acta resumen creadas correctamente'
                : 'Destrucción creada correctamente',
          life: detailErrorCount > 0 || summaryCreationFailed ? 6000 : 3000,
        })
        if (storageUpdateErrorIds.length > 0) {
          toast.add({
            severity: 'warn',
            summary: 'Estados de almacenamiento pendientes',
            detail: `No se actualizaron los almacenamientos: ${storageUpdateErrorIds.join(', ')}. Consulte esos registros antes de repetir la operación.`,
            life: 8000,
          })
        }
        if (detailErrorIds.length > 0) {
          toast.add({
            severity: 'error',
            summary: 'Contramuestras no procesadas',
            detail: detailErrorIds.join(', '),
            life: 8000,
          })
        }
        if (props.substances && props.substances.length > 0) {
          emit('close')
        } else {
          closeDialog()
        }
      } catch (error) {
        console.error('❌ Error creando destrucción:', error)
        toast.add({
          severity: 'error',
          summary: 'Error',
          detail: error.response?.data?.message || 'No se pudo crear la destrucción',
          life: 3000,
        })
      } finally {
        isSaving.value = false
      }
    }

    const resetForm = () => {
      form.value = {
        act_number: '',
        date_destruction: null,
        observation: '',
        state: 'BORRADOR',
        methodDestructionId: null,
      }
      errors.value = {}
    }

    return {
      visible,
      isLoading,
      isSaving,
      form,
      errors,
      methodsDestructions,
      stateOptions,
      hasMixedUnits,
      totalUnitLabel,
      formattedTotalAmount,
      amountSummary,
      selectedMethodName,
      formatDisplayDate,
      getStorageUnitLabel,
      formatStorageAmount,
      openDialog,
      closeDialog,
      handleCancel,
      saveDestruction,
      requestSaveDestruction,
      reviewVisible,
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
