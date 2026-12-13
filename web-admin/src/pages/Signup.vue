<script setup lang="ts">
import { ref } from 'vue'
import { isAxiosError } from 'axios'
import { ArrowRight, CircleHelp, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, Users, Wallet } from '@lucide/vue'
import { api } from '../services/api'

const fullName = ref('')
const email = ref('')
const password = ref('')
const confirmPassword = ref('')
const showPassword = ref(false)
const isSubmitting = ref(false)
const signupError = ref('')
const signupSuccess = ref(false)

type RegistrationResult = { accessToken?: string; refreshToken?: string }

async function signUp() {
  signupError.value = ''
  if (password.value !== confirmPassword.value) {
    signupError.value = 'The passwords do not match.'
    return
  }
  isSubmitting.value = true
  try {
    await api.post<RegistrationResult>('/auth/register', {
      fullName: fullName.value.trim(),
      email: email.value.trim(),
      password: password.value,
    })
    signupSuccess.value = true
  } catch (error) {
    if (isAxiosError(error) && error.response) {
      const data = error.response.data as { detail?: string; message?: string } | undefined
      signupError.value = data?.detail || data?.message || 'Account creation failed. Check your details and try again.'
    } else {
      signupError.value = 'Could not reach the API. Check that the backend is running and try again.'
    }
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <section class="login-page">
    <div class="login-card signup-card">
      <aside class="login-aside">
        <div class="login-brand"><span class="login-brand-mark"><Wallet :size="25" /></span><span>Smart Expense<strong>Tracker</strong></span></div>
        <div class="login-aside-content"><span class="login-kicker"><ShieldCheck :size="15" /> PERSONAL ACCOUNT</span><h1>Build a clearer picture of your finances.</h1><p>Create an account to organize your spending and savings in one place.</p>
          <div class="login-feature"><span><Users :size="17" /></span><div><strong>Track your spending</strong><small>See your money in one place</small></div></div>
          <div class="login-feature"><span><LockKeyhole :size="17" /></span><div><strong>Your personal account</strong><small>Private tools for your finances</small></div></div>
        </div>
        <div class="login-aside-footer"><i></i> Sign-up creates a personal account</div>
      </aside>
      <div class="login-content">
        <div class="login-mobile-brand"><span class="login-brand-mark"><Wallet :size="22" /></span><span>Smart Expense<strong>Tracker</strong></span></div>
        <template v-if="!signupSuccess">
          <div class="login-heading"><span class="login-icon"><Users :size="20" /></span><span class="login-kicker">GET STARTED</span><h2>Create your account</h2><p>This creates a regular user account, not an administrator account.</p></div>
          <form class="login-form" @submit.prevent="signUp">
            <label for="signup-name">Full name</label><div class="login-input"><Users :size="17" /><input id="signup-name" v-model="fullName" type="text" autocomplete="name" placeholder="Your name" minlength="2" maxlength="200" required /></div>
            <label class="signup-field-label" for="signup-email">Email address</label><div class="login-input"><Mail :size="17" /><input id="signup-email" v-model="email" type="email" autocomplete="email" placeholder="you@example.com" maxlength="320" required /></div>
            <label class="signup-field-label" for="signup-password">Password</label><div class="login-input"><LockKeyhole :size="17" /><input id="signup-password" v-model="password" :type="showPassword ? 'text' : 'password'" autocomplete="new-password" placeholder="At least 8 characters" minlength="8" maxlength="64" pattern="(?=.*[A-Za-z])(?=.*\d).{8,64}" title="Use 8–64 characters, including a letter and a number" required /><button class="password-toggle" type="button" :aria-label="showPassword ? 'Hide password' : 'Show password'" @click="showPassword = !showPassword"><EyeOff v-if="showPassword" :size="17" /><Eye v-else :size="17" /></button></div>
            <label class="signup-field-label" for="signup-confirm">Confirm password</label><div class="login-input"><LockKeyhole :size="17" /><input id="signup-confirm" v-model="confirmPassword" :type="showPassword ? 'text' : 'password'" autocomplete="new-password" placeholder="Enter your password again" minlength="8" maxlength="64" required /></div>
            <p class="signup-hint">Use 8–64 characters with at least one letter and one number.</p>
            <p v-if="signupError" class="login-error" role="alert"><CircleHelp :size="16" />{{ signupError }}</p>
            <button type="submit" class="login-submit" :disabled="isSubmitting"><span>{{ isSubmitting ? 'Creating account…' : 'Create account' }}</span><ArrowRight :size="17" /></button>
          </form>
        </template>
        <div v-else class="signup-success"><span class="login-icon"><ShieldCheck :size="21" /></span><span class="login-kicker">ACCOUNT CREATED</span><h2>Check your email</h2><p>Your account was created. Follow the email verification link to verify your address before using it in the expense tracker.</p><p class="signup-role-note">This is a personal account and does not grant admin panel access.</p></div>
        <p class="signup-switch">Already have an account? <RouterLink to="/login">Sign in</RouterLink></p>
        <p class="login-footnote"><ShieldCheck :size="15" /> Your account credentials are handled by the API.</p>
      </div>
    </div>
    <footer class="login-copyright">© 2025 Smart Expense Tracker <span>·</span> Personal Account</footer>
  </section>
</template>
