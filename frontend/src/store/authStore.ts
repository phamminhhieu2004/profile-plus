import { create } from 'zustand'
import axios from 'axios'
import type { Session, User } from '@supabase/supabase-js'
import { supabase, isSupabaseConfigured, SUPABASE_NOT_CONFIGURED_MESSAGE, translateAuthError } from '../lib/supabase'

const getBaseApiUrl = () => {
  const envUrl = (import.meta.env.VITE_API_URL || '').trim()
  const isProdHost = typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1'
  if (!envUrl || (isProdHost && (envUrl.includes('localhost') || envUrl === '/api'))) {
    return 'https://profile-plus-backend.onrender.com/api'
  }
  return envUrl.endsWith('/api') ? envUrl : `${envUrl.replace(/\/$/, '')}/api`
}
export const API_BASE_URL = getBaseApiUrl()

const ADMIN_EMAILS = ((import.meta.env.VITE_ADMIN_EMAILS as string) || 'phamminhhieu18022004@gmail.com')
  .split(',')
  .map((e: string) => e.trim().toLowerCase())
  .filter(Boolean)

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
    (email ? ADMIN_EMAILS.includes(email.toLowerCase()) : false)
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
  sendPasswordReset: (email: string) => Promise<void>
  resetPassword: (newPassword: string) => Promise<void>
  logout: () => Promise<void>
  updateProfile: (data: { name?: string; email?: string; phone?: string; avatar?: string }) => Promise<AuthUser>
  changePassword: (data: { currentPassword: string; newPassword: string }) => Promise<{ success: boolean; message: string }>
}

function requireConfigured() {
  if (!isSupabaseConfigured) throw new Error(SUPABASE_NOT_CONFIGURED_MESSAGE)
}

export const useAuthStore = create<AuthState>()((set, get) => {
  const applySession = (session: Session | null) => {
    set({
      user: session ? mapSupabaseUser(session.user) : null,
      accessToken: session?.access_token ?? null,
    })
  }

  return {
    user: null,
    accessToken: null,
    initialized: false,

    init: () => {
      if (!isSupabaseConfigured) {
        set({ initialized: true })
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
      // Supabase returns a user with no identities when the email is already registered
      // (anti-enumeration behaviour when email confirmation is on).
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
      requireConfigured()
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      })
      if (error) throw new Error(translateAuthError(error.message))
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

// Attach the current Supabase access token to outgoing API requests (e.g. blog admin endpoints).
axios.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken
  if (token && !config.headers['Authorization']) {
    config.headers['Authorization'] = `Bearer ${token}`
  }
  return config
})
