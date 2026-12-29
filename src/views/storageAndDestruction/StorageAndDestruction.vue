<template>
  <PlantillaContenido>
    <template #contenido>
      <div class="storage-destruction-container">
        <div class="page-content">
          <h1>Contramuestra y Destrucción</h1>

          <TabView>
            <!-- Pestaña de Contramuestra -->
            <TabPanel header="Contramuestra" leftIcon="pi pi-warehouse">
              <div class="contramuestra-container">
                <p class="text-500 mt-0 mb-3">
                  Revise y seleccione contramuestras disponibles. Antes de guardar verá el acta, las cantidades y los registros incluidos.
                </p>
                <div class="flex justify-content-between align-items-center mb-4">
                  <Button
                    v-if="selectedStorages.length > 0"
                    :label="`Revisar selección (${selectedStorages.length})`"
                    icon="pi pi-trash"
                    @click="openDestructionDialog"
                    severity="warning"
                  />
                </div>
                <Card>
                  <template #content>
                    <div class="table-container">
                      <DataTable
                        v-model:selection="selectedStorages"
                        :value="storages"
                        v-model:filters="storageFilters"
                        :globalFilterFields="['id', 'substance.nsubstance', 'substance.nue', 'substance.reception.number', 'state']"
                        paginator
                        size="large"
                        :rows="10"
                        :rowsPerPageOptions="[5, 10, 20, 50]"
                        scrollable
                        scrollHeight="400px"
                        class="p-datatable-striped p-datatable-gridlines storages-table"
                        dataKey="id"
                      >
                        <template #header>
                          <IconField iconPosition="left" class="w-full md:w-20rem">
                            <InputIcon><i class="pi pi-search" /></InputIcon>
                            <InputText v-model="storageFilters.global.value" placeholder="Buscar muestra, NUE o acta..." class="w-full" />
                          </IconField>
                        </template>
                                                                        <Column headerStyle="width: 3rem">
                          <template #body="slotProps">
                            <Checkbox
                              v-model="selectedStorages"
                              :value="slotProps.data"
                              :disabled="slotProps.data.state === 'Enviado a destrucci\u00f3n'"
                              v-tooltip.top="slotProps.data.state === 'Enviado a destrucci\u00f3n' ? 'Esta contramuestra ya fue enviada a destrucción' : 'Seleccionar contramuestra para destrucción'"
                            />
                          </template>
                        </Column>
                        <Column field="id" header="N° de Muestra">
                          <template #body="slotProps">
                            {{ slotProps.data.substance?.nsubstance || '—' }}
                          </template>
                        </Column>
                        <Column header="N° NUE">
                          <template #body="slotProps">
                            {{
                              slotProps.data.substance?.nue || slotProps.data.substance?.id || '—'
                            }}
                          </template>
                        </Column>
                        <Column header="N° de Acta">
                          <template #body="slotProps">
                            {{ slotProps.data.substance?.reception?.number || '—' }}
                          </template>
                        </Column>
                        <Column header="Cantidad">
                          <template #body="slotProps">
                            {{ formatStorageAmount(slotProps.data) }}
                            {{ getStorageUnitLabel(slotProps.data) }}
                          </template>
                        </Column>
                        <Column header="Estado">
                          <template #body="slotProps">
                            {{ slotProps.data.state || 'Vigente' }}
                          </template>
                        </Column>
                        <Column header="Fecha">
                          <template #body="slotProps">
                            {{ formatDate(slotProps.data.createdAt) }}
                          </template>
                        </Column>
                      </DataTable>
                    </div>
                  </template>
                </Card>
              </div>
            </TabPanel>

            <!-- Pestaña de Destrucción -->
            <TabPanel header="Destrucción" leftIcon="pi pi-ban">
              <div class="destructions-container">
                <p class="text-500 mt-0 mb-3">
                  Revise las actas individuales. Seleccione actas pendientes para procesarlas juntas y crear un acta resumen.
                </p>
                <div class="flex justify-content-end mb-3">
                  <Button
                    :label="`Enviar seleccionadas a destrucción (${selectedDestructionIds.length})`"
                    icon="pi pi-trash"
                    severity="warning"
                    :disabled="selectedDestructionIds.length === 0"
                    @click="confirmBulkDestruction"
                  />
                </div>
                <Card>
                  <template #content>
                    <div class="table-container">
                      <DataTable
                        v-model:filters="filters"
                        v-model:expandedRows="expandedRows"
                        :value="destructions"
                        paginator
                        size="small"
                        :rows="10"
                        :rowsPerPageOptions="[5, 10, 20, 50]"
                        scrollable
                        class="p-datatable-striped p-datatable-gridlines"
                        :loading="loadingDestructions"
                        dataKey="id"
                        @row-expand="onRowExpand"
                        :globalFilterFields="[
                          'id',
                          'act_number',
                          'date_destruction',
                          'observation',
                          'state',
                          'weight',
                          'methodDestruction.name',
                          'user.username',
                        ]"
                      >
                        <template #header>
                          <div class="flex justify-content-end">
                            <IconField iconPosition="left">
                              <InputIcon>
                                <i class="pi pi-search" />
                              </InputIcon>
                              <InputText
                                v-model="filters['global'].value"
                                placeholder="Buscar en todos los campos..."
                              />
                            </IconField>
                          </div>
                        </template>

                        <template #empty> No se encontraron destrucciones. </template>
                        <template #loading> Cargando destrucciones. Por favor espere. </template>

                        <Column headerStyle="width: 3rem">
                          <template #header>
                            <Checkbox
                              :modelValue="allSelectableDestructionsSelected"
                              :indeterminate="someSelectableDestructionsSelected"
                              :binary="true"
                              :disabled="selectableDestructions.length === 0"
                              @update:modelValue="toggleAllDestructions"
                            />
                          </template>
                          <template #body="slotProps">
                            <Checkbox
                              :modelValue="isDestructionSelected(slotProps.data.id)"
                              :binary="true"
                              :disabled="!isDestructionSelectable(slotProps.data)"
                              @update:modelValue="(checked) => toggleDestruction(slotProps.data.id, checked)"
                            />
                          </template>
                        </Column>
                        <Column :expander="true" headerStyle="width: 3rem" />
                        <Column field="id" header="ID" />
                        <Column field="act_number" header="N° Acta" />
                        <Column field="date_destruction" header="Fecha Destrucción">
                          <template #body="slotProps">
                            {{ formatDate(slotProps.data.date_destruction) }}
                          </template>
                        </Column>
                        <Column field="weight" header="Cantidad total" />
                        <Column header="Método">
                          <template #body="slotProps">
                            {{ slotProps.data.methodDestruction?.name || '—' }}
                          </template>
                        </Column>
                        <Column field="state" header="Estado">
                          <template #body="slotProps">
                            <Tag
                              :value="slotProps.data.state"
                              :severity="getDestructionSeverity(slotProps.data.state)"
                            />
                          </template>
                        </Column>
                        <Column field="observation" header="Observación" />
                        <Column header="Acciones" bodyStyle="text-align:center">
                          <template #body="slotProps">
                            <div class="flex gap-2 justify-content-center">
                              <Button
                                v-if="slotProps.data.state === 'DESTRUCCION_MASIVA'"
                                label="Descargar acta"
                                icon="pi pi-file-pdf"
                                severity="success"
                                text
                                rounded
                                @click="downloadDestructionReport(slotProps.data)"
                                v-tooltip.top="'Descargar Acta de Destrucción'"
                              />
                              <Button
                                v-if="slotProps.data.state === 'COMPLETADO'"
                                label="Descargar acta"
                                icon="pi pi-file-pdf"
                                severity="warning"
                                text
                                rounded
                                @click="downloadDestructionReportCompletado(slotProps.data)"
                                v-tooltip.top="'Descargar Acta de Destrucción'"
                              />
                            </div>
                          </template>
                        </Column>

                        <template #expansion="slotProps">
                          <div class="p-3">
                            <h5 class="mb-3">Detalles de Destrucción</h5>
                            <DataTable
                              :value="destructionDetails[slotProps.data.id] || []"
                              :loading="loadingDetails[slotProps.data.id]"
                              size="small"
                              class="p-datatable-sm"
                            >
                              <template #empty>
                                <div class="text-center text-500">No hay detalles disponibles</div>
                              </template>
                              <template #loading>
                                <div class="text-center text-500">Cargando detalles...</div>
                              </template>
                              <Column field="id" header="ID" />
                              <Column header="Sustancia">
                                <template #body="detailSlot">
                                  {{ detailSlot.data.substance?.substanceType?.name || '—' }}
                                </template>
                              </Column>
                              <Column header="Nº NUE">
                                <template #body="detailSlot">
                                  {{ detailSlot.data.substance?.nue || '—' }}
                                </template>
                              </Column>
                              <Column header="Nº Acta">
                                <template #body="detailSlot">
                                  {{ detailSlot.data.substance?.reception?.number || '—' }}
                                </template>
                              </Column>
                              <Column header="Cantidad">
                                <template #body="detailSlot">
                                  {{ formatDestructionDetailAmount(detailSlot.data) }}
                                  {{ getDestructionDetailUnitLabel(detailSlot.data) }}
                                </template>
                              </Column>
                              <Column field="state" header="Estado">
                                <template #body="detailSlot">
                                  <Tag
                                    :value="detailSlot.data.state"
                                    :severity="getDestructionSeverity(detailSlot.data.state)"
                                  />
                                </template>
                              </Column>
                            </DataTable>
                          </div>
                        </template>
                      </DataTable>
                    </div>
                  </template>
                </Card>
              </div>
            </TabPanel>
            <TabPanel header="Actas de destrucción" leftIcon="pi pi-file-pdf">
              <p class="text-500 mt-0 mb-3">
                Actas individuales que ya fueron completadas. Cada PDF contiene el detalle de esa destrucción.
              </p>
              <Card>
                <template #content>
                  <DataTable
                    :value="completedDestructions"
                    paginator
                    :rows="10"
                    :rowsPerPageOptions="[5, 10, 20, 50]"
                    :loading="loadingDestructions"
                    dataKey="id"
                    class="p-datatable-striped p-datatable-gridlines"
                  >
                    <template #empty>No hay actas de destrucción completadas.</template>
                    <template #loading>Cargando actas de destrucción. Por favor espere.</template>

                    <Column field="act_number" header="N° Acta de Destrucción" />
                    <Column header="Fecha de Destrucción">
                      <template #body="slotProps">{{ formatDate(slotProps.data.date_destruction) }}</template>
                    </Column>
                    <Column header="Método">
                      <template #body="slotProps">
                        {{ slotProps.data.methodDestruction?.name || '—' }}
                      </template>
                    </Column>
                    <Column field="weight" header="Cantidad total" />
                    <Column header="Acciones" bodyStyle="text-align:center">
                      <template #body="slotProps">
                        <Button
                          label="Descargar acta"
                          icon="pi pi-file-pdf"
                          severity="success"
                          outlined
                          :loading="loadingDetails[slotProps.data.id]"
                          @click="downloadDestructionReportCompletado(slotProps.data)"
                        />
                      </template>
                    </Column>
                  </DataTable>
                </template>
              </Card>
            </TabPanel>
            <TabPanel header="Actas resumen" leftIcon="pi pi-copy">
              <p class="text-500 mt-0 mb-3">
                Cada resumen consolida una o varias actas de destrucción. Expanda una fila para revisar las actas origen antes de descargar.
              </p>
              <Card>
                <template #content>
                  <DataTable
                    :value="destructionSummaries"
                    v-model:filters="summaryFilters"
                    v-model:expandedRows="expandedSummaryRows"
                    :globalFilterFields="['actNumber', 'act_number', 'dateDestruction', 'date_destruction', 'methodDestruction.name', 'method_destruction.name']"
                    paginator
                    :rows="10"
                    :rowsPerPageOptions="[5, 10, 20, 50]"
                    :loading="loadingSummaries"
                    dataKey="id"
                    class="p-datatable-striped p-datatable-gridlines"
                  >
                    <template #header>
                      <IconField iconPosition="left" class="w-full md:w-20rem">
                        <InputIcon><i class="pi pi-search" /></InputIcon>
                        <InputText v-model="summaryFilters.global.value" placeholder="Buscar acta resumen..." class="w-full" />
                      </IconField>
                    </template>
                    <template #empty>No hay actas resumen registradas.</template>
                    <template #loading>Cargando actas resumen. Por favor espere.</template>

                    <Column header="N° Acta resumen">
                      <template #body="slotProps">
                        {{ slotProps.data.actNumber || slotProps.data.act_number || '—' }}
                      </template>
                    </Column>
                    <Column header="Fecha de destrucción">
                      <template #body="slotProps">
                        {{ formatDate(slotProps.data.dateDestruction || slotProps.data.date_destruction) }}
                      </template>
                    </Column>
                    <Column header="Actas individuales">
                      <template #body="slotProps">
                        {{ getSummaryItems(slotProps.data).length }}
                      </template>
                    </Column>
                    <Column header="Método">
                      <template #body="slotProps">
                        {{ slotProps.data.methodDestruction?.name || slotProps.data.method_destruction?.name || '—' }}
                      </template>
                    </Column>
                    <Column :expander="true" headerStyle="width: 3rem" />
                    <Column header="Acciones" bodyStyle="text-align:center">
                      <template #body="slotProps">
                        <Button
                          label="Descargar acta resumen"
                          icon="pi pi-file-pdf"
                          severity="success"
                          outlined
                          :loading="loadingSummaryPdf[slotProps.data.id]"
                          @click="downloadSummaryReport(slotProps.data)"
                        />
                      </template>
                    </Column>
                    <template #expansion="slotProps">
                      <div class="p-3">
                        <h4 class="mt-0 mb-2">Actas de destrucción asociadas</h4>
                        <DataTable :value="getSummaryItems(slotProps.data)" size="small">
                          <Column header="N° acta origen">
                            <template #body="itemSlot">
                              {{ getSummarySourceActNumber(itemSlot.data) || 'Sin número registrado' }}
                            </template>
                          </Column>
                          <Column header="ID de cabecera">
                            <template #body="itemSlot">
                              {{ getSummaryHeaderId(itemSlot.data) || '—' }}
                            </template>
                          </Column>
                        </DataTable>
                      </div>
                    </template>
                  </DataTable>
                </template>
              </Card>
            </TabPanel>
          </TabView>
        </div>
      </div>

      <!-- Diálogo de Destrucción -->
      <Dialog
        v-model:visible="destructionDialogVisible"
        modal
        header="Crear Destrucción desde Almacenamiento"
        :style="{ width: '60rem' }"
        @update:visible="closeDestructionDialog"
      >
        <CreateDestruction
          :substances="selectedStorages"
          @close="closeDestructionDialog"
          @created="onDestructionCreated"
        />
      </Dialog>

      <EditDestruction
        v-if="bulkDestructionDialogOpen"
        :destructions="selectedDestructionsForProcessing"
        :auto-open="true"
        @close="closeBulkDestructionDialog"
        @updated="onBulkDestructionUpdated"
      />

      <!-- Confirmación de Eliminación -->
      <ConfirmDialog />
    </template>
  </PlantillaContenido>
