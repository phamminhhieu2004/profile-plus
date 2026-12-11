import { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { AlertCircle, Info } from 'lucide-react'
import LogoSVG from '../ui/LogoSVG'
import Tilt3D from '../ui/Tilt3D'
import { isSupabaseConfigured, SUPABASE_NOT_CONFIGURED_MESSAGE } from '../../lib/supabase'

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden py-10" style={{ background: 'var(--color-bg)' }}>
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden>
        <div className="absolute -top-40 -right-40 w-[560px] h-[560px] rounded-full opacity-20 blur-3xl float-3d"
          style={{ background: 'radial-gradient(circle, #14b8a6, transparent 70%)' }} />
        <div className="absolute -bottom-40 -left-40 w-[560px] h-[560px] rounded-full opacity-20 blur-3xl float-3d"
          style={{ background: 'radial-gradient(circle, #06b6d4, transparent 70%)' }} />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative w-full max-w-md mx-4"
      >
        <Tilt3D max={6} scale={1.01} className="rounded-2xl">
          <div className="rounded-2xl border p-8" style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)', boxShadow: 'var(--shadow-card)' }}>
            <div className="text-center mb-8">
              <Link to="/" className="inline-flex items-center gap-2.5 mb-6">
                <LogoSVG className="w-10 h-10" />
                <span className="font-bold text-xl" style={{ color: 'var(--color-text-primary)' }}>
                  Minh Hieu <span className="gradient-text">Dev</span>
                </span>
              </Link>
              <h1 className="text-2xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{title}</h1>
              <p className="mt-1 text-sm" style={{ color: 'var(--color-text-secondary)' }}>{subtitle}</p>
            </div>

            {!isSupabaseConfigured && (
              <div role="alert" data-testid="supabase-missing"
                className="flex items-start gap-2 p-3 rounded-xl mb-4 text-xs"
                style={{ background: 'rgba(6,182,212,0.1)', color: 'var(--color-text-secondary)', border: '1px solid rgba(6,182,212,0.3)' }}>
                <Info size={14} className="shrink-0 mt-0.5 text-cyan-500" />
                {SUPABASE_NOT_CONFIGURED_MESSAGE}
              </div>
            )}
            {children}
          </div>
        </Tilt3D>
      </motion.div>
    </div>
  )
}

export function AuthError({ message }: { message: string }) {
  if (!message) return null
  return (
    <div role="alert" data-testid="auth-error"
      className="flex items-center gap-2 p-3 rounded-xl mb-4 text-sm"
      style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.2)' }}>
      <AlertCircle size={16} className="shrink-0" />
      {message}
    </div>
  )
}

export function OAuthButtons({ onOAuth, disabled }: { onOAuth: (p: 'google' | 'github') => void; disabled?: boolean }) {
  const btn = 'flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-sm font-medium transition-all hover:-translate-y-0.5 disabled:opacity-50'
  const style = { background: 'var(--color-bg)', borderColor: 'var(--color-border)', color: 'var(--color-text-secondary)' }
  return (
    <div className="grid grid-cols-2 gap-3 mb-6">
      <button type="button" disabled={disabled} onClick={() => onOAuth('google')} className={btn} style={style}>
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" /><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" /><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" /><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" /></svg>
        Google
      </button>
      <button type="button" disabled={disabled} onClick={() => onOAuth('github')} className={btn} style={style}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z" /></svg>
        GitHub
      </button>
    </div>
  )
}

export function Divider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 mb-6">
      <div className="flex-1 h-px" style={{ background: 'var(--color-border)' }} />
      <span className="text-xs font-medium" style={{ color: 'var(--color-text-muted)' }}>{label}</span>
      <div className="flex-1 h-px" style={{ background: 'var(--color-border)' }} />
    </div>
  )
}
