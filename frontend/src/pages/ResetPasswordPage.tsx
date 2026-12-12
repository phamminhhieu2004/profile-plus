import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Lock, Eye, EyeOff, Loader2, CheckCircle2, Check } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuthStore } from '../store/authStore'
import { AuthShell, AuthError } from '../components/auth/AuthShell'
import { inputStyle } from '../lib/spotify'

const passwordRules = [
  { label: 'Ít nhất 8 ký tự', test: (p: string) => p.length >= 8 },
  { label: 'Có chữ hoa', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'Có chữ số', test: (p: string) => /\d/.test(p) },
]

export default function ResetPasswordPage() {
  const navigate = useNavigate()
  const { user, initialized } = useAuthStore()

  const [form, setForm] = useState({ newPassword: '', confirm: '' })
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    if (!initialized || user) return
    const timer = setTimeout(() => {
      toast.error('Link đặt lại không hợp lệ hoặc đã hết hạn')
      navigate('/forgot-password')
    }, 2500)
    return () => clearTimeout(timer)
  }, [initialized, user, navigate])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (form.newPassword !== form.confirm) {
      setError('Mật khẩu xác nhận không khớp')
      return
    }
    if (passwordRules.some((r) => !r.test(form.newPassword))) {
      setError('Mật khẩu chưa đáp ứng yêu cầu')
      return
    }
    setLoading(true)
    try {
      await useAuthStore.getState().resetPassword(form.newPassword)
      setSuccess(true)
      await useAuthStore.getState().logout()
      setTimeout(() => navigate('/login'), 3000)
    } catch (err) {
      setError((err as Error).message || 'Có lỗi xảy ra. Link có thể đã hết hạn.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title={success ? 'Đặt lại thành công!' : 'Đặt lại mật khẩu'}
      subtitle={success ? 'Mật khẩu của bạn đã được cập nhật' : 'Tạo mật khẩu mới cho tài khoản của bạn'}
    >
      {!success ? (
        <>
          <AuthError message={error} />
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="reset-pass" className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-primary)' }}>Mật khẩu mới</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-muted)' }} />
                <input
                  id="reset-pass"
                  type={showPass ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={form.newPassword}
                  onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
                  required
                  className="w-full pl-10 pr-11 py-3 rounded-xl text-sm outline-none transition-colors focus:!border-teal-500"
                  style={inputStyle}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 cursor-pointer"
                  style={{ color: 'var(--color-text-muted)' }}
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {form.newPassword && (
                <div className="mt-2 space-y-1">
                  {passwordRules.map((rule) => (
                    <div key={rule.label} className="flex items-center gap-1.5 text-xs">
                      <div className={`w-4 h-4 rounded-full flex items-center justify-center ${rule.test(form.newPassword) ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}`}>
                        {rule.test(form.newPassword) && <Check size={10} className="text-white" />}
                      </div>
                      <span style={{ color: rule.test(form.newPassword) ? '#22c55e' : 'var(--color-text-muted)' }}>{rule.label}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label htmlFor="reset-confirm" className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-primary)' }}>Xác nhận mật khẩu</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-muted)' }} />
                <input
                  id="reset-confirm"
                  type={showPass ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={form.confirm}
                  onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                  required
                  className="w-full pl-10 pr-4 py-3 rounded-xl text-sm outline-none transition-colors focus:!border-teal-500"
                  style={{
                    ...inputStyle,
                    border: `1px solid ${form.confirm && form.confirm !== form.newPassword ? '#ef4444' : 'var(--color-border)'}`,
                  }}
                />
              </div>
              {form.confirm && form.confirm !== form.newPassword && (
                <p className="text-xs mt-1" style={{ color: '#ef4444' }}>Mật khẩu không khớp</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 px-4 rounded-xl font-semibold text-sm text-white inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer"
              style={{ background: 'linear-gradient(135deg, #0d9488, #14b8a6)' }}
            >
              {loading && <Loader2 size={18} className="animate-spin" />}
              <span>{loading ? 'Đang lưu...' : 'Đặt lại mật khẩu'}</span>
            </button>
          </form>
        </>
      ) : (
        <div className="text-center py-2">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4" style={{ background: 'rgba(34,197,94,0.1)' }}>
            <CheckCircle2 size={34} className="text-green-500" />
          </div>
          <p className="text-sm mb-5" style={{ color: 'var(--color-text-secondary)' }}>
            Đang chuyển về trang đăng nhập...
          </p>
          <Link to="/login" className="btn-primary inline-flex"><span>Đăng nhập ngay</span></Link>
        </div>
      )}
    </AuthShell>
  )
}
