import { createClient } from '@supabase/supabase-js'

export const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/$/, '')
export const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim()

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)

export const SUPABASE_NOT_CONFIGURED_MESSAGE =
  'Chưa cấu hình Supabase. Hãy thêm VITE_SUPABASE_URL và VITE_SUPABASE_ANON_KEY vào frontend/.env.'

// createClient throws on an empty URL, so fall back to a placeholder when unconfigured.
export const supabase = createClient(SUPABASE_URL || 'http://localhost:54321', SUPABASE_ANON_KEY || 'missing-anon-key', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})

/** Check whether an OAuth provider (google/github) is enabled directly in Supabase Auth settings. */
export async function isSupabaseOAuthProviderEnabled(provider: 'google' | 'github'): Promise<boolean> {
  if (!isSupabaseConfigured) return false
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 4000)
    const res = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: SUPABASE_ANON_KEY },
      signal: controller.signal,
    })
    clearTimeout(timer)
    if (!res.ok) return false
    const json = await res.json()
    return Boolean(json?.external?.[provider])
  } catch {
    return false
  }
}

/** Translate common Supabase auth errors into Vietnamese for end users. */
export function translateAuthError(message?: string): string {
  const m = (message || '').toLowerCase()
  if (m.includes('invalid login credentials')) return 'Email hoặc mật khẩu không chính xác'
  if (m.includes('email not confirmed')) return 'Email chưa được xác nhận. Vui lòng kiểm tra hộp thư của bạn'
  if (m.includes('user already registered') || m.includes('already been registered')) return 'Email này đã được đăng ký'
  if (m.includes('password should be at least')) return 'Mật khẩu quá ngắn'
  if (m.includes('rate limit') || m.includes('too many')) return 'Thao tác quá nhanh, vui lòng thử lại sau ít phút'
  if (m.includes('failed to fetch') || m.includes('network')) return 'Không thể kết nối tới máy chủ xác thực'
  if (m.includes('same password')) return 'Mật khẩu mới phải khác mật khẩu hiện tại'
  if (m.includes('provider is not enabled') || m.includes('unsupported provider')) return 'Phương thức đăng nhập này chưa được bật trong Supabase'
  return message || 'Đã có lỗi xảy ra. Vui lòng thử lại'
}
