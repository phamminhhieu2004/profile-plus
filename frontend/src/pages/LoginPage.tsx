import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Eye, EyeOff, Mail, Lock, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuthStore } from '../store/authStore'
import { AuthShell, AuthError, OAuthButtons, Divider } from '../components/auth/AuthShell'
import { inputStyle } from '../lib/spotify'

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { signIn, signInWithOAuth } = useAuthStore()
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const redirectTo = (location.state as { from?: string } | null)?.from || '/'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const user = await signIn(form.email, form.password)
      toast.success(`Chào mừng trở lại, ${user.name || user.email}!`)
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleOAuth = async (provider: 'google' | 'github') => {
    setError('')
    try {
      await signInWithOAuth(provider)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <AuthShell title="Chào mừng trở lại" subtitle="Đăng nhập vào tài khoản của bạn">
      <OAuthButtons onOAuth={handleOAuth} disabled={loading} />
      <Divider label="hoặc tiếp tục với email" />
      <AuthError message={error} />

      <form onSubmit={handleSubmit} className="space-y-4" noValidate={false}>
        <div>
          <label htmlFor="login-email" className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-primary)' }}>Email</label>
          <div className="relative">
            <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-muted)' }} />
            <input id="login-email" type="email" autoComplete="email" placeholder="ban@example.com" required
              value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full pl-10 pr-4 py-3 rounded-xl text-sm outline-none transition-all focus:!border-teal-500" style={inputStyle} />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="login-password" className="block text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>Mật khẩu</label>
            <Link to="/forgot-password" className="text-xs font-medium hover:underline text-teal-500">Quên mật khẩu?</Link>
          </div>
          <div className="relative">
            <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-muted)' }} />
            <input id="login-password" type={showPass ? 'text' : 'password'} autoComplete="current-password" placeholder="••••••••" required
              value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full pl-10 pr-11 py-3 rounded-xl text-sm outline-none transition-all focus:!border-teal-500" style={inputStyle} />
            <button type="button" onClick={() => setShowPass(!showPass)} aria-label={showPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              className="absolute right-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-muted)' }}>
              {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          id="login-submit"
          className="w-full mt-2 py-3 px-4 rounded-xl font-semibold text-sm text-white inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer"
          style={{ background: 'linear-gradient(135deg, #0d9488, #14b8a6)' }}
        >
          {loading && <Loader2 size={18} className="animate-spin" />}
          <span>{loading ? 'Đang đăng nhập...' : 'Đăng nhập'}</span>
        </button>
      </form>

      <p className="mt-6 text-center text-sm" style={{ color: 'var(--color-text-secondary)' }}>
        Chưa có tài khoản?{' '}
        <Link to="/register" className="font-semibold hover:underline text-teal-500">Đăng ký ngay</Link>
      </p>
    </AuthShell>
  )
}