</template>

<script>
import { ref, reactive, computed, onMounted } from 'vue'
import { useConfirm } from 'primevue/useconfirm'
import { useToast } from 'primevue/usetoast'
import PlantillaContenido from '@/views/template/PlantillaContenido.vue'
import CreateDestruction from '@/components/destructions/CreateDestruction.vue'
import EditDestruction from '@/components/destructions/EditDestruction.vue'
import storagesService from '@/services/storagesService'
import destructionsService from '@/services/destructionsHeaderService'
import destructionSummariesService from '@/services/destructionSummariesService'
import destructionDetailsService from '@/services/destructionDetailsService'
import { generarActaDestruccionPDF } from '@/others/generarActaDestruccion.js'
import { generarActaDestruccionCompletadoPDF } from '@/others/generarActaDestruccionCompletado.js'
import { generarActaDestruccionMetodo1PDF } from '@/others/generarActaDestruccionMetodo1.js'
import TabView from 'primevue/tabview'
import TabPanel from 'primevue/tabpanel'
import Card from 'primevue/card'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'
import Tag from 'primevue/tag'
import Checkbox from 'primevue/checkbox'
import InputText from 'primevue/inputtext'
import IconField from 'primevue/iconfield'
import InputIcon from 'primevue/inputicon'
import ConfirmDialog from 'primevue/confirmdialog'

