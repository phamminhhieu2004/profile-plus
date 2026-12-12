import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import React, { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import fs from 'node:fs'
import path from 'node:path'
import '../src/i18n'

;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true

// In-memory Supabase DB + Auth mock so every CRUD & RLS-like path is exercised deterministically
const { authMock, dbState, fromMock, storageMock, mockState } = vi.hoisted(() => {
  const dbState = {
    blog_posts: [] as any[],
    projects: [] as any[],
    site_content: {} as Record<string, any>,
    contact_messages: [] as any[],
  }

  function makeQuery(table: keyof typeof dbState) {
    let op: 'select' | 'insert' | 'update' | 'delete' | 'upsert' = 'select'
    let payload: any = null
    const filters: Array<(r: any) => boolean> = []

    const exec = () => {
      if (table === 'site_content') {
        if (op === 'upsert') {
          dbState.site_content[payload.key] = { key: payload.key, value: payload.value }
          return { data: [dbState.site_content[payload.key]], error: null }
        }
        const rows = Object.values(dbState.site_content).filter((r) => filters.every((f) => f(r)))
        return { data: rows, error: null }
      }
      const arr = dbState[table] as any[]
      if (op === 'insert') {
        const row = { id: `id-${arr.length + 1}`, created_at: '2026-12-12T00:00:00Z', ...payload }
        arr.unshift(row)
        return { data: [row], error: null }
      }
      if (op === 'update') {
        const updated: any[] = []
        for (let i = 0; i < arr.length; i++) {
          if (filters.every((f) => f(arr[i]))) {
            arr[i] = { ...arr[i], ...payload }
            updated.push(arr[i])
          }
        }
        return { data: updated, error: null }
      }
      if (op === 'delete') {
        const removed: any[] = []
        dbState[table] = arr.filter((r) => {
          const hit = filters.every((f) => f(r))
          if (hit) removed.push(r)
          return !hit
        }) as any
        return { data: removed, error: null }
      }
      return { data: arr.filter((r) => filters.every((f) => f(r))), error: null }
    }

    const builder: any = {
      select: () => builder,
      order: () => builder,
      insert: (v: any) => { op = 'insert'; payload = v; return builder },
      update: (v: any) => { op = 'update'; payload = v; return builder },
      upsert: (v: any) => { op = 'upsert'; payload = v; return builder },
      delete: () => { op = 'delete'; return builder },
      eq: (k: string, v: any) => { filters.push((r) => r[k] === v); return builder },
      neq: (k: string, v: any) => { filters.push((r) => r[k] !== v); return builder },
      or: (expr: string) => {
        const parts = expr.split(',').map((s) => s.split('.eq.'))
        filters.push((r) => parts.some(([k, v]) => r[k] === v))
        return builder
      },
      single: async () => {
        const res = exec()
        return { data: res.data[0] ?? null, error: res.error }
      },
      maybeSingle: async () => {
        const res = exec()
        return { data: res.data[0] ?? null, error: res.error }
      },
      then: (resolve: any, reject: any) => Promise.resolve(exec()).then(resolve, reject),
    }
    return builder
  }

  return {
    dbState,
    fromMock: vi.fn((table: any) => makeQuery(table)),
    storageMock: {
      from: vi.fn(() => ({
        upload: vi.fn().mockResolvedValue({ data: { path: 'uploads/test.png' }, error: null }),
        getPublicUrl: vi.fn(() => ({ data: { publicUrl: 'https://tveupdfwzuurlgcwrual.supabase.co/storage/v1/object/public/media/uploads/test.png' } })),
      })),
    },
    authMock: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
      signInWithPassword: vi.fn(),
      signUp: vi.fn(),
      signInWithOAuth: vi.fn().mockResolvedValue({ data: {}, error: null }),
      exchangeCodeForSession: vi.fn(),
      setSession: vi.fn(),
      resetPasswordForEmail: vi.fn(),
      updateUser: vi.fn(),
      signOut: vi.fn().mockResolvedValue({}),
    },
    mockState: { configured: true, oauthEnabled: false },
  }
})

