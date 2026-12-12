import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Mail, Lock, User, Loader2, Check, MailCheck } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuthStore } from '../store/authStore'
import { AuthShell, AuthError, OAuthButtons, Divider } from '../components/auth/AuthShell'
import { inputStyle } from '../lib/spotify'

const passwordRules = [
  { label: 'Ít nhất 8 ký tự', test: (p: string) => p.length >= 8 },
  { label: 'Có chữ hoa', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'Có chữ số', test: (p: string) => /\d/.test(p) },
]

export default function RegisterPage() {
  const navigate = useNavigate()
  const { signUp, signInWithOAuth } = useAuthStore()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [pendingEmail, setPendingEmail] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (passwordRules.some((r) => !r.test(form.password))) {
      setError('Mật khẩu chưa đáp ứng đủ yêu cầu')
      return
    }
    setLoading(true)
    try {
      const { needsConfirmation } = await signUp(form)
      if (needsConfirmation) {
        setPendingEmail(form.email)
      } else {
        toast.success('Tài khoản đã được tạo thành công!')
        navigate('/', { replace: true })
      }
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

  if (pendingEmail) {
    return (
      <AuthShell title="Kiểm tra email của bạn" subtitle="Chỉ còn một bước nữa để hoàn tất đăng ký">
        <div data-testid="confirm-email" className="text-center py-2">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4" style={{ background: 'rgba(20,184,166,0.12)' }}>
            <MailCheck size={30} className="text-teal-500" />
          </div>
          <p className="text-sm mb-6" style={{ color: 'var(--color-text-secondary)' }}>
            Chúng tôi đã gửi liên kết xác nhận tới <strong style={{ color: 'var(--color-text-primary)' }}>{pendingEmail}</strong>.
            Nhấn vào liên kết trong email để kích hoạt tài khoản.
          </p>
          <Link to="/login" className="btn-primary inline-flex">Về trang đăng nhập</Link>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell title="Tạo tài khoản mới" subtitle="Đăng ký để lưu hồ sơ và trải nghiệm đầy đủ">
      <OAuthButtons onOAuth={handleOAuth} disabled={loading} />
      <Divider label="hoặc đăng ký bằng email" />
      <AuthError message={error} />

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="reg-name" className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-primary)' }}>Tên hiển thị</label>
          <div className="relative">
            <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-muted)' }} />
            <input id="reg-name" type="text" autoComplete="name" placeholder="Nguyễn Văn A" value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full pl-10 pr-4 py-3 rounded-xl text-sm outline-none transition-all focus:!border-teal-500" style={inputStyle} />
          </div>
        </div>

        <div>
          <label htmlFor="reg-email" className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-primary)' }}>Email</label>
          <div className="relative">
            <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-muted)' }} />
            <input id="reg-email" type="email" autoComplete="email" placeholder="ban@example.com" required value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full pl-10 pr-4 py-3 rounded-xl text-sm outline-none transition-all focus:!border-teal-500" style={inputStyle} />
          </div>
        </div>

        <div>
          <label htmlFor="reg-password" className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-primary)' }}>Mật khẩu</label>
          <div className="relative">
            <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-muted)' }} />
            <input id="reg-password" type={showPass ? 'text' : 'password'} autoComplete="new-password" placeholder="••••••••" required
              value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full pl-10 pr-11 py-3 rounded-xl text-sm outline-none transition-all focus:!border-teal-500" style={inputStyle} />
            <button type="button" onClick={() => setShowPass(!showPass)} aria-label={showPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              className="absolute right-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-muted)' }}>
              {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {form.password && (
            <ul className="mt-2 space-y-1" data-testid="password-rules">
              {passwordRules.map((rule) => {
                const ok = rule.test(form.password)
                return (
                  <li key={rule.label} className="flex items-center gap-1.5 text-xs">
                    <span className={`w-4 h-4 rounded-full flex items-center justify-center transition-colors ${ok ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}`}>
                      {ok && <Check size={10} className="text-white" />}
                    </span>
                    <span style={{ color: ok ? '#22c55e' : 'var(--color-text-muted)' }}>{rule.label}</span>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          id="register-submit"
          className="w-full mt-2 py-3 px-4 rounded-xl font-semibold text-sm text-white inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer"
          style={{ background: 'linear-gradient(135deg, #0d9488, #14b8a6)' }}
        >
          {loading && <Loader2 size={18} className="animate-spin" />}
          <span>{loading ? 'Đang tạo tài khoản...' : 'Tạo tài khoản'}</span>
        </button>
      </form>

      <p className="mt-6 text-center text-sm" style={{ color: 'var(--color-text-secondary)' }}>
        Đã có tài khoản?{' '}
        <Link to="/login" className="font-semibold hover:underline text-teal-500">Đăng nhập</Link>
      </p>
    </AuthShell>
  )
}