export default {
  name: 'StorageAndDestruction',
  components: {
    PlantillaContenido,
    CreateDestruction,
    EditDestruction,
    TabView,
    TabPanel,
    Card,
    DataTable,
    Column,
    Dialog,
    Button,
    Tag,
    Checkbox,
    InputText,
    IconField,
    InputIcon,
    ConfirmDialog,
  },
  setup() {
    const confirm = useConfirm()
    const toast = useToast()

    // Estado de Almacenamiento
    const storages = ref([])
    const selectedStorages = ref([])

    // Estado de Destrucción
    const destructions = ref([])
    const destructionSummaries = ref([])
    const loadingSummaries = ref(false)
    const loadingSummaryPdf = ref({})
    const selectedDestructionIds = ref([])
    const selectedDestructionsForProcessing = computed(() =>
      selectedDestructionIds.value
        .map((id) =>
          destructions.value.find((destruction) => String(destruction.id) === String(id)),
        )
        .filter(Boolean),
    )
    const bulkDestructionDialogOpen = ref(false)
    const completedDestructions = computed(() =>
      destructions.value.filter((destruction) => destruction.state === 'COMPLETADO'),
    )
    const selectableDestructions = computed(() => destructions.value.filter(isDestructionSelectable))
    const allSelectableDestructionsSelected = computed(
      () =>
        selectableDestructions.value.length > 0 &&
        selectableDestructions.value.every((destruction) =>
          selectedDestructionIds.value.includes(String(destruction.id)),
        ),
    )
    const someSelectableDestructionsSelected = computed(
      () =>
        !allSelectableDestructionsSelected.value &&
        selectableDestructions.value.some((destruction) =>
          selectedDestructionIds.value.includes(String(destruction.id)),
        ),
    )
    const loadingDestructions = ref(false)
    const expandedRows = ref({})
    const expandedSummaryRows = ref({})
    const destructionDetails = ref({})
    const loadingDetails = ref({})

    // Diálogos
    const destructionDialogVisible = ref(false)

    // Filtros
    const filters = reactive({
      global: { value: null, matchMode: 'contains' },
    })
    const storageFilters = reactive({ global: { value: null, matchMode: 'contains' } })
    const summaryFilters = reactive({ global: { value: null, matchMode: 'contains' } })

    const isDestructionSelectable = (destruction) =>
      destruction?.state !== 'DESTRUCCION_MASIVA' && destruction?.state !== 'COMPLETADO'

    const isDestructionSelected = (id) => selectedDestructionIds.value.includes(String(id))

    const toggleDestruction = (id, checked) => {
      const normalizedId = String(id)
      if (checked) {
        if (!selectedDestructionIds.value.includes(normalizedId)) {
          selectedDestructionIds.value = [...selectedDestructionIds.value, normalizedId]
        }
        return
      }
      selectedDestructionIds.value = selectedDestructionIds.value.filter(
        (selectedId) => selectedId !== normalizedId,
      )
    }

    const toggleAllDestructions = (checked) => {
      const availableIds = selectableDestructions.value.map((destruction) => String(destruction.id))
      if (checked) {
        selectedDestructionIds.value = [
          ...new Set([...selectedDestructionIds.value, ...availableIds]),
        ]
        return
      }
      selectedDestructionIds.value = selectedDestructionIds.value.filter(
        (selectedId) => !availableIds.includes(selectedId),
      )
    }

    const confirmBulkDestruction = () => {
      const selectedIds = selectedDestructionIds.value.filter((id) =>
        selectableDestructions.value.some((destruction) => String(destruction.id) === id),
      )
      if (selectedIds.length === 0) return

      const selectedActNumbers = selectedIds
        .map((id) => destructions.value.find((destruction) => String(destruction.id) === id)?.act_number)
        .filter(Boolean)
        .join(', ')

      confirm.require({
        message: `Se procesarán ${selectedIds.length} acta(s): ${selectedActNumbers || selectedIds.join(', ')}. Después revisará los datos del resumen antes de guardar.`,
        header: 'Confirmar destrucción múltiple',
        icon: 'pi pi-exclamation-triangle',
        acceptLabel: 'Confirmar',
        rejectLabel: 'Cancelar',
        accept: () => processSelectedDestructions(selectedIds),
      })
    }

    const processSelectedDestructions = (selectedIds) => {
      const validIds = selectedIds.filter((id) =>
        selectableDestructions.value.some((destruction) => String(destruction.id) === id),
      )
      if (validIds.length === 0) return
      selectedDestructionIds.value = [...validIds]
      bulkDestructionDialogOpen.value = true
    }

    const closeBulkDestructionDialog = () => {
      bulkDestructionDialogOpen.value = false
    }

    const onBulkDestructionUpdated = (result) => {
      bulkDestructionDialogOpen.value = false
      if (!result?.partial) selectedDestructionIds.value = []
      loadDestructions()
      loadDestructionSummaries()
    }

    // Cargar almacenamientos
    const loadStorages = async () => {
      try {
        const { data } = await storagesService.getAll()
        storages.value = data.content || data || []
      } catch (error) {
        console.error('Error cargando almacenamientos:', error)
        toast.add({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudieron cargar los almacenamientos',
          life: 3000,
        })
      }
    }

    // Cargar destrucciones
    const loadDestructions = async () => {
      try {
        loadingDestructions.value = true
        const { data } = await destructionsService.getAll()
        destructions.value = data.content || data || []
        const availableIds = new Set(
          destructions.value
            .filter(isDestructionSelectable)
            .map((destruction) => String(destruction.id)),
        )
        selectedDestructionIds.value = selectedDestructionIds.value.filter((id) =>
          availableIds.has(id),
        )
      } catch (error) {
        console.error('Error cargando destrucciones:', error)
        toast.add({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudieron cargar las destrucciones',
          life: 3000,
        })
      } finally {
        loadingDestructions.value = false
      }
    }

    const loadDestructionSummaries = async () => {
      try {
        loadingSummaries.value = true
        const { data } = await destructionSummariesService.getAll()
        destructionSummaries.value = data.content || data || []
      } catch (error) {
        console.error('Error cargando actas resumen:', error)
        toast.add({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudieron cargar las actas resumen',
          life: 3000,
        })
      } finally {
        loadingSummaries.value = false
      }
    }

    const getSummaryItems = (summary) => {
      const items =
        summary?.items ||
        summary?.destructionSummaryItems ||
        summary?.destruction_summary_items
      if (items) return items
      return (summary?.destructionActs || []).map((header) => ({
        destructionHeader: header,
        sourceActNumber: header.actNumber || header.act_number,
      }))
    }

    const getSummarySourceActNumber = (item) =>
      item?.sourceActNumber ||
      item?.source_act_number ||
      item?.destructionHeader?.act_number ||
      item?.destruction_header?.act_number ||
      ''

    const getSummaryHeaderId = (item) =>
      item?.destructionHeader?.id ||
      item?.destruction_header?.id ||
      item?.destruction_header_id ||
      item?.destructionHeaderId ||
      item?.headerId ||
      ''

    const downloadSummaryReport = async (summaryRow) => {
      const summaryKey = String(summaryRow.id)
      try {
        loadingSummaryPdf.value[summaryKey] = true
        const { data: summary } = await destructionSummariesService.getById(summaryRow.id)
        const items = getSummaryItems(summary)
        if (items.length === 0) {
          throw new Error('El resumen no contiene actas individuales asociadas')
        }

        const detailGroups = await Promise.all(
          items.map(async (item) => {
            const header =
              item.destructionHeader ||
              item.destruction_header ||
              destructions.value.find(
                (candidate) =>
                  String(candidate.id) ===
                  String(item.destruction_header_id ?? item.destructionHeaderId ?? item.headerId),
              )
            const headerId =
              item.destruction_header_id ??
              item.destructionHeaderId ??
              item.destructionHeader?.id ??
              item.destruction_header?.id ??
              (item.destructionHeader || item.destruction_header ? null : item.id) ??
              header?.id
            if (headerId == null) return []

            const { data } = await destructionDetailsService.getByHeaderId(headerId)
            const details = data.content || data || []
            const sourceHeader = {
              ...(header || {}),
              id: headerId,
              act_number:
                item.sourceActNumber ||
                item.source_act_number ||
                header?.actNumber ||
                header?.act_number ||
                '',
            }
            return details.map((detail) => ({ ...detail, destructionHeader: sourceHeader }))
          }),
        )

        const summaryHeader = {
          ...summary,
          act_number: summary.actNumber || summary.act_number,
          date_destruction: summary.dateDestruction || summary.date_destruction,
          methodDestruction:
            summary.methodDestruction ||
            summary.method_destruction ||
            (summary.methodDestructionId || summary.method_destruction_id
              ? { id: summary.methodDestructionId || summary.method_destruction_id }
              : null),
        }
        const details = detailGroups.flat()
        await generarActaDestruccionMetodo1PDF(summaryHeader, {}, details)
        toast.add({
          severity: 'success',
          summary: 'Acta resumen descargada',
          detail: `${items.length} acta(s) de destrucción asociada(s).`,
          life: 3500,
        })
      } catch (error) {
        console.error('Error generando el PDF del acta resumen:', error)
        toast.add({
          severity: 'error',
          summary: 'Error',
          detail: error.response?.data?.message || error.message || 'No se pudo generar el resumen',
          life: 4000,
        })
      } finally {
        loadingSummaryPdf.value[summaryKey] = false
      }
    }

    // Cargar detalles de destrucción cuando se expande una fila
    const onRowExpand = async (event) => {
      const headerId = event.data.id

      // Si ya tenemos los detalles cargados, no los volvemos a cargar
      if (destructionDetails.value[headerId]) {
        return
      }

      try {
        loadingDetails.value[headerId] = true
        const { data } = await destructionDetailsService.getByHeaderId(headerId)
        destructionDetails.value[headerId] = data.content || data || []
      } catch (error) {
        console.error('Error cargando detalles de destrucción:', error)
        toast.add({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudieron cargar los detalles de la destrucción',
          life: 3000,
        })
        destructionDetails.value[headerId] = []
      } finally {
        loadingDetails.value[headerId] = false
      }
    }

    // Abrir diálogo de destrucción
    const openDestructionDialog = () => {
      destructionDialogVisible.value = true
    }

    // Cerrar diálogo de destrucción
    const closeDestructionDialog = () => {
      destructionDialogVisible.value = false
      selectedStorages.value = []
      loadStorages()
    }

    // Al crear destrucción
    const onDestructionCreated = () => {
      loadDestructions()
      loadDestructionSummaries()
      closeDestructionDialog()
    }

    // Confirmar eliminación
    const confirmDelete = (id) => {
      confirm.require({
        message: '¿Estás seguro de que deseas eliminar esta destrucción?',
        header: 'Confirmar Eliminación',
        icon: 'pi pi-exclamation-triangle',
        accept: async () => {
          try {
            await destructionsService.delete(id)
            toast.add({
              severity: 'success',
              summary: 'Éxito',
              detail: 'Destrucción eliminada correctamente',
              life: 3000,
            })
            loadDestructions()
          } catch (error) {
            console.error('Error eliminando destrucción:', error)
            toast.add({
              severity: 'error',
              summary: 'Error',
              detail: 'No se pudo eliminar la destrucción',
              life: 3000,
            })
          }
        },
      })
    }

    // Formatear fecha
    const formatDate = (date) => {
      if (!date) return '—'
      const dateOnly = typeof date === 'string' ? date.match(/^(\d{4})-(\d{2})-(\d{2})/) : null
      const parsedDate = dateOnly
        ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
        : new Date(date)
      return Number.isNaN(parsedDate.getTime()) ? '—' : parsedDate.toLocaleDateString('es-CL')
    }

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

    const formatStorageAmount = (storage) => {
      const isUnit = getStorageUnitLabel(storage) === 'und'
      const amount = Number(
        isUnit
          ? storage?.unit_quantity !== undefined && storage?.unit_quantity !== null
            ? storage.unit_quantity
            : storage?.counter_sample_quantity || 0
          : storage?.counter_sample_quantity || 0,
      )

      return isUnit ? String(Math.trunc(amount)) : amount.toFixed(2)
    }

    const getDestructionDetailUnitLabel = (detail) => {
      const measurementType = detail?.measurement_type || detail?.substance?.measurement_type
      return isUnitMeasurementType(measurementType) ? 'und' : 'gr'
    }

    const formatDestructionDetailAmount = (detail) => {
      const isUnit = getDestructionDetailUnitLabel(detail) === 'und'
      const amount = Number(
        isUnit
          ? detail?.unit_quantity !== undefined && detail?.unit_quantity !== null
            ? detail.unit_quantity
            : detail?.weight || 0
          : detail?.weight || 0,
      )

      return isUnit ? String(Math.trunc(amount)) : amount.toFixed(2)
    }

    // Severidad del tag de estado
    const getDestructionSeverity = (state) => {
      switch (state) {
        case 'COMPLETADO':
        case 'DESTRUCCION_MASIVA':
          return 'success'
        case 'PENDIENTE':
          return 'warning'
        case 'CANCELADO':
          return 'danger'
        default:
          return 'info'
      }
    }

    // Descargar reporte de destrucción
    const downloadDestructionReport = async (destruction) => {
      try {
        loadingDetails.value[destruction.id] = true
        // Si no tenemos los detalles cargados, cargarlos primero
        if (!destructionDetails.value[destruction.id]) {
          const { data } = await destructionDetailsService.getByHeaderId(destruction.id)
          destructionDetails.value[destruction.id] = data.content || data || []
        }

        // Generar el PDF
        generarActaDestruccionPDF(destruction, destructionDetails.value[destruction.id])

        toast.add({
          severity: 'success',
          summary: 'PDF Generado',
          detail: 'Acta de destrucción descargada correctamente',
          life: 3000,
        })
      } catch (error) {
        console.error('Error generando acta de destrucción:', error)
        toast.add({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudo generar el acta de destrucción',
          life: 3000,
        })
      } finally {
        loadingDetails.value[destruction.id] = false
      }
    }

    const downloadDestructionReportCompletado = async (destruction) => {
      try {
        loadingDetails.value[destruction.id] = true
        if (!destructionDetails.value[destruction.id]) {
          const { data } = await destructionDetailsService.getByHeaderId(destruction.id)
          destructionDetails.value[destruction.id] = data.content || data || []
        }

        // Generar el PDF con el formato para COMPLETADO
        await generarActaDestruccionCompletadoPDF(
          destruction,
          destructionDetails.value[destruction.id],
        )

        toast.add({
          severity: 'success',
          summary: 'PDF Generado',
          detail: 'Acta de destrucción descargada correctamente',
          life: 3000,
        })
      } catch (error) {
        console.error('Error generando acta de destrucción:', error)
        toast.add({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudo generar el acta de destrucción',
          life: 3000,
        })
      } finally {
        loadingDetails.value[destruction.id] = false
      }
    }

    onMounted(() => {
      loadStorages()
      loadDestructions()
      loadDestructionSummaries()
    })

    return {
      storages,
      selectedStorages,
      destructions,
      destructionSummaries,
      loadingSummaries,
      loadingSummaryPdf,
      selectedDestructionIds,
      selectedDestructionsForProcessing,
      bulkDestructionDialogOpen,
      selectableDestructions,
      allSelectableDestructionsSelected,
      someSelectableDestructionsSelected,
      loadingDestructions,
      expandedRows,
      destructionDetails,
      loadingDetails,
      destructionDialogVisible,
      filters,
      storageFilters,
      summaryFilters,
      expandedSummaryRows,
      isDestructionSelectable,
      isDestructionSelected,
      toggleDestruction,
      toggleAllDestructions,
      confirmBulkDestruction,
      closeBulkDestructionDialog,
      onBulkDestructionUpdated,
      openDestructionDialog,
      closeDestructionDialog,
      onDestructionCreated,
      onRowExpand,
      confirmDelete,
      formatDate,
      formatStorageAmount,
      getStorageUnitLabel,
      formatDestructionDetailAmount,
      getDestructionDetailUnitLabel,
      getDestructionSeverity,
      downloadDestructionReport,
      downloadDestructionReportCompletado,
      getSummaryItems,
      getSummarySourceActNumber,
      getSummaryHeaderId,
      downloadSummaryReport,
      completedDestructions,
    }
  },
}
</script>

<style scoped>
.storage-destruction-container {
  padding: 1rem;
}

.page-content {
  width: 100%;
}

h1 {
  margin-bottom: 1.5rem;
  font-size: 1.75rem;
  font-weight: 600;
  color: var(--text-color);
}

h2 {
  margin-bottom: 1rem;
  font-size: 1.25rem;
  font-weight: 500;
  color: var(--text-color);
}

.table-container {
  width: 100%;
  overflow-x: auto;
}

:deep(.p-tabview-nav) {
  background: var(--surface-50);
  border-bottom: 2px solid var(--surface-200);
}

:deep(.p-tabview-panels) {
  padding: 1.5rem 0;
}
</style>