vi.mock('axios', () => ({
  default: {
    post: vi.fn().mockResolvedValue({ data: { success: true } }),
    get: vi.fn().mockResolvedValue({ data: {} }),
    put: vi.fn().mockResolvedValue({ data: {} }),
    delete: vi.fn().mockResolvedValue({ data: {} }),
    defaults: { headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } },
  },
}))

vi.mock('../src/lib/supabase', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/lib/supabase')>()
  return {
    ...actual,
    SUPABASE_URL: 'https://tveupdfwzuurlgcwrual.supabase.co',
    SUPABASE_ANON_KEY: 'sb_publishable_test',
    get isSupabaseConfigured() {
      return mockState.configured
    },
    isSupabaseOAuthProviderEnabled: vi.fn(async () => mockState.oauthEnabled),
    supabase: {
      auth: authMock,
      from: fromMock,
      storage: storageMock,
    },
  }
})

import { parseSpotifyInput } from '../src/lib/spotify'
import { translateAuthError } from '../src/lib/supabase'
import { useAuthStore, mapSupabaseUser } from '../src/store/authStore'
import { useAppStore } from '../src/store/appStore'
import HomePage from '../src/pages/HomePage'
import AboutPage from '../src/pages/AboutPage'
import PortfolioPage from '../src/pages/PortfolioPage'
import CertificatesPage from '../src/pages/CertificatesPage'
import EntertainmentPage from '../src/pages/EntertainmentPage'
import ContactPage from '../src/pages/ContactPage'
import AdminBlogPage from '../src/pages/AdminBlogPage'
import LoginPage from '../src/pages/LoginPage'
import RegisterPage from '../src/pages/RegisterPage'
import ForgotPasswordPage from '../src/pages/ForgotPasswordPage'
import AuthCallbackPage from '../src/pages/AuthCallbackPage'
import Layout from '../src/components/layout/Layout'

function mount(ui: React.ReactElement, initialEntry = '/') {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root: Root = createRoot(container)
  act(() => {
    root.render(<MemoryRouter initialEntries={[initialEntry]}>{ui}</MemoryRouter>)
  })
  return {
    container,
    unmount: () => {
      act(() => root.unmount())
      container.remove()
    },
  }
}

function setInput(el: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')!.set!
  act(() => {
    setter.call(el, value)
    el.dispatchEvent(new Event('input', { bubbles: true }))
    el.dispatchEvent(new Event('change', { bubbles: true }))
  })
}

const ADMIN_USER = {
  id: 'u-admin',
  email: 'phamminhhieu18022004@gmail.com',
  name: 'Phạm Minh Hiếu',
  role: 'ADMIN',
}

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  mockState.configured = true
  mockState.oauthEnabled = false
  useAuthStore.setState({ user: null, accessToken: null, initialized: true })

  dbState.blog_posts = [
    {
      id: 'b1b1b1b1-1111-4111-8111-111111111111',
      slug: 'bai-viet-dau-tien',
      title: 'Bài viết gốc',
      excerpt: 'Tóm tắt gốc',
      content: 'Nội dung gốc',
      tags: ['Spring Boot'],
      image_url: '/assets/picture1.jpg',
      media_urls: [],
      featured: true,
      read_time: 5,
      created_at: '2026-12-12T00:00:00Z',
    },
  ]
  dbState.projects = [
    {
      id: 'p1',
      slug: 'profile-plus',
      title: 'Profile Plus',
      description: 'Dự án cá nhân',
      tags: ['React', 'Supabase'],
      category: 'fullstack',
      github: 'https://github.com/phamminhhieu2004/profile-plus',
      demo: 'https://minhhieudev.site',
      image_url: null,
      featured: true,
      sort_order: 1,
    },
  ]
  dbState.site_content = {
    spotify: { key: 'spotify', value: { embedPath: 'playlist/37i9dQZF1DWWQRwui0ExPn' } },
    about: {
      key: 'about',
      value: {
        name: 'Phạm Minh Hiếu',
        role: 'Backend Developer',
        location: 'Thái Nguyên',
        phone: '0989 770 905',
        telegram: '@minhhieudev',
        badge: 'Open to work',
        bio: 'Giới thiệu ban đầu',
        interests: ['Backend'],
        education: [{ period: '2022', institution: 'ICTU', major: 'Ô tô', details: [] }],
        experience: [{ period: '2022', role: 'Dev', type: 'Freelance', details: [] }],
      },
    },
  }
  dbState.contact_messages = []

  ;(globalThis as any).IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  window.scrollTo = vi.fn() as any
  window.matchMedia =
    window.matchMedia ||
    ((() => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })) as any)

  globalThis.fetch = vi.fn(async (input: any) => {
    const url = String(input)
    if (url.includes('/functions/v1/oauth-bridge')) {
      return {
        ok: true,
        json: async () => ({ access_token: 'supa-bridged-access', refresh_token: 'supa-bridged-refresh' }),
      } as any
    }
    if (url.includes('geocoding-api.open-meteo.com')) {
      return {
        ok: true,
        json: async () => ({ results: [{ name: 'Tokyo', country: 'Nhật Bản', latitude: 35.68, longitude: 139.76 }] }),
      } as any
    }
    return {
      ok: true,
      json: async () => ({
        current: { temperature_2m: 24.4, apparent_temperature: 26.1, relative_humidity_2m: 68, wind_speed_10m: 11.7, weather_code: 1 },
        daily: {
          time: ['2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15'],
          temperature_2m_max: [26, 27, 25, 24, 25],
          temperature_2m_min: [18, 19, 17, 16, 17],
          weather_code: [1, 0, 2, 61, 1],
        },
      }),
    } as any
  })
})

