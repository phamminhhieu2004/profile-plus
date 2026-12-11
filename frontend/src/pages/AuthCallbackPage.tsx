import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuthStore } from '../store/authStore'

// Landing page for OAuth / email-confirmation redirects. Supabase parses the URL
// (detectSessionInUrl) and emits a session; we just wait for it, then redirect.
export default function AuthCallbackPage() {
  const navigate = useNavigate()
  const { user, initialized } = useAuthStore()

  useEffect(() => {
    if (!initialized) return
    if (user) {
      toast.success(`Chào mừng, ${user.name || user.email}!`)
      navigate('/', { replace: true })
      return
    }
    const timer = setTimeout(() => {
      toast.error('Không thể hoàn tất đăng nhập. Vui lòng thử lại')
      navigate('/login', { replace: true })
    }, 4000)
    return () => clearTimeout(timer)
  }, [user, initialized, navigate])

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--color-bg)' }}>
      <div className="text-center">
        <Loader2 size={40} className="animate-spin mx-auto mb-4 text-teal-500" />
        <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>Đang xử lý đăng nhập...</p>
      </div>
    </div>
  )
}
