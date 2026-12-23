<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { api } from '../services/api'
import { Activity, ArrowLeft, Download, LayoutDashboard, Settings, Tag, Target, Wallet } from '@lucide/vue'

type Workspace = 'Transactions' | 'Categories' | 'Budgets' | 'Goals' | 'Settings' | 'System Logs'
const props = defineProps<{ workspace: Workspace; transactions: number; loaded: boolean; demo: boolean }>()
const emit = defineEmits<{ dashboard: []; export: [] }>()
const details = {
  Transactions: { icon: Activity, description: 'Platform-wide transaction activity.', empty: '' },
  Categories: { icon: Tag, description: 'Platform category overview.', empty: 'Category reporting is not connected to a platform data source yet.' },
  Budgets: { icon: Wallet, description: 'Budget adoption and progress.', empty: 'Budget reporting is not available from the backend yet.' },
  Goals: { icon: Target, description: 'Savings goal engagement and progress.', empty: 'Savings goal reporting is not available from the backend yet.' },
  Settings: { icon: Settings, description: 'Console preferences for this browser.', empty: '' },
  'System Logs': { icon: Activity, description: 'Platform event history.', empty: 'A platform event feed is not connected yet.' },
}
const current = computed(() => details[props.workspace])
const compact = ref(localStorage.getItem('console-compact-numbers') === 'true')
function savePreference() { localStorage.setItem('console-compact-numbers', String(compact.value)) }
const count = computed(() => props.transactions.toLocaleString(undefined, compact.value ? { notation: 'compact' } : {}))
type Category = { id: string; name: string; type: string; isSystem: boolean; isActive: boolean }
const categories = ref<Category[]>([])
const categoryLoading = ref(false)
const categoryError = ref(false)
const categoryFilter = ref('All')
type PlanningItem = { id: string; name: string; currency: string; target: string; saved: string; month: string | null }
const planningItems = ref<PlanningItem[]>([])
const planningLoading = ref(false)
const planningError = ref(false)
async function loadPlanning(kind: 'budgets' | 'goals') {
  planningLoading.value = true
  planningError.value = false
  try {
    const response = await api.get<PlanningItem[]>(`/planning/${kind}`)
    planningItems.value = response.data
  } catch {
    planningError.value = true
  } finally {
    planningLoading.value = false
  }
}
const visibleCategories = computed(() => categories.value.filter((item) => categoryFilter.value === 'All' || item.type === categoryFilter.value))
async function loadCategories() {
  categoryLoading.value = true
  categoryError.value = false
  try {
    const response = await api.get<Category[]>('/categories', { params: { includeArchived: true } })
    categories.value = response.data.filter((item) => item.isSystem)
  } catch {
    categoryError.value = true
  } finally {
    categoryLoading.value = false
  }
}
watch(() => props.workspace, (value) => {
  if (value === 'Categories' && !props.demo) void loadCategories()
  if ((value === 'Budgets' || value === 'Goals') && !props.demo) void loadPlanning(value === 'Budgets' ? 'budgets' : 'goals')
}, { immediate: true })
</script>

<template>
  <section class="workspace-view panel">
    <div class="workspace-heading"><span class="module-icon"><component :is="current.icon" :size="22" /></span>
      <div><h2>{{ workspace }} overview</h2><p>{{ current.description }}</p></div>
    </div>
    <template v-if="workspace === 'Transactions'">
      <div v-if="loaded" class="workspace-stat"><span>Transactions recorded · All time</span><strong>{{ count }}</strong></div>
      <p v-else role="status">Platform totals have not loaded yet.</p>
      <button v-if="loaded" class="date-button" @click="emit('export')"><Download :size="16" /> Export platform summary</button>
    </template>
    <template v-else-if="workspace === 'Categories'">
      <p>System categories from the connected account.</p>
      <div v-if="!demo" class="category-filters">
        <button v-for="filter in ['All', 'Expense', 'Income']" :key="filter" class="date-button" :aria-pressed="categoryFilter === filter" @click="categoryFilter = filter">{{ filter }}</button>
        <button class="date-button" :disabled="categoryLoading" @click="loadCategories">Refresh</button>
      </div>
      <p v-if="demo">Connect live data to view system categories.</p>
      <p v-else-if="categoryLoading" role="status">Loading categories…</p>
      <p v-else-if="categoryError" role="alert">Could not load categories. Try refreshing.</p>
      <div v-else class="category-list">
        <p v-if="!visibleCategories.length">No matching system categories.</p>
        <div v-for="item in visibleCategories" :key="item.id" class="category-row"><strong>{{ item.name }}</strong><span>{{ item.type }} · {{ item.isActive ? 'Active' : 'Archived' }}</span></div>
      </div>
    </template>
    <template v-else-if="workspace === 'Budgets' || workspace === 'Goals'">
      <p>Planning items for the currently connected account.</p>
      <button v-if="!demo" class="date-button" :disabled="planningLoading" @click="loadPlanning(workspace === 'Budgets' ? 'budgets' : 'goals')">Refresh</button>
      <p v-if="demo">Connect live data to view planning items.</p>
      <p v-else-if="planningLoading" role="status">Loading planning items…</p>
      <p v-else-if="planningError" role="alert">Could not load planning items. Try refreshing.</p>
      <div v-else class="category-list">
        <p v-if="!planningItems.length">No {{ workspace.toLowerCase() }} created yet.</p>
        <div v-for="item in planningItems" :key="item.id" class="category-row">
          <strong>{{ item.name }}</strong><span>{{ item.currency }} {{ workspace === 'Goals' ? `${item.saved} / ` : '' }}{{ item.target }}{{ item.month ? ` · ${item.month}` : '' }}</span>
        </div>
      </div>
    </template>
    <template v-else-if="workspace === 'Settings'">
      <label class="preference"><input v-model="compact" type="checkbox" @change="savePreference" /> Use compact numbers in this workspace</label>
    </template>
    <div v-else class="workspace-empty"><strong>Data unavailable</strong><p>{{ current.empty }}</p></div>
    <button class="workspace-back" @click="emit('dashboard')"><ArrowLeft :size="15" /> Back to dashboard</button>
  </section>
</template>

<style scoped>
.workspace-view { padding: 22px; display: grid; justify-items: start; gap: 18px; }
.workspace-heading { display: flex; align-items: center; gap: 12px; }
.workspace-heading .module-icon { margin: 0; }
h2 { margin: 0 0 4px; font-size: 18px; }
p { margin: 0; color: #746e88; font-size: 13px; }
.workspace-stat, .workspace-empty { width: 100%; background: #f7f5fc; border-radius: 12px; padding: 18px; }
.workspace-stat { display: grid; gap: 6px; }
.workspace-stat span, .preference { font-size: 13px; color: #625c79; }
.workspace-stat strong { font-size: 27px; }
.workspace-empty strong { font-size: 14px; }
.workspace-empty p { margin-top: 5px; }
.preference, .workspace-back { display: flex; align-items: center; gap: 8px; }
.workspace-back { border: 0; background: transparent; color: #6945e9; cursor: pointer; padding: 0; font-size: 13px; }
.category-filters { display: flex; flex-wrap: wrap; gap: 8px; }
.category-filters [aria-pressed='true'] { color: #6945e9; border-color: #6945e9; }
.category-list { width: 100%; }
.category-row { display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px solid #eeeaf8; font-size: 13px; }
.category-row span { color: #746e88; }
</style>
