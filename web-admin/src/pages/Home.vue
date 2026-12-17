<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '../services/api'
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, BadgeCheck, BarChart3, Bell, CalendarDays,
  ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clock3, CreditCard, Download,
  FileBarChart, Filter, Gauge, LayoutDashboard, LifeBuoy, LockKeyhole,
  LogIn, Menu, MoreHorizontal, Search, Settings, Shield, ShieldCheck,
  SlidersHorizontal, Sparkles, Tag, Users, Wallet, X,
} from '@lucide/vue'

type Section = 'Dashboard' | 'Users' | 'Transactions' | 'Categories' | 'Budgets' | 'Goals' | 'Reports' | 'Settings' | 'System Logs'
const section = ref<Section>('Dashboard')
const query = ref('')
const period = ref('Last 30 days')
const rangeOpen = ref(false)
const mobileQuery = typeof window !== 'undefined' ? window.matchMedia('(max-width: 768px)') : null
const isMobile = ref(mobileQuery?.matches ?? false)
const sidebarCollapsed = ref(isMobile.value)
const noticeOpen = ref(false)
const profileOpen = ref(false)
const selectedUser = ref('')
const actionMessage = ref('')
const router = useRouter()
const isDemoMode = ref(new URLSearchParams(window.location.search).get('demo') === '1')
const summary = ref({ total: 0, active: 0, verified: 0, transactions: 0 })
const userPage = ref(1)
const userTotal = ref(0)
let searchTimer = 0
type AdminUserRow = { id: string; name: string; email: string; joined: string; plan: string; status: string; initials: string; tone: string; emailVerified: boolean; isActive: boolean }
const notices = ref([
  { title: 'API response time is elevated', detail: 'Average latency is 420 ms · 12 min ago', color: 'orange' },
  { title: 'New admin invitation pending', detail: 'Requested by alex@smarttracker.app · 1 hr ago', color: 'violet' },
  { title: 'Weekly report is ready', detail: 'Platform overview · Today, 9:00 AM', color: 'green' },
])
const nav = [
  { label: 'Dashboard', icon: LayoutDashboard }, { label: 'Users', icon: Users },
  { label: 'Transactions', icon: Activity }, { label: 'Categories', icon: Tag },
  { label: 'Budgets', icon: Wallet }, { label: 'Goals', icon: BadgeCheck },
  { label: 'Reports', icon: FileBarChart }, { label: 'Settings', icon: Settings },
  { label: 'System Logs', icon: Shield },
] as const
const demoUsers: AdminUserRow[] = [
  { id: '', name: 'Fatema Akter', email: 'fatema.akter@example.com', joined: 'Apr 28, 2025', plan: 'Premium', status: 'Active', initials: 'FA', tone: 'peach', emailVerified: true, isActive: true },
  { id: '', name: 'Mohammad Rahman', email: 'm.rahman@example.com', joined: 'Apr 27, 2025', plan: 'Free', status: 'Active', initials: 'MR', tone: 'blue', emailVerified: true, isActive: true },
  { id: '', name: 'Nusrat Jahan', email: 'nusrat.j@example.com', joined: 'Apr 25, 2025', plan: 'Family', status: 'Active', initials: 'NJ', tone: 'pink', emailVerified: true, isActive: true },
  { id: '', name: 'Sabbir Hossain', email: 'sabbir.h@example.com', joined: 'Apr 24, 2025', plan: 'Free', status: 'Active', initials: 'SH', tone: 'gold', emailVerified: true, isActive: true },
  { id: '', name: 'Ayesha Karim', email: 'ayesha.k@example.com', joined: 'Apr 22, 2025', plan: 'Premium', status: 'Review', initials: 'AK', tone: 'lilac', emailVerified: true, isActive: true },
]
const users = ref<AdminUserRow[]>(isDemoMode.value ? demoUsers : [])
const filteredUsers = computed(() => users.value.filter((user) => `${user.name} ${user.email}`.toLowerCase().includes(query.value.toLowerCase())))
const selectedUserRecord = computed(() => users.value.find((user) => user.name === selectedUser.value))
const mainTitle = computed(() => section.value === 'Dashboard' ? 'Good morning, Admin' : section.value)
const mainSubtitle = computed(() => section.value === 'Dashboard' ? 'Here’s what’s happening across your platform today.' : descriptions[section.value])
const descriptions: Record<Section, string> = {
  Dashboard: 'Here’s what’s happening across your platform today.',
  Users: 'Review account status and subscription details. Private financial records stay protected.',
  Transactions: 'Platform-wide activity metrics shown as privacy-safe aggregates.',
  Categories: 'Manage the default categories available to Smart Expense Tracker users.',
  Budgets: 'Monitor adoption and aggregate budget health across the platform.',
  Goals: 'See high-level savings goal engagement and progress.',
  Reports: 'Explore aggregated platform growth, usage, and subscription trends.',
  Settings: 'Manage approved platform settings and operational preferences.',
  'System Logs': 'Review administrator activity and platform health events.',
}
const chartPaths = {
  income: 'M0 129 C34 118 46 100 77 105 S117 95 151 77 S198 85 227 78 S275 86 303 59 S351 74 378 68 S425 75 454 48 S501 68 529 59 S578 65 606 37 S654 47 681 32 S728 49 757 21 S799 38 830 14',
  expense: 'M0 154 C32 146 48 136 77 140 S122 122 151 132 S196 122 227 127 S272 130 303 110 S351 124 378 113 S426 118 454 96 S500 109 529 99 S578 105 606 83 S651 92 681 74 S726 82 757 65 S800 76 830 57',
}
function select(label: Section) {
  section.value = label
  if (isMobile.value) sidebarCollapsed.value = true
  query.value = ''
}
function onViewportChange(event: MediaQueryListEvent) {
  isMobile.value = event.matches
  sidebarCollapsed.value = event.matches
}
function onKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape') return
  if (isMobile.value) sidebarCollapsed.value = true
  rangeOpen.value = false
  noticeOpen.value = false
  profileOpen.value = false
  selectedUser.value = ''
}
onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  mobileQuery?.addEventListener('change', onViewportChange)
  if (!isDemoMode.value) void loadAdminData()
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  mobileQuery?.removeEventListener('change', onViewportChange)
  window.clearTimeout(searchTimer)
})
function flash(message: string) { actionMessage.value = message; window.setTimeout(() => actionMessage.value = '', 3000) }
async function loadAdminData() {
  try {
    const [summaryResponse, usersResponse] = await Promise.all([
      api.get<{ total: number; active: number; verified: number; transactions: number }>('/admin/dashboard/summary'),
      api.get<{ total: number; items: Array<{ id: string; fullName: string; email: string; emailVerified: boolean; isActive: boolean; createdAt: string }> }>('/admin/users', { params: { page: userPage.value, pageSize: 20, search: query.value.trim() || undefined } }),
    ])
    summary.value = summaryResponse.data
    userTotal.value = usersResponse.data.total
    users.value = usersResponse.data.items.map((user, index) => ({
      id: user.id, name: user.fullName, email: user.email,
      joined: new Date(user.createdAt).toLocaleDateString(), plan: 'Not configured',
      status: user.isActive ? 'Active' : 'Inactive',
      initials: user.fullName.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase(),
      tone: ['peach', 'blue', 'pink', 'gold', 'lilac'][index % 5],
      emailVerified: user.emailVerified, isActive: user.isActive,
    }))
  } catch {
    flash('Could not load the admin API. Check the API connection and permissions.')
  }
}
watch(query, () => {
  if (isDemoMode.value) return
  userPage.value = 1
  window.clearTimeout(searchTimer)
  searchTimer = window.setTimeout(() => void loadAdminData(), 300)
})
function changeUserPage(delta: number) {
  const target = userPage.value + delta
  if (target < 1 || target > Math.max(1, Math.ceil(userTotal.value / 20))) return
  userPage.value = target
  void loadAdminData()
}
async function toggleUserStatus(user: AdminUserRow) {
  if (isDemoMode.value || !user.id) return
  try {
    await api.patch(`/admin/users/${user.id}/status`, { isActive: !user.isActive })
    await loadAdminData()
    selectedUser.value = ''
    flash(user.isActive ? 'User deactivated and sessions revoked.' : 'User activated.')
  } catch {
    flash('Could not change this user status.')
  }
}
function signOut() {
  sessionStorage.removeItem('admin_access_token')
  profileOpen.value = false
  void router.push('/login')
}
function exportSummary() {
  const rows = isDemoMode.value
    ? [['Metric', 'Value'], ['Registered users', '12,450'], ['Active this month', '8,204'], ['Transactions', '98,750'], ['Premium subscribers', '2,180']]
    : [['Metric', 'Value'], ['Registered users', String(summary.value.total)], ['Active accounts', String(summary.value.active)], ['Verified users', String(summary.value.verified)], ['Transactions', String(summary.value.transactions)]]
  const content = rows.map((row) => row.join(',')).join('\n')
  const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([content], { type: 'text/csv' })); link.download = 'platform-summary-demo.csv'; link.click(); URL.revokeObjectURL(link.href)
  flash('Demo aggregate report exported')
}
</script>

