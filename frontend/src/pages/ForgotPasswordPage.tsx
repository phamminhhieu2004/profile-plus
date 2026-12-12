import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, Loader2, ArrowLeft, CheckCircle2 } from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import { AuthShell, AuthError } from '../components/auth/AuthShell'
import { inputStyle } from '../lib/spotify'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await useAuthStore.getState().sendPasswordReset(email)
      setSent(true)
    } catch (err) {
      setError((err as Error).message || 'Có lỗi xảy ra. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title={sent ? 'Email đã được gửi!' : 'Quên mật khẩu?'}
      subtitle={sent ? 'Kiểm tra hộp thư để đặt lại mật khẩu' : 'Nhập email để nhận liên kết đặt lại mật khẩu'}
    >
      {!sent ? (
        <>
          <AuthError message={error} />
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="forgot-email" className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-primary)' }}>Email</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-muted)' }} />
                <input
                  id="forgot-email"
                  type="email"
                  placeholder="ban@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full pl-10 pr-4 py-3 rounded-xl text-sm outline-none transition-colors focus:!border-teal-500"
                  style={inputStyle}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl font-semibold text-sm text-white inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer"
              style={{ background: 'linear-gradient(135deg, #0d9488, #14b8a6)' }}
            >
              {loading && <Loader2 size={18} className="animate-spin" />}
              <span>{loading ? 'Đang gửi...' : 'Gửi link đặt lại'}</span>
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link to="/login" className="inline-flex items-center gap-1.5 text-sm font-medium hover:underline" style={{ color: 'var(--color-text-secondary)' }}>
              <ArrowLeft size={14} />
              Quay lại đăng nhập
            </Link>
          </div>
        </>
      ) : (
        <div className="text-center py-2">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4" style={{ background: 'rgba(34,197,94,0.1)' }}>
            <CheckCircle2 size={34} className="text-green-500" />
          </div>
          <p className="text-sm mb-5" style={{ color: 'var(--color-text-secondary)' }}>
            Đã gửi liên kết đặt lại mật khẩu đến <strong style={{ color: 'var(--color-text-primary)' }}>{email}</strong>.
          </p>
          <button
            type="button"
            onClick={() => setSent(false)}
            className="text-sm font-medium hover:underline cursor-pointer"
            style={{ color: 'var(--color-primary-from)' }}
          >
            Gửi lại email
          </button>
          <div className="mt-4">
            <Link to="/login" className="inline-flex items-center gap-1.5 text-sm font-medium hover:underline" style={{ color: 'var(--color-text-secondary)' }}>
              <ArrowLeft size={14} />
              Quay lại đăng nhập
            </Link>
          </div>
        </div>
      )}
    </AuthShell>
  )
}