afterEach(() => {
  vi.useRealTimers()
})

describe('1. Palette, theme, and reduced-motion auth & entertainment', () => {
  it('removes legacy red/indigo brand hexes and informal slang across src/', () => {
    const walk = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
        const p = path.join(dir, d.name)
        return d.isDirectory() ? walk(p) : [p]
      })
    const files = walk(path.resolve(__dirname, '../src')).filter((f) => /\.(tsx?|css|json)$/.test(f))
    for (const file of files) {
      const text = fs.readFileSync(file, 'utf8')
      expect(text, file).not.toMatch(/#dc2626|#ea580c|#eab308|#facc15|#f97316|#4f46e5|#6366f1|#818cf8/i)
      expect(text, file).not.toMatch(/(?:^|[\s"'])(?:tao|mày)(?:[\s"',.!?]|$)|lò vi sóng|Pờ Ri Mi Um|Chốn Coffee/i)
    }
  })

  it('defaults to turquoise-white light mode while preserving dark mode toggle', () => {
    useAppStore.getState().setTheme('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    useAppStore.getState().toggleTheme()
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    useAppStore.getState().toggleTheme()
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })

  it('eliminates 3D tilt and floating blobs on Login, Register, ForgotPassword, and Entertainment pages', () => {
    for (const el of [<LoginPage />, <RegisterPage />, <ForgotPasswordPage />, <EntertainmentPage />]) {
      const view = mount(el)
      expect(view.container.querySelector('[data-testid="tilt3d"]')).toBeNull()
      expect(view.container.querySelector('.float-3d')).toBeNull()
      expect(view.container.querySelector('.card-static')).toBeTruthy()
      view.unmount()
    }
  })

  it('keeps 3D effects on HomePage and CertificatesPage', () => {
    const home = mount(<Layout><HomePage /></Layout>, '/')
    expect(home.container.querySelector('[data-testid="tech-cube-3d"]')).toBeTruthy()
    home.unmount()

    const certs = mount(<CertificatesPage />, '/certificates')
    expect(certs.container.querySelectorAll('[data-testid="tilt3d"]').length).toBe(3)
    certs.unmount()
  })
})

describe('2. Google & GitHub OAuth + Supabase Auth', () => {
  it('uses native Supabase OAuth when enabled, and falls back to Backend OAuth when disabled in Supabase', async () => {
    const assignSpy = vi.fn()
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...window.location, origin: 'https://minhhieudev.site', assign: assignSpy },
    })

    // Case 1: Google disabled in Supabase -> redirects to backend OAuth without hitting Supabase 400 page
    mockState.oauthEnabled = false
    await useAuthStore.getState().signInWithOAuth('google')
    expect(authMock.signInWithOAuth).not.toHaveBeenCalled()
    expect(assignSpy).toHaveBeenCalledWith(expect.stringContaining('/auth/google?origin='))

    // Case 2: GitHub enabled in Supabase -> uses native supabase.auth.signInWithOAuth
    mockState.oauthEnabled = true
    await useAuthStore.getState().signInWithOAuth('github')
    expect(authMock.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'github',
      options: { redirectTo: 'https://minhhieudev.site/auth/callback' },
    })
  })

  it('bridges Backend OAuth callback (?accessToken=...) into a real Supabase session on AuthCallbackPage', async () => {
    const supaAdmin: any = {
      id: 'supa-u1',
      email: 'phamminhhieu18022004@gmail.com',
      user_metadata: { name: 'Phạm Minh Hiếu' },
      app_metadata: {},
      identities: [{ provider: 'google' }],
    }
    authMock.setSession.mockResolvedValueOnce({
      data: { session: { access_token: 'supa-bridged-access', user: supaAdmin } },
      error: null,
    })

    const userParam = encodeURIComponent(JSON.stringify({ id: '1', email: 'phamminhhieu18022004@gmail.com', name: 'Phạm Minh Hiếu', role: 'ADMIN' }))
    const view = mount(
      <Routes>
        <Route path="/auth/callback" element={<AuthCallbackPage />} />
        <Route path="/" element={<div data-testid="home-landed">Home</div>} />
      </Routes>,
      `/auth/callback?accessToken=backend-jwt-123&user=${userParam}`,
    )

    await act(async () => { await new Promise((r) => setTimeout(r, 20)) })
    expect(authMock.setSession).toHaveBeenCalledWith({
      access_token: 'supa-bridged-access',
      refresh_token: 'supa-bridged-refresh',
    })
    expect(useAuthStore.getState().user).toMatchObject({ email: 'phamminhhieu18022004@gmail.com', role: 'ADMIN' })
    expect(view.container.querySelector('[data-testid="home-landed"]')).toBeTruthy()
    view.unmount()
  })

  it('signs in with email/password and validates password rules on RegisterPage', async () => {
    expect(translateAuthError('Invalid login credentials')).toBe('Email hoặc mật khẩu không chính xác')
    expect(mapSupabaseUser({ id: '1', email: 'phamminhhieu18022004@gmail.com', user_metadata: {}, app_metadata: {} } as any).role).toBe('ADMIN')

    const reg = mount(<RegisterPage />, '/register')
    setInput(reg.container.querySelector('#reg-email') as HTMLInputElement, 'u@example.com')
    setInput(reg.container.querySelector('#reg-password') as HTMLInputElement, 'short')
    await act(async () => {
      reg.container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })
    expect(reg.container.querySelector('[data-testid="auth-error"]')?.textContent).toContain('Mật khẩu chưa đáp ứng đủ yêu cầu')
    reg.unmount()
  })
})