<template>
  <div class="admin-app">
    <div v-if="isMobile && !sidebarCollapsed" class="mobile-scrim" @click="sidebarCollapsed = true"></div>
    <aside id="admin-sidebar" class="sidebar" :class="{ 'sidebar-collapsed': sidebarCollapsed, 'sidebar-open': !sidebarCollapsed }">
      <div class="brand">
        <div class="brand-mark"><Wallet :size="23" /><span class="brand-trend">↗</span></div>
        <div v-if="!sidebarCollapsed" class="brand-name">Smart Expense<span>Tracker</span></div>
        <button type="button" class="icon-button close-nav" :aria-label="sidebarCollapsed ? 'Expand navigation' : 'Collapse navigation'" :title="sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'" @click="sidebarCollapsed = !sidebarCollapsed"><ChevronRight v-if="sidebarCollapsed" :size="18" /><X v-else :size="19" /></button>
      </div>
      <div v-if="!sidebarCollapsed" class="workspace-label">WORKSPACE</div>
      <nav class="navigation" aria-label="Main navigation">
        <button v-for="item in nav" :key="item.label" type="button" class="nav-item" :class="{ active: section === item.label }" :title="sidebarCollapsed ? item.label : undefined" :aria-label="item.label" @click="select(item.label as Section)">
          <component :is="item.icon" :size="19" :stroke-width="section === item.label ? 2.4 : 1.9" /><span v-if="!sidebarCollapsed">{{ item.label }}</span>
          <span v-if="item.label === 'System Logs'" class="nav-count">3</span>
        </button>
      </nav>
      <div class="sidebar-bottom">
        <div class="help-card" :title="sidebarCollapsed ? 'Need a hand? Visit our admin guide' : undefined"><div class="help-icon"><CircleHelp :size="17" /></div><template v-if="!sidebarCollapsed"><div><strong>Need a hand?</strong><span>Visit our admin guide</span></div><ChevronRight :size="16" /></template></div>
        <div class="sidebar-user" :title="sidebarCollapsed ? 'Admin User · Super Admin' : undefined"><div class="admin-avatar">AD</div><template v-if="!sidebarCollapsed"><div class="sidebar-user-copy"><strong>Admin User</strong><span>Super Admin</span></div><MoreHorizontal :size="19" /></template></div>
      </div>
    </aside>

    <div class="main-column" :class="{ 'main-collapsed': sidebarCollapsed }">
      <header class="topbar">
        <button type="button" class="icon-button menu-toggle" :aria-label="sidebarCollapsed ? 'Expand navigation' : 'Collapse navigation'" aria-controls="admin-sidebar" :aria-expanded="!sidebarCollapsed" @click="sidebarCollapsed = !sidebarCollapsed"><Menu :size="21" /></button>
        <label class="global-search"><Search :size="19" /><input v-model="query" placeholder="Search users, transactions..." aria-label="Search users and transactions" /><kbd>⌘ K</kbd></label>
        <div class="topbar-right">
          <div class="popover-anchor"><button class="icon-button notification-button" aria-label="Notifications" @click="noticeOpen = !noticeOpen"><Bell :size="20" /><i></i></button>
            <div v-if="noticeOpen" class="popover notification-popover"><div class="popover-heading"><strong>Notifications</strong><span>{{ notices.length }} new</span></div><div v-for="notice in notices" :key="notice.title" class="notice-row"><i :class="notice.color"></i><div><strong>{{ notice.title }}</strong><span>{{ notice.detail }}</span></div></div><button class="popover-action" @click="notices = []; noticeOpen = false">Mark all as read</button></div>
          </div>
          <div class="profile-anchor"><button class="profile-button" @click="profileOpen = !profileOpen"><span class="profile-photo">A</span><span class="profile-copy"><strong>Admin</strong><small>{{ isDemoMode ? 'Demo preview' : 'Administrator' }}</small></span><ChevronDown :size="16" /></button><div v-if="profileOpen" class="popover profile-popover"><button @click="select('Settings'); profileOpen = false"><Settings :size="16" /> Account settings</button><button @click="flash(isDemoMode ? 'This is a demo admin session' : 'Signed in to the admin API'); profileOpen = false"><LockKeyhole :size="16" /> Session details</button><button @click="signOut"><LogIn :size="16" /> Sign out</button></div></div>
        </div>
      </header>

      <main class="page-content">
        <div class="demo-banner"><span class="demo-dot"></span><strong>{{ isDemoMode ? 'Demo preview' : 'Partial live data' }}</strong><span>{{ isDemoMode ? 'Sample platform data only · No admin API session' : 'Account counts and the user directory are live; charts, transactions, plans, and reports still show sample data.' }}</span><button @click="flash(isDemoMode ? 'Sign in through the admin API to load live account data.' : 'Only account counts, user profiles, email verification and account status are connected.')">About data <ChevronRight :size="14" /></button></div>
        <div class="page-heading">
          <div class="heading-left"><div class="heading-icon"><component :is="nav.find((n) => n.label === section)?.icon || LayoutDashboard" :size="23" /></div><div><div class="eyebrow">PLATFORM OVERVIEW <span class="eyebrow-dot">·</span> {{ section.toUpperCase() }}</div><h1>{{ mainTitle }}</h1><p>{{ mainSubtitle }}</p></div></div>
          <div class="heading-actions"><div class="popover-anchor"><button class="date-button" @click="rangeOpen = !rangeOpen"><CalendarDays :size="16" /><span>{{ period }}</span><ChevronDown :size="15" /></button><div v-if="rangeOpen" class="popover range-popover"><button v-for="option in ['Last 7 days', 'Last 30 days', 'Last 90 days', 'This year']" :key="option" @click="period = option; rangeOpen = false">{{ option }}</button></div></div><button class="primary-button" @click="exportSummary"><Download :size="16" /><span>Export report</span></button></div>
        </div>

        <template v-if="section === 'Dashboard'">
          <section class="metric-grid" aria-label="Platform metrics">
            <article class="metric-card metric-purple"><div class="metric-top"><span class="metric-icon"><Users :size="19" /></span><span class="metric-compare"><ArrowUpRight :size="14" /> {{ isDemoMode ? '8.5%' : '' }}</span></div><div class="metric-value">{{ isDemoMode ? '12,450' : summary.total.toLocaleString() }}</div><div class="metric-label">Total registered users</div><div class="metric-footer"><span>{{ isDemoMode ? 'sample value' : `${summary.verified.toLocaleString()} verified` }}</span><svg viewBox="0 0 110 36" aria-hidden="true"><path d="M1 29 C14 24 16 28 26 18 S42 25 52 13 S67 19 78 9 S96 17 109 3" /></svg></div></article>
            <article class="metric-card metric-green"><div class="metric-top"><span class="metric-icon"><Activity :size="19" /></span><span class="metric-compare"><ArrowUpRight :size="14" /> {{ isDemoMode ? '12.3%' : '' }}</span></div><div class="metric-value">{{ isDemoMode ? '98,750' : summary.transactions.toLocaleString() }}</div><div class="metric-label">Transactions recorded</div><div class="metric-footer"><span>{{ isDemoMode ? 'sample value' : 'all time' }}</span><svg viewBox="0 0 110 36" aria-hidden="true"><path d="M1 30 C12 16 18 25 30 18 S44 24 53 12 S69 18 80 11 S97 15 109 2" /></svg></div></article>
            <article class="metric-card metric-blue"><div class="metric-top"><span class="metric-icon"><CreditCard :size="19" /></span><span class="metric-compare"><ArrowUpRight :size="14" /> 10.1%</span></div><div class="metric-value">৳ 48.75M</div><div class="metric-label">Aggregate expense volume</div><div class="metric-footer"><span>privacy-safe aggregate</span><svg viewBox="0 0 110 36" aria-hidden="true"><path d="M1 28 C15 22 18 27 29 17 S44 24 55 13 S70 18 80 9 S95 14 109 2" /></svg></div></article>
            <article class="metric-card metric-pink"><div class="metric-top"><span class="metric-icon"><Gauge :size="19" /></span><span class="metric-compare"><ArrowUpRight :size="14" /> {{ isDemoMode ? '11.7%' : '' }}</span></div><div class="metric-value">{{ isDemoMode ? '65.8%' : (summary.total ? `${((summary.active / summary.total) * 100).toFixed(1)}%` : '0%') }}</div><div class="metric-label">Active accounts</div><div class="metric-footer"><span>{{ isDemoMode ? 'sample value' : `${summary.active.toLocaleString()} enabled users` }}</span><svg viewBox="0 0 110 36" aria-hidden="true"><path d="M1 31 C12 26 19 30 30 19 S44 25 54 16 S67 20 78 11 S95 17 109 3" /></svg></div></article>
          </section>

          <section class="dashboard-grid">
            <article class="panel analytics-panel"><div class="panel-header"><div><div class="panel-title"><span class="panel-icon purple-icon"><BarChart3 :size="17" /></span><h2>Platform activity</h2></div><p>Aggregate income and expense volume</p></div><div class="segmented"><button :class="{ chosen: period !== 'This year' }" @click="period = 'Last 30 days'">Monthly</button><button :class="{ chosen: period === 'This year' }" @click="period = 'This year'">Yearly</button><button class="chart-menu" aria-label="Chart options"><MoreHorizontal :size="18" /></button></div></div>
              <div class="chart-wrap"><div class="y-labels"><span>৳ 40M</span><span>৳ 30M</span><span>৳ 20M</span><span>৳ 10M</span><span>৳ 0M</span></div><div class="line-chart"><div class="chart-grid"><i v-for="i in 5" :key="i"></i></div><svg viewBox="0 0 830 180" preserveAspectRatio="none" role="img" aria-label="Income and expense trend from January to December"><defs><linearGradient id="income-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#7853f6" stop-opacity=".16"/><stop offset="1" stop-color="#7853f6" stop-opacity="0"/></linearGradient></defs><path :d="`${chartPaths.income} L830 180 L0 180Z`" fill="url(#income-fill)"/><path :d="chartPaths.income" class="income-path"/><path :d="chartPaths.expense" class="expense-path"/><circle v-for="(point, i) in [[0,129],[151,77],[303,59],[454,48],[606,37],[830,14]]" :key="`i${i}`" :cx="point[0]" :cy="point[1]" r="4.5" class="income-point"/><circle v-for="(point, i) in [[0,154],[151,132],[303,110],[454,96],[606,83],[830,57]]" :key="`e${i}`" :cx="point[0]" :cy="point[1]" r="4.5" class="expense-point"/></svg><div class="x-labels"><span>Jan</span><span>Feb</span><span>Mar</span><span>Apr</span><span>May</span><span>Jun</span><span>Jul</span><span>Aug</span><span>Sep</span><span>Oct</span><span>Nov</span><span>Dec</span></div></div></div>
              <div class="chart-legend"><span><i class="legend-income"></i> Aggregate income <strong>৳ 52.3M</strong></span><span><i class="legend-expense"></i> Aggregate expenses <strong>৳ 48.75M</strong></span><span class="aggregate-note">Aggregated across active accounts</span></div>
            </article>
            <article class="panel category-panel"><div class="panel-header"><div><div class="panel-title"><span class="panel-icon violet-icon"><SlidersHorizontal :size="17" /></span><h2>Top categories</h2></div><p>Share of categorized expenses</p></div><button class="select-pill" @click="flash('Category data is aggregated for privacy.')">This month <ChevronDown :size="14" /></button></div><div class="category-content"><div class="donut-wrap"><div class="donut"><div class="donut-center"><strong>36.8%</strong><span>Food &amp; Drinks</span></div></div></div><div class="category-legend"><div><i class="cat-purple"></i><span>Food &amp; Drinks</span><strong>36.8%</strong></div><div><i class="cat-orange"></i><span>Shopping</span><strong>28.5%</strong></div><div><i class="cat-blue"></i><span>Transport</span><strong>18.2%</strong></div><div><i class="cat-green"></i><span>Entertainment</span><strong>10.1%</strong></div><div><i class="cat-lilac"></i><span>Others</span><strong>6.4%</strong></div></div></div></article>
          </section>

          <section class="lower-grid"><article class="panel table-panel"><div class="panel-header compact-header"><div><div class="panel-title"><span class="panel-icon purple-icon"><Users :size="17" /></span><h2>Recently joined users</h2><span class="table-count">{{ filteredUsers.length }}</span></div></div><button class="text-link" @click="select('Users')">View directory <ArrowUpRight :size="14" /></button></div><div class="table-scroll"><table><thead><tr><th>USER</th><th>JOINED</th><th>PLAN</th><th>STATUS</th><th></th></tr></thead><tbody><tr v-for="user in filteredUsers.slice(0, 4)" :key="user.email"><td><div class="user-cell"><span class="user-avatar" :class="user.tone">{{ user.initials }}</span><span><strong>{{ user.name }}</strong><small>{{ user.email }}</small></span></div></td><td>{{ user.joined }}</td><td><span class="plan-text" :class="user.plan.toLowerCase()">{{ user.plan }}</span></td><td><span class="status-pill" :class="user.status.toLowerCase()"><i></i>{{ user.status }}</span></td><td><button class="row-more" :aria-label="`View ${user.name}`" @click="selectedUser = user.name"><MoreHorizontal :size="17" /></button></td></tr></tbody></table></div><div v-if="filteredUsers.length === 0" class="empty-state">No demo users match “{{ query }}”.</div></article>
            <article class="panel activity-panel"><div class="panel-header compact-header"><div><div class="panel-title"><span class="panel-icon green-icon"><Activity :size="17" /></span><h2>Platform activity</h2></div></div><button class="text-link" @click="select('System Logs')">View logs <ArrowUpRight :size="14" /></button></div><div class="activity-list"><div class="activity-item"><span class="activity-symbol green-bg"><Users :size="15" /></span><div><strong>New user registrations</strong><span>247 new accounts this week</span></div><time>10m ago</time></div><div class="activity-item"><span class="activity-symbol violet-bg"><CreditCard :size="15" /></span><div><strong>Premium subscriptions</strong><span>38 plan upgrades today</span></div><time>42m ago</time></div><div class="activity-item"><span class="activity-symbol amber-bg"><LifeBuoy :size="15" /></span><div><strong>Support requests</strong><span>12 open tickets need review</span></div><time>2h ago</time></div><div class="activity-item"><span class="activity-symbol blue-bg"><Activity :size="15" /></span><div><strong>Platform health check</strong><span>All services operational</span></div><time>3h ago</time></div></div></article>
            <article class="upgrade-card"><div class="upgrade-glow"></div><div class="upgrade-top"><span><Sparkles :size="16" /> PLATFORM INSIGHTS</span><span class="upgrade-arrow">↗</span></div><h3>Grow with confidence</h3><p>Explore privacy-safe reports and understand how your platform is growing.</p><div class="upgrade-bars"><i></i><i></i><i></i><i></i><i></i></div><button @click="select('Reports')">Explore reports <ChevronRight :size="15" /></button></article></section>
        </template>

        <template v-else-if="section === 'Users'"><section class="panel module-panel"><div class="module-toolbar"><div><h2>User directory</h2><p>Profile and account status only · no private transaction details</p></div><div class="toolbar-actions"><label class="table-search"><Search :size="16" /><input v-model="query" placeholder="Search users" /></label><button class="outline-button" @click="flash('Directory is limited to account metadata.')"><Filter :size="16" /> Filters</button></div></div><div class="table-scroll"><table class="directory-table"><thead><tr><th>USER</th><th>JOINED</th><th>SUBSCRIPTION</th><th>VERIFICATION</th><th>STATUS</th><th></th></tr></thead><tbody><tr v-for="user in filteredUsers" :key="user.email"><td><div class="user-cell"><span class="user-avatar" :class="user.tone">{{ user.initials }}</span><span><strong>{{ user.name }}</strong><small>{{ user.email }}</small></span></div></td><td>{{ user.joined }}</td><td><span class="plan-text">{{ isDemoMode ? user.plan : 'Not available' }}</span></td><td><span v-if="user.emailVerified" class="verified"><BadgeCheck :size="15" /> Verified</span><span v-else>Pending</span></td><td><span class="status-pill" :class="user.status.toLowerCase()"><i></i>{{ user.status }}</span></td><td><button class="row-more" @click="selectedUser = user.name"><MoreHorizontal :size="18" /></button></td></tr></tbody></table></div><div class="table-pagination"><span>Page {{ isDemoMode ? 1 : userPage }} · {{ isDemoMode ? filteredUsers.length : userTotal }} users</span><div><button :disabled="isDemoMode || userPage <= 1" @click="changeUserPage(-1)"><ChevronLeft :size="16" /></button><button class="current-page">{{ isDemoMode ? 1 : userPage }}</button><button :disabled="isDemoMode || userPage * 20 >= userTotal" @click="changeUserPage(1)"><ChevronRight :size="16" /></button></div></div></section></template>

        <template v-else><section class="module-grid"><article class="panel module-summary"><span class="module-icon"><component :is="nav.find((n) => n.label === section)?.icon || LayoutDashboard" :size="20" /></span><h2>{{ section }} overview</h2><p>{{ mainSubtitle }}</p><div class="module-summary-foot"><span class="status-pill active"><i></i> Demo data</span><button class="text-link" @click="flash('This view uses sample data until the admin API endpoints are available.')">View data notes <ChevronRight :size="14" /></button></div></article><article class="panel module-summary"><span class="module-icon blue-module"><Clock3 :size="20" /></span><h2>Ready for API connection</h2><p>Admin screens are mapped to the versioned <code>/api/v1/admin</code> route family from the development plan.</p><div class="endpoint-list"><span v-if="section === 'Reports'">GET /admin/dashboard/summary</span><span v-else-if="section === 'Categories'">GET /admin/categories</span><span v-else-if="section === 'System Logs'">GET /admin/audit-logs</span><span v-else>GET /admin/{{ section.toLowerCase().replaceAll(' ', '-') }}</span></div></article></section><section class="panel coming-soon"><div class="coming-icon"><Sparkles :size="23" /></div><h2>{{ section }} workspace</h2><p>The responsive workspace is in place. Connect the corresponding NestJS admin contracts to load live, permission-filtered data.</p><button class="primary-button" @click="flash('No live admin endpoint is available in the current backend.')">Check API connection <ArrowUpRight :size="15" /></button></section></template>

        <footer class="page-footer"><span>© 2025 Smart Expense Tracker <i>·</i> Admin Console</span><div><span class="health-indicator"><i></i> {{ isDemoMode ? 'Demo environment' : 'Admin session · sample data' }}</span><a href="#privacy" @click.prevent="flash('Privacy policy link will be configured for deployment.')">Privacy</a><a href="#support" @click.prevent="flash('Contact the platform owner for admin support.')">Support</a></div></footer>
      </main>
    </div>
    <div v-if="actionMessage" class="toast"><span class="toast-check">✓</span>{{ actionMessage }}<button aria-label="Dismiss" @click="actionMessage = ''"><X :size="15" /></button></div>
    <div v-if="selectedUser" class="modal-backdrop" @click.self="selectedUser = ''"><section class="user-modal" role="dialog" aria-modal="true" :aria-label="`${selectedUser} profile summary`"><button class="modal-close" aria-label="Close" @click="selectedUser = ''"><X :size="19" /></button><div class="modal-avatar">{{ selectedUserRecord?.initials }}</div><h2>{{ selectedUser }}</h2><p>Privacy-limited account summary</p><div class="modal-note"><LockKeyhole :size="16" /> Financial transaction history is restricted in the admin console.</div><button v-if="!isDemoMode && selectedUserRecord" class="outline-button modal-done" @click="toggleUserStatus(selectedUserRecord)">{{ selectedUserRecord.isActive ? 'Deactivate user' : 'Activate user' }}</button><button class="primary-button modal-done" @click="selectedUser = ''">Done</button></section></div>
  </div>
</template>
