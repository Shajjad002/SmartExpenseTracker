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
  { label: 'Active accounts', value: props.summary.active, icon: Activity, tone: 'coverage-active', description: 'Accounts currently enabled' },
  { label: 'Verified users', value: props.summary.verified, icon: BadgeCheck, tone: 'coverage-verified', description: 'Users with verified email' },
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
      <div class="overview-details" :class="{ 'overview-details-single': reports }">
      <section class="panel live-detail account-overview">
        <div class="account-heading">
          <span class="account-heading-icon"><Users :size="20" /></span>
          <div><h2>Account overview</h2><p>Account health at a glance</p></div>
        </div>
        <div v-for="item in coverage" :key="item.label" class="coverage-row" :class="item.tone">
          <div class="coverage-top">
            <span class="coverage-icon"><component :is="item.icon" :size="18" /></span>
            <div class="coverage-label"><strong>{{ item.label }}</strong><p>{{ item.description }}</p></div>
            <span class="coverage-percent">{{ item.percent }}%</span>
          </div>
          <div class="coverage-track" role="progressbar" :aria-label="item.label" :aria-valuenow="item.percent" aria-valuemin="0" aria-valuemax="100"><i :style="{ width: `${item.percent}%` }"></i></div>
          <div class="coverage-caption">{{ item.value.toLocaleString() }} of {{ summary.total.toLocaleString() }} registered users</div>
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
      </div>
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
.overview-details { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; align-items: stretch; }
.overview-details-single { grid-template-columns: 1fr; }
@media (max-width: 900px) { .overview-details { grid-template-columns: 1fr; } }
.live-toolbar, .live-links, .coverage-row > div:first-child { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.live-toolbar { color: #746e88; font-size: 13px; }
.live-detail, .live-message { padding: 20px; }
.live-detail h2 { margin: 0 0 6px; font-size: 17px; }
.live-detail p { margin: 0; color: #746e88; font-size: 13px; }
.account-heading { display: flex; align-items: center; gap: 12px; margin-bottom: 18px; }
.account-heading-icon { display: grid; place-items: center; width: 42px; height: 42px; border-radius: 13px; color: #6842ec; background: #f0ebff; }
.coverage-row { --accent: #168363; --tint: #e6f7ef; margin-top: 12px; padding: 14px; border: 1px solid #e7efe9; border-radius: 14px; background: #f8fcfa; font-size: 13px; }
.coverage-row.coverage-verified { --accent: #6540d8; --tint: #eee8ff; border-color: #ece6fb; background: #fbf9ff; }
.coverage-top { display: flex; align-items: center; gap: 10px; }
.coverage-icon { display: grid; place-items: center; flex: 0 0 34px; height: 34px; border-radius: 10px; color: var(--accent); background: var(--tint); }
.coverage-label { flex: 1; min-width: 0; }
.coverage-label strong { color: #28223f; font-size: 14px; }
.coverage-label p { margin-top: 3px; font-size: 12px; }
.coverage-percent { color: var(--accent); font-size: 15px; font-weight: 700; }
.coverage-track { height: 7px; border-radius: 8px; background: var(--tint); margin-top: 13px; overflow: hidden; }
.coverage-track i { display: block; height: 100%; background: var(--accent); border-radius: inherit; }
.coverage-caption { margin-top: 7px; color: #746e88; font-size: 11px; }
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