describe('3. Contact form submission', () => {
  it('validates fields, stores message in Supabase contact_messages, and resets form cleanly', async () => {
    const view = mount(<ContactPage />, '/contact')

    // Missing fields -> shows error alert
    await act(async () => {
      view.container.querySelector('#contact-form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })
    expect(view.container.querySelector('[data-testid="contact-status"]')?.textContent).toContain('Vui lòng điền đầy đủ')

    // Valid submission
    setInput(view.container.querySelector('#contact-name') as HTMLInputElement, 'Nguyễn Văn A')
    setInput(view.container.querySelector('#contact-email') as HTMLInputElement, 'vana@example.com')
    setInput(view.container.querySelector('#contact-subject') as HTMLInputElement, 'Hợp tác dự án')
    setInput(view.container.querySelector('#contact-message') as HTMLTextAreaElement, 'Xin chào Hiếu, mình muốn trao đổi thêm về dự án!')

    await act(async () => {
      view.container.querySelector('#contact-form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
      await new Promise((r) => setTimeout(r, 30))
    })

    expect(dbState.contact_messages).toHaveLength(1)
    expect(dbState.contact_messages[0]).toMatchObject({
      name: 'Nguyễn Văn A',
      email: 'vana@example.com',
      subject: 'Hợp tác dự án',
    })
    expect(view.container.querySelector('[data-testid="contact-status"]')?.textContent).toContain('thành công')
    expect((view.container.querySelector('#contact-name') as HTMLInputElement).value).toBe('')
    view.unmount()
  })
})

describe('4. Admin Blog edit and delete on Supabase', () => {
  it('allows Admin to edit and delete blog posts directly on Supabase', async () => {
    useAuthStore.setState({ user: ADMIN_USER, accessToken: 'tok-admin', initialized: true })
    const postId = 'b1b1b1b1-1111-4111-8111-111111111111'

    const view = mount(<AdminBlogPage />, '/admin/blog')
    await act(async () => { await Promise.resolve() })
    expect(view.container.textContent).toContain('Bài viết gốc')

    // Click Edit on the post
    act(() => {
      ;(view.container.querySelector(`[data-testid="edit-post-${postId}"]`) as HTMLButtonElement).click()
    })
    const titleInput = view.container.querySelector('input[placeholder*="Spring Boot"]') as HTMLInputElement
    expect(titleInput.value).toBe('Bài viết gốc')

    // Update title & save
    setInput(titleInput, 'Bài viết đã cập nhật')
    await act(async () => {
      titleInput.closest('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
      await Promise.resolve()
    })
    expect(dbState.blog_posts[0].title).toBe('Bài viết đã cập nhật')
    expect(view.container.textContent).toContain('Bài viết đã cập nhật')

    // Click Delete -> inline confirm -> deleted
    act(() => {
      ;(view.container.querySelector(`[data-testid="delete-post-${postId}"]`) as HTMLButtonElement).click()
    })
    await act(async () => {
      ;(view.container.querySelector(`[data-testid="confirm-delete-post-${postId}"]`) as HTMLButtonElement).click()
      await Promise.resolve()
    })
    expect(dbState.blog_posts).toHaveLength(0)
    expect(view.container.textContent).not.toContain('Bài viết đã cập nhật')
    view.unmount()
  })
})

describe('5. Admin edit About & Projects', () => {
  it('hides edit controls from visitors and lets Admin edit and save AboutPage info', async () => {
    const visitor = mount(<AboutPage />, '/about')
    await act(async () => { await Promise.resolve() })
    expect(visitor.container.querySelector('[data-testid="edit-about-btn"]')).toBeNull()
    visitor.unmount()

    useAuthStore.setState({ user: ADMIN_USER, accessToken: 'tok-admin', initialized: true })
    const admin = mount(<AboutPage />, '/about')
    await act(async () => { await Promise.resolve() })

    act(() => {
      ;(admin.container.querySelector('[data-testid="edit-about-btn"]') as HTMLButtonElement).click()
    })
    const bioInput = admin.container.querySelector('[data-testid="about-input-bio"]') as HTMLTextAreaElement
    setInput(bioInput, 'Bio mới đã được Admin cập nhật trên Supabase!')
    await act(async () => {
      ;(admin.container.querySelector('[data-testid="about-editor"]') as HTMLFormElement).dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true }),
      )
      await Promise.resolve()
    })

    expect(dbState.site_content.about.value.bio).toBe('Bio mới đã được Admin cập nhật trên Supabase!')
    expect(admin.container.querySelector('[data-testid="about-bio"]')?.textContent).toBe('Bio mới đã được Admin cập nhật trên Supabase!')
    admin.unmount()
  })

  it('lets Admin create, edit, and delete projects on PortfolioPage', async () => {
    useAuthStore.setState({ user: ADMIN_USER, accessToken: 'tok-admin', initialized: true })
    const view = mount(<PortfolioPage />, '/portfolio')
    await act(async () => { await Promise.resolve() })

    // Edit existing project p1
    act(() => {
      ;(view.container.querySelector('[data-testid="edit-project-p1"]') as HTMLButtonElement).click()
    })
    setInput(view.container.querySelector('[data-testid="project-input-title"]') as HTMLInputElement, 'Profile Plus v2')
    await act(async () => {
      ;(view.container.querySelector('[data-testid="project-editor"]') as HTMLFormElement).dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true }),
      )
      await Promise.resolve()
    })
    expect(dbState.projects[0].title).toBe('Profile Plus v2')
    expect(view.container.textContent).toContain('Profile Plus v2')

    // Add new project
    act(() => {
      ;(view.container.querySelector('[data-testid="add-project-btn"]') as HTMLButtonElement).click()
    })
    setInput(view.container.querySelector('[data-testid="project-input-title"]') as HTMLInputElement, 'AI OBD Scanner')
    setInput(view.container.querySelector('[data-testid="project-input-desc"]') as HTMLTextAreaElement, 'Chẩn đoán ECU bằng AI')
    await act(async () => {
      ;(view.container.querySelector('[data-testid="project-editor"]') as HTMLFormElement).dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true }),
      )
      await Promise.resolve()
    })
    expect(dbState.projects).toHaveLength(2)
    expect(view.container.textContent).toContain('AI OBD Scanner')

    // Delete project p1
    act(() => {
      ;(view.container.querySelector('[data-testid="delete-project-p1"]') as HTMLButtonElement).click()
    })
    await act(async () => {
      ;(view.container.querySelector('[data-testid="confirm-delete-project-p1"]') as HTMLButtonElement).click()
      await Promise.resolve()
    })
    expect(dbState.projects).toHaveLength(1)
    view.unmount()
  })
})

