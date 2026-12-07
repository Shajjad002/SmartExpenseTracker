<script setup lang="ts">
import { ref } from 'vue'
import { isAxiosError } from 'axios'
import { useRouter } from 'vue-router'
import { ArrowRight, BarChart3, CircleHelp, Eye, EyeOff, LockKeyhole, LogIn, Mail, ShieldCheck, Wallet } from '@lucide/vue'
import { api } from '../services/api'

const router = useRouter()
const email = ref('')
const password = ref('')
const showPassword = ref(false)
const isSigningIn = ref(false)
const loginError = ref('')
const loginMessage = ref('')

type LoginResult = {
  accessToken?: string
  refreshToken?: string
  user?: { id: string; fullName: string; email: string; emailVerified: boolean; role?: string; roles?: string[] }
}

async function signIn() {
  loginError.value = ''
  loginMessage.value = ''
  isSigningIn.value = true
  try {
    const response = await api.post<LoginResult>('/auth/login', {
      email: email.value.trim(),
      password: password.value,
    })
    const isAdmin = response.data.user?.role === 'admin' || response.data.user?.roles?.includes('admin')
    if (!isAdmin) {
      if (response.data.refreshToken) {
        try {
          await api.post('/auth/logout', { refreshToken: response.data.refreshToken })
        } catch {
          // The existing user-auth API does not grant an admin session.
        }
      }
      loginMessage.value = 'Your credentials are valid, but this backend account has no admin role. No admin session was created.'
      return
    }
    if (!response.data.accessToken) {
      loginError.value = 'The login response did not include an access token.'
      return
    }
    sessionStorage.setItem('admin_access_token', response.data.accessToken)
    await router.push('/home')
  } catch (error) {
    if (isAxiosError(error) && error.response) {
      const data = error.response.data as { detail?: string; message?: string } | undefined
      loginError.value = data?.detail || data?.message || 'Sign-in failed. Check your details and try again.'
    } else {
      loginError.value = 'Could not reach the API. Check that the backend is running and try again.'
    }
  } finally {
    isSigningIn.value = false
  }
}

function enterDemoPreview() {
  void router.push({ path: '/home', query: { demo: '1' } })
}
</script>

<template>
  <section class="login-page">
    <div class="login-card">
      <aside class="login-aside">
        <div class="login-brand"><span class="login-brand-mark"><Wallet :size="25" /></span><span>Smart Expense<strong>Tracker</strong></span></div>
        <div class="login-aside-content"><span class="login-kicker"><ShieldCheck :size="15" /> ADMIN WORKSPACE</span><h1>Clarity for every part of your platform.</h1><p>Sign in to review platform health, manage accounts and understand growth through privacy-safe insights.</p>
          <div class="login-feature"><span><BarChart3 :size="17" /></span><div><strong>One clear overview</strong><small>Platform activity and key metrics</small></div></div>
          <div class="login-feature"><span><LockKeyhole :size="17" /></span><div><strong>Admin access</strong><small>Designed for authorized operators</small></div></div>
        </div>
        <div class="login-aside-footer"><i></i> Secure administrator workspace</div>
      </aside>
      <div class="login-content">
        <div class="login-mobile-brand"><span class="login-brand-mark"><Wallet :size="22" /></span><span>Smart Expense<strong>Tracker</strong></span></div>
        <div class="login-heading"><span class="login-icon"><LogIn :size="20" /></span><span class="login-kicker">WELCOME BACK</span><h2>Sign in to your account</h2><p>Enter your administrator credentials to continue.</p></div>
        <form class="login-form" @submit.prevent="signIn">
          <label for="admin-email">Email address</label><div class="login-input"><Mail :size="17" /><input id="admin-email" v-model="email" type="email" autocomplete="username" placeholder="admin@example.com" required /></div>
          <div class="login-label-row"><label for="admin-password">Password</label><span>Administrator account</span></div>
          <div class="login-input"><LockKeyhole :size="17" /><input id="admin-password" v-model="password" :type="showPassword ? 'text' : 'password'" autocomplete="current-password" placeholder="Enter your password" required /><button class="password-toggle" type="button" :aria-label="showPassword ? 'Hide password' : 'Show password'" @click="showPassword = !showPassword"><EyeOff v-if="showPassword" :size="17" /><Eye v-else :size="17" /></button></div>
          <p v-if="loginError" class="login-error" role="alert"><CircleHelp :size="16" />{{ loginError }}</p>
          <p v-if="loginMessage" class="login-notice" role="status"><ShieldCheck :size="16" />{{ loginMessage }}</p>
          <button type="submit" class="login-submit" :disabled="isSigningIn"><span>{{ isSigningIn ? 'Signing in…' : 'Sign in' }}</span><ArrowRight :size="17" /></button>
        </form>
        <p class="signup-switch">Need a personal account? <RouterLink to="/signup">Create one</RouterLink></p>
        <div class="login-divider"><span>OR</span></div>
        <button class="demo-login" type="button" @click="enterDemoPreview">Explore the demo dashboard <ArrowRight :size="16" /></button><p class="demo-login-note">Uses sample data only. This does not authenticate an administrator.</p>
        <p class="login-footnote"><ShieldCheck :size="15" /> Your account is protected by administrator access controls.</p>
      </div>
    </div>
    <footer class="login-copyright">© 2025 Smart Expense Tracker <span>·</span> Admin Console</footer>
  </section>
</template>
