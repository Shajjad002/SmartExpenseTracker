<script setup lang="ts">
import { computed } from 'vue'
import { Activity, ArrowRight, BadgeCheck, Download, RefreshCw, Users } from '@lucide/vue'

const props = defineProps<{
  summary: { total: number; active: number; verified: number; transactions: number }
  loading: boolean
  failed: boolean
  loaded: boolean
  reports?: boolean
  users: Array<{ id: string; name: string; joined: string; status: string; initials: string; tone: string }>
}>()
const emit = defineEmits<{ refresh: []; users: []; reports: []; export: [] }>()
const metrics = computed(() => [
  { label: 'Registered users', value: props.summary.total, icon: Users, tone: 'purple' },
  { label: 'Active accounts', value: props.summary.active, icon: Activity, tone: 'green' },
  { label: 'Verified users', value: props.summary.verified, icon: BadgeCheck, tone: 'blue' },
  { label: 'Transactions recorded', value: props.summary.transactions, icon: Activity, tone: 'pink' },
])
const coverage = computed(() => [
  { label: 'Active accounts', value: props.summary.active },
  { label: 'Verified users', value: props.summary.verified },
].map((item) => ({ ...item, percent: props.summary.total ? Math.min(100, Math.round(item.value / props.summary.total * 100)) : 0 })))
</script>

<template>
  <section class="live-overview" aria-label="Platform overview" :aria-busy="loading">
    <div class="live-toolbar">
      <span>All-time platform totals</span>
      <button class="date-button" :disabled="loading" @click="emit('refresh')"><RefreshCw :size="15" /> {{ loading ? 'Refreshing…' : 'Refresh' }}</button>
    </div>
    <div v-if="failed" class="panel live-message" role="alert">Platform data could not be refreshed. Please try again.</div>
    <div v-if="!loaded && loading" class="panel live-message" role="status">Loading platform data…</div>
    <template v-if="loaded">
      <section class="metric-grid" aria-label="Platform totals">
        <article v-for="metric in metrics" :key="metric.label" class="metric-card" :class="`metric-${metric.tone}`">
          <div class="metric-top"><span class="metric-icon"><component :is="metric.icon" :size="19" /></span></div>
          <div class="metric-value">{{ metric.value.toLocaleString() }}</div>
          <div class="metric-label">{{ metric.label }}</div>
        </article>
      </section>
      <section class="panel live-detail">
        <h2>Account overview</h2>
        <p>Share of registered users. Each measure is independent.</p>
        <div v-for="item in coverage" :key="item.label" class="coverage-row">
          <div><strong>{{ item.label }}</strong><span>{{ item.value.toLocaleString() }} · {{ item.percent }}%</span></div>
          <div class="coverage-track"><i :style="{ width: `${item.percent}%` }"></i></div>
        </div>
      </section>
      <section v-if="!reports" class="panel live-detail">
        <div class="directory-heading"><div><h2>User directory preview</h2><p>Accounts from the current directory page.</p></div>
          <button class="date-button" @click="emit('users')">View directory <ArrowRight :size="15" /></button>
        </div>
        <div v-if="!users.length" class="live-empty">No users to display.</div>
        <div v-for="user in users.slice(0, 5)" :key="user.id" class="directory-row">
          <span class="user-avatar" :class="user.tone">{{ user.initials }}</span>
          <strong>{{ user.name }}</strong><span>{{ user.joined }}</span><span class="directory-status">{{ user.status }}</span>
        </div>
      </section>
      <section class="panel live-detail live-links">
        <div><h2>{{ reports ? 'Export platform totals' : 'Explore platform data' }}</h2><p>Download the current aggregate summary as CSV.</p></div>
        <button class="primary-button" @click="emit('export')"><Download :size="16" /> Export CSV</button>
        <button v-if="!reports" class="date-button" @click="emit('users')">User directory <ArrowRight :size="15" /></button>
        <button v-if="!reports" class="date-button" @click="emit('reports')">Reports <ArrowRight :size="15" /></button>
      </section>
    </template>
  </section>
</template>

<style scoped>
.live-overview { display: grid; gap: 16px; }
.live-toolbar, .live-links, .coverage-row > div:first-child { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.live-toolbar { color: #746e88; font-size: 13px; }
.live-detail, .live-message { padding: 20px; }
.live-detail h2 { margin: 0 0 6px; font-size: 17px; }
.live-detail p { margin: 0; color: #746e88; font-size: 13px; }
.coverage-row { margin-top: 20px; font-size: 13px; }
.coverage-row span { color: #746e88; }
.coverage-track { height: 8px; border-radius: 8px; background: #eeeaf8; margin-top: 8px; overflow: hidden; }
.coverage-track i { display: block; height: 100%; background: #6945e9; border-radius: inherit; }
.live-links { flex-wrap: wrap; }
.live-links > div { flex: 1 1 220px; }
.directory-heading, .directory-row { display: flex; align-items: center; gap: 12px; }
.directory-heading { justify-content: space-between; flex-wrap: wrap; margin-bottom: 12px; }
.directory-row { padding: 10px 0; border-top: 1px solid #f1eef7; font-size: 13px; }
.directory-row strong { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.directory-row > span:not(.user-avatar) { color: #746e88; }
.directory-status { min-width: 60px; text-align: right; }
.live-empty { padding: 14px 0; color: #746e88; font-size: 13px; }
@media (max-width: 520px) { .directory-row { flex-wrap: wrap; } }
button:disabled { opacity: .65; cursor: wait; }
</style>