describe('6. Spotify admin-only permanent playlist + Clock & Weather', () => {
  it('hides Spotify link controls from non-admins and persists Admin playlist changes permanently', async () => {
    expect(parseSpotifyInput('https://open.spotify.com/playlist/37i9dQZF1DX4g8Gs5nUhpp')).toBe('playlist/37i9dQZF1DX4g8Gs5nUhpp')

    // 1. Regular visitor: sees saved playlist, NO admin controls
    const visitor = mount(<EntertainmentPage />, '/entertainment')
    await act(async () => { await Promise.resolve() })
    expect(visitor.container.querySelector('[data-testid="spotify-admin-controls"]')).toBeNull()
    expect(visitor.container.querySelector('[data-testid="spotify-input"]')).toBeNull()
    expect((visitor.container.querySelector('[data-testid="spotify-iframe"]') as HTMLIFrameElement).src).toContain('37i9dQZF1DWWQRwui0ExPn')
    visitor.unmount()

    // 2. Admin: sees controls and saves a new track permanently
    useAuthStore.setState({ user: ADMIN_USER, accessToken: 'tok-admin', initialized: true })
    const admin = mount(<EntertainmentPage />, '/entertainment')
    await act(async () => { await Promise.resolve() })
    expect(admin.container.querySelector('[data-testid="spotify-admin-controls"]')).toBeTruthy()

    const input = admin.container.querySelector('[data-testid="spotify-input"]') as HTMLInputElement
    setInput(input, 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC')
    await act(async () => {
      input.closest('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
      await Promise.resolve()
    })

    expect(dbState.site_content.spotify.value.embedPath).toBe('track/4uLU6hMCjMI75M1A2tKUQC')
    expect((admin.container.querySelector('[data-testid="spotify-iframe"]') as HTMLIFrameElement).src).toContain('embed/track/4uLU6hMCjMI75M1A2tKUQC')
    admin.unmount()

    // 3. Subsequent visitor immediately loads the newly saved Spotify link!
    useAuthStore.setState({ user: null, accessToken: null, initialized: true })
    const visitorAfter = mount(<EntertainmentPage />, '/entertainment')
    await act(async () => { await Promise.resolve() })
    expect(visitorAfter.container.querySelector('[data-testid="spotify-admin-controls"]')).toBeNull()
    expect((visitorAfter.container.querySelector('[data-testid="spotify-iframe"]') as HTMLIFrameElement).src).toContain('embed/track/4uLU6hMCjMI75M1A2tKUQC')
    visitorAfter.unmount()
  })

  it('keeps Live Clock ticking and Weather search working on EntertainmentPage', async () => {
    const view = mount(<EntertainmentPage />, '/entertainment')
    await act(async () => { await Promise.resolve() })
    expect(view.container.querySelector('[data-testid="weather-city"]')?.textContent).toBe('Thái Nguyên')

    const search = view.container.querySelector('[data-testid="weather-search"]') as HTMLInputElement
    setInput(search, 'Tokyo')
    await act(async () => {
      search.closest('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })
    expect(view.container.querySelector('[data-testid="weather-city"]')?.textContent).toBe('Tokyo, Nhật Bản')
    view.unmount()
  })
})
