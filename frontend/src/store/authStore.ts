import { create } from 'zustand'
import axios from 'axios'
import type { Session, User } from '@supabase/supabase-js'
import {
  supabase,
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  isSupabaseConfigured,
  isSupabaseOAuthProviderEnabled,
  SUPABASE_NOT_CONFIGURED_MESSAGE,
  translateAuthError,
} from '../lib/supabase'

const getBaseApiUrl = () => {
  const envUrl = (import.meta.env.VITE_API_URL || '').trim()
  const isProdHost = typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1'
  if (!envUrl || (isProdHost && (envUrl.includes('localhost') || envUrl === '/api'))) {
    return 'https://profile-plus-backend.onrender.com/api'
  }
  return envUrl.endsWith('/api') ? envUrl : `${envUrl.replace(/\/$/, '')}/api`
}
export const API_BASE_URL = getBaseApiUrl()

const FALLBACK_STORAGE_KEY = 'profile-plus-oauth-fallback'

const ADMIN_EMAILS = ((import.meta.env.VITE_ADMIN_EMAILS as string) || 'phamminhhieu18022004@gmail.com')
  .split(',')
  .map((e: string) => e.trim().toLowerCase())
  .filter(Boolean)

export function isAdminEmail(email?: string | null): boolean {
  return Boolean(email && ADMIN_EMAILS.includes(email.trim().toLowerCase()))
}

export interface AuthUser {
  id: string
  email?: string
  phone?: string
  username?: string
  name?: string
  avatar?: string
  role: string
  accounts?: { provider: string }[]
}

export function mapSupabaseUser(u: User): AuthUser {
  const meta = (u.user_metadata || {}) as Record<string, any>
  const email = u.email || undefined
  const isAdmin =
    (u.app_metadata as Record<string, any>)?.role === 'admin' ||
    isAdminEmail(email)
  return {
    id: u.id,
    email,
    phone: u.phone || meta.phone || undefined,
    name: meta.name || meta.full_name || (email ? email.split('@')[0] : undefined),
    avatar: meta.avatar || meta.avatar_url || meta.picture || undefined,
    role: isAdmin ? 'ADMIN' : 'USER',
    accounts: (u.identities || []).map((i) => ({ provider: i.provider })),
  }
}

interface AuthState {
  user: AuthUser | null
  accessToken: string | null
  initialized: boolean

  init: () => () => void
  signIn: (email: string, password: string) => Promise<AuthUser>
  signUp: (data: { email: string; password: string; name?: string }) => Promise<{ user: AuthUser | null; needsConfirmation: boolean }>
  signInWithOAuth: (provider: 'google' | 'github') => Promise<void>
  completeBackendOAuth: (backendAccessToken: string, fallbackUser?: Partial<AuthUser>) => Promise<AuthUser>
  sendPasswordReset: (email: string) => Promise<void>
  resetPassword: (newPassword: string) => Promise<void>
  logout: () => Promise<void>
  updateProfile: (data: { name?: string; email?: string; phone?: string; avatar?: string }) => Promise<AuthUser>
  changePassword: (data: { currentPassword: string; newPassword: string }) => Promise<{ success: boolean; message: string }>
}

function requireConfigured() {
  if (!isSupabaseConfigured) throw new Error(SUPABASE_NOT_CONFIGURED_MESSAGE)
}

function readFallbackSession(): { user: AuthUser; accessToken: string } | null {
  try {
    const raw = localStorage.getItem(FALLBACK_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed?.user?.id && parsed?.accessToken) return parsed
  } catch {}
  return null
}

function clearFallbackSession() {
  try {
    localStorage.removeItem(FALLBACK_STORAGE_KEY)
  } catch {}
}

