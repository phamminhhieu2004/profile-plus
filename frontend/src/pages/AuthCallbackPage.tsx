import { useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuthStore } from '../store/authStore'
import { supabase, translateAuthError } from '../lib/supabase'

export default function AuthCallbackPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user, initialized, completeBackendOAuth } = useAuthStore()
  const handledRef = useRef(false)

  useEffect(() => {
    if (handledRef.current) return

    // 1. Handle explicit OAuth error in query or hash
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''))
    const errMsg =
      searchParams.get('error_description') ||
      hashParams.get('error_description') ||
      searchParams.get('error') ||
      hashParams.get('error')
    if (errMsg) {
      handledRef.current = true
      toast.error(translateAuthError(errMsg))
      navigate('/login', { replace: true })
      return
    }

    // 2. Handle Backend OAuth callback (?accessToken=...&user=...) and bridge to Supabase session
    const backendToken = searchParams.get('accessToken')
    const userStr = searchParams.get('user')
    if (backendToken) {
      handledRef.current = true
      let parsedUser: any
      try {
        if (userStr) parsedUser = JSON.parse(userStr)
      } catch {}
      completeBackendOAuth(backendToken, parsedUser)
        .then((u) => {
          toast.success(`Chào mừng, ${u.name || u.email}!`)
          navigate('/', { replace: true })
        })
        .catch((err) => {
          toast.error((err as Error).message || 'Đăng nhập OAuth thất bại')
          navigate('/login', { replace: true })
        })
      return
    }

    // 3. Handle Supabase PKCE code exchange (?code=...)
    const code = searchParams.get('code')
    if (code) {
      handledRef.current = true
      supabase.auth
        .exchangeCodeForSession(code)
        .then(({ data, error }) => {
          if (error || !data.session) {
            toast.error(translateAuthError(error?.message || 'Không thể hoàn tất đăng nhập'))
            navigate('/login', { replace: true })
          } else {
            toast.success(`Chào mừng, ${data.session.user.user_metadata?.name || data.session.user.email}!`)
            navigate('/', { replace: true })
          }
        })
      return
    }
  }, [searchParams, completeBackendOAuth, navigate])

  useEffect(() => {
    if (handledRef.current || !initialized) return
    if (user) {
      handledRef.current = true
      toast.success(`Chào mừng, ${user.name || user.email}!`)
      navigate('/', { replace: true })
      return
    }
    const timer = setTimeout(() => {
      if (!useAuthStore.getState().user) {
        toast.error('Không thể hoàn tất đăng nhập. Vui lòng thử lại')
        navigate('/login', { replace: true })
      }
    }, 4000)
    return () => clearTimeout(timer)
  }, [user, initialized, navigate])

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--color-bg)' }}>
      <div className="text-center">
        <Loader2 size={36} className="animate-spin mx-auto mb-4 text-teal-500" />
        <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>Đang xử lý đăng nhập...</p>
      </div>
    </div>
  )
}