export const useAuthStore = create<AuthState>()((set, get) => {
  const applySession = (session: Session | null) => {
    if (session) {
      clearFallbackSession()
      set({
        user: mapSupabaseUser(session.user),
        accessToken: session.access_token,
      })
      return
    }
    const fallback = readFallbackSession()
    if (fallback) {
      set({ user: fallback.user, accessToken: fallback.accessToken })
    } else {
      set({ user: null, accessToken: null })
    }
  }

  return {
    user: null,
    accessToken: null,
    initialized: false,

    init: () => {
      if (!isSupabaseConfigured) {
        const fallback = readFallbackSession()
        set({
          user: fallback?.user ?? null,
          accessToken: fallback?.accessToken ?? null,
          initialized: true,
        })
        return () => {}
      }
      supabase.auth.getSession().then(({ data }) => {
        applySession(data.session)
        set({ initialized: true })
      })
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        applySession(session)
        set({ initialized: true })
      })
      return () => data.subscription.unsubscribe()
    },

    signIn: async (email, password) => {
      requireConfigured()
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
      if (error) throw new Error(translateAuthError(error.message))
      applySession(data.session)
      return mapSupabaseUser(data.user)
    },

    signUp: async ({ email, password, name }) => {
      requireConfigured()
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { name: name?.trim() || email.split('@')[0] },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      })
      if (error) throw new Error(translateAuthError(error.message))
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        throw new Error('Email này đã được đăng ký')
      }
      if (data.session) {
        applySession(data.session)
        return { user: mapSupabaseUser(data.session.user), needsConfirmation: false }
      }
      return { user: data.user ? mapSupabaseUser(data.user) : null, needsConfirmation: true }
    },

    signInWithOAuth: async (provider) => {
      // 1. Prefer native Supabase OAuth when the provider is enabled in Supabase Auth settings
      if (isSupabaseConfigured && (await isSupabaseOAuthProviderEnabled(provider))) {
        const { error } = await supabase.auth.signInWithOAuth({
          provider,
          options: { redirectTo: `${window.location.origin}/auth/callback` },
        })
        if (error) throw new Error(translateAuthError(error.message))
        return
      }
      // 2. Otherwise fall back to the configured Backend OAuth endpoint (which bridges back to a Supabase session)
      const origin = encodeURIComponent(window.location.origin)
      window.location.assign(`${API_BASE_URL}/auth/${provider}?origin=${origin}`)
    },

    completeBackendOAuth: async (backendAccessToken, fallbackUser) => {
      // Exchange verified backend OAuth token for a real Supabase session via Edge Function
      if (isSupabaseConfigured) {
        try {
          const res = await fetch(`${SUPABASE_URL}/functions/v1/oauth-bridge`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              apikey: SUPABASE_ANON_KEY,
            },
            body: JSON.stringify({ backendAccessToken }),
          })
          if (res.ok) {
            const tokens = await res.json()
            if (tokens?.access_token && tokens?.refresh_token) {
              const { data, error } = await supabase.auth.setSession({
                access_token: tokens.access_token,
                refresh_token: tokens.refresh_token,
              })
              if (!error && data.session) {
                applySession(data.session)
                return mapSupabaseUser(data.session.user)
              }
            }
          }
        } catch {
          // Fall through to local fallback user below
        }
      }

      if (!fallbackUser?.id && !fallbackUser?.email) {
        throw new Error('Không thể xác thực tài khoản OAuth')
      }
      const user: AuthUser = {
        id: String(fallbackUser.id || fallbackUser.email),
        email: fallbackUser.email,
        name: fallbackUser.name || (fallbackUser.email ? fallbackUser.email.split('@')[0] : 'Người dùng'),
        avatar: fallbackUser.avatar,
        phone: fallbackUser.phone,
        role: isAdminEmail(fallbackUser.email) || fallbackUser.role === 'ADMIN' ? 'ADMIN' : 'USER',
      }
      try {
        localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify({ user, accessToken: backendAccessToken }))
      } catch {}
      set({ user, accessToken: backendAccessToken })
      return user
    },

    sendPasswordReset: async (email) => {
      requireConfigured()
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      })
      if (error) throw new Error(translateAuthError(error.message))
    },

    resetPassword: async (newPassword) => {
      requireConfigured()
      const { error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) throw new Error(translateAuthError(error.message))
    },

    logout: async () => {
      clearFallbackSession()
      try {
        if (isSupabaseConfigured) await supabase.auth.signOut()
      } finally {
        set({ user: null, accessToken: null })
      }
    },

    updateProfile: async (data) => {
      requireConfigured()
      const current = get().user
      const payload: Parameters<typeof supabase.auth.updateUser>[0] = {
        data: {
          ...(data.name !== undefined && { name: data.name }),
          ...(data.phone !== undefined && { phone: data.phone }),
          ...(data.avatar !== undefined && { avatar: data.avatar }),
        },
      }
      if (data.email && data.email !== current?.email) payload.email = data.email
      const { data: res, error } = await supabase.auth.updateUser(payload)
      if (error) throw new Error(translateAuthError(error.message))
      const next = mapSupabaseUser(res.user)
      set({ user: next })
      return next
    },

    changePassword: async ({ currentPassword, newPassword }) => {
      requireConfigured()
      const email = get().user?.email
      if (!email) throw new Error('Không xác định được email tài khoản')
      const check = await supabase.auth.signInWithPassword({ email, password: currentPassword })
      if (check.error) throw new Error('Mật khẩu hiện tại không chính xác')
      const { error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) throw new Error(translateAuthError(error.message))
      return { success: true, message: 'Đổi mật khẩu thành công!' }
    },
  }
})

axios.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken
  if (token && !config.headers['Authorization']) {
    config.headers['Authorization'] = `Bearer ${token}`
  }
  return config
})
