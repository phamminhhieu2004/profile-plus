import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import React, { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import fs from 'node:fs'
import path from 'node:path'
import '../src/i18n'

// Configure React act() environment
;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true

// Controllable mock of ../src/lib/supabase so we can test BOTH unconfigured and configured modes
const { authMock, mockState } = vi.hoisted(() => ({
  authMock: {
    getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
    onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
    signInWithPassword: vi.fn(),
    signUp: vi.fn(),
    signInWithOAuth: vi.fn(),
    resetPasswordForEmail: vi.fn(),
    updateUser: vi.fn(),
    signOut: vi.fn().mockResolvedValue({}),
  },
  mockState: { configured: false },
}))

vi.mock('../src/lib/supabase', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/lib/supabase')>()
  return {
    ...actual,
    get isSupabaseConfigured() {
      return mockState.configured
    },
    supabase: { auth: authMock },
  }
})

import { parseSpotifyInput } from '../src/lib/spotify'
import { translateAuthError } from '../src/lib/supabase'
import { useAuthStore, mapSupabaseUser } from '../src/store/authStore'
import { useAppStore } from '../src/store/appStore'
import HomePage from '../src/pages/HomePage'
import EntertainmentPage from '../src/pages/EntertainmentPage'
import LoginPage from '../src/pages/LoginPage'
import RegisterPage from '../src/pages/RegisterPage'
import PortfolioPage from '../src/pages/PortfolioPage'
import CertificatesPage from '../src/pages/CertificatesPage'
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

function setInput(el: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
  act(() => {
    setter.call(el, value)
    el.dispatchEvent(new Event('input', { bubbles: true }))
    el.dispatchEvent(new Event('change', { bubbles: true }))
  })
}

// Polyfill IntersectionObserver & matchMedia & HTMLMediaElement.play for jsdom
beforeEach(() => {
  vi.clearAllMocks()
  mockState.configured = false
  useAuthStore.setState({ user: null, accessToken: null, initialized: true })

  ;(globalThis as any).IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  window.matchMedia =
    window.matchMedia ||
    ((() => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })) as any)
  HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined)
  HTMLMediaElement.prototype.pause = vi.fn()

  globalThis.fetch = vi.fn(async (input: any) => {
    const url = String(input)
    if (url.includes('geocoding-api.open-meteo.com')) {
      return {
        ok: true,
        json: async () => ({ results: [{ name: 'Tokyo', country: 'Nhật Bản', latitude: 35.68, longitude: 139.76 }] }),
      } as any
    }
    return {
      ok: true,
      json: async () => ({
        current: {
          temperature_2m: 24.4,
          apparent_temperature: 26.1,
          relative_humidity_2m: 68,
          wind_speed_10m: 11.7,
          weather_code: 1,
        },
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

describe('Typography, palette, and professional copy audit', () => {
  it('removes legacy red/orange/yellow brand hexes and informal slang across src/', () => {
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
    expect(useAppStore.getState().theme).toBe('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)

    useAppStore.getState().toggleTheme()
    expect(useAppStore.getState().theme).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)

    useAppStore.getState().toggleTheme()
    expect(useAppStore.getState().theme).toBe('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })

  it('renders HomePage with 3D cube, 3D tilt containers, and Giải trí nav link', () => {
    const view = mount(<Layout><HomePage /></Layout>, '/')
    expect(view.container.textContent).toContain('Giải trí')
    expect(view.container.querySelector('[data-testid="tech-cube-3d"]')).toBeTruthy()
    expect(view.container.querySelectorAll('[data-testid="tilt3d"]').length).toBeGreaterThanOrEqual(2)
    view.unmount()
  })

  it('wraps Portfolio and Certificates cards in 3D tilt containers', () => {
    const p = mount(<PortfolioPage />, '/portfolio')
    expect(p.container.querySelectorAll('[data-testid="tilt3d"]').length).toBeGreaterThanOrEqual(4)
    p.unmount()

    const c = mount(<CertificatesPage />, '/certificates')
    expect(c.container.querySelectorAll('[data-testid="tilt3d"]').length).toBe(3)
    c.unmount()
  })
})

describe('EntertainmentPage (Spotify + Live Clock + Weather)', () => {
  it('uses steady static cards without 3D tilt or hover jump on /entertainment for easy clicking', () => {
    const view = mount(<EntertainmentPage />, '/entertainment')
    expect(view.container.querySelector('[data-testid="tilt3d"]')).toBeNull()
    expect(view.container.querySelectorAll('.card-static').length).toBe(3)
    expect(view.container.querySelector('.card')).toBeNull()
    view.unmount()
  })

  it('does not render redundant floating background-music or mini weather widgets in Layout', () => {
    for (const route of ['/', '/entertainment']) {
      const view = mount(<Layout>{route === '/' ? <HomePage /> : <EntertainmentPage />}</Layout>, route)
      expect(view.container.querySelector('[aria-label="Close weather widget"]')).toBeNull()
      expect(view.container.querySelector('[aria-label="Bật nhạc nền"]')).toBeNull()
      expect(view.container.textContent).not.toContain('Phát nhạc nền')
      view.unmount()
    }
  })

  it('switches Spotify presets, rejects invalid URLs, and loads custom Spotify links', () => {
    expect(parseSpotifyInput('https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC?si=1')).toBe('track/4uLU6hMCjMI75M1A2tKUQC')
    expect(parseSpotifyInput('spotify:playlist:37i9dQZF1DX4g8Gs5nUhpp')).toBe('playlist/37i9dQZF1DX4g8Gs5nUhpp')
    expect(parseSpotifyInput('invalid')).toBeNull()

    const view = mount(<EntertainmentPage />, '/entertainment')
    const getIframe = () => view.container.querySelector('[data-testid="spotify-iframe"]') as HTMLIFrameElement
    expect(getIframe().src).toContain('37i9dQZF1DWWQRwui0ExPn')

    // Switch preset
    act(() => (view.container.querySelector('[data-testid="preset-vpop"]') as HTMLButtonElement).click())
    expect(getIframe().src).toContain('37i9dQZF1DX4g8Gs5nUhpp')

    // Invalid custom URL
    const input = view.container.querySelector('[data-testid="spotify-input"]') as HTMLInputElement
    const form = input.closest('form')!
    setInput(input, 'https://example.com/nope')
    act(() => { form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })) })
    expect(view.container.querySelector('[data-testid="spotify-error"]')).toBeTruthy()

    // Valid custom track URL
    setInput(input, 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC')
    act(() => { form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })) })
    expect(view.container.querySelector('[data-testid="spotify-error"]')).toBeNull()
    expect(getIframe().src).toContain('embed/track/4uLU6hMCjMI75M1A2tKUQC')
    view.unmount()
  })

  it('ticks the live clock every second, toggles 24H/12H, and shows world timezones', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-11T14:05:09Z'))
    const view = mount(<EntertainmentPage />, '/entertainment')

    const timeEl = view.container.querySelector('[data-testid="live-time"]')!
    const before = timeEl.textContent
    act(() => { vi.advanceTimersByTime(2000) })
    expect(timeEl.textContent).not.toBe(before)

    const toggle = view.container.querySelector('[data-testid="clock-toggle-format"]') as HTMLButtonElement
    expect(toggle.textContent).toBe('24H')
    act(() => toggle.click())
    expect(toggle.textContent).toBe('12H')

    for (const city of ['Hà Nội', 'Tokyo', 'London', 'New York']) {
      expect(view.container.textContent).toContain(city)
    }
    view.unmount()
  })

  it('loads real-time weather, switches quick cities, and searches a city', async () => {
    const view = mount(<EntertainmentPage />, '/entertainment')
    await act(async () => { await Promise.resolve() })

    expect(view.container.querySelector('[data-testid="weather-city"]')?.textContent).toBe('Thái Nguyên')
    expect(view.container.querySelector('[data-testid="weather-temp"]')?.textContent).toBe('24°C')

    // Quick city button
    await act(async () => {
      ;(view.container.querySelector('[data-testid="city-Hà Nội"]') as HTMLButtonElement).click()
    })
    expect(view.container.querySelector('[data-testid="weather-city"]')?.textContent).toBe('Hà Nội')

    // Search custom city
    const search = view.container.querySelector('[data-testid="weather-search"]') as HTMLInputElement
    setInput(search, 'Tokyo')
    await act(async () => {
      search.closest('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })
    expect(view.container.querySelector('[data-testid="weather-city"]')?.textContent).toBe('Tokyo, Nhật Bản')
    view.unmount()
  })
})

describe('Supabase Auth (Login, Register, Store)', () => {
  it('shows setup notice when Supabase env vars are missing and fails gracefully', async () => {
    mockState.configured = false
    const view = mount(<LoginPage />, '/login')
    expect(view.container.querySelector('[data-testid="supabase-missing"]')).toBeTruthy()

    setInput(view.container.querySelector('#login-email') as HTMLInputElement, 'a@b.com')
    setInput(view.container.querySelector('#login-password') as HTMLInputElement, 'Password1')
    await act(async () => {
      view.container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })
    expect(view.container.querySelector('[data-testid="auth-error"]')?.textContent).toContain('VITE_SUPABASE_URL')
    view.unmount()
  })

  it('signs in with Supabase, maps ADMIN & USER roles, and signs out', async () => {
    mockState.configured = true
    expect(translateAuthError('Invalid login credentials')).toBe('Email hoặc mật khẩu không chính xác')

    const adminSupaUser: any = {
      id: 'u-admin',
      email: 'phamminhhieu18022004@gmail.com',
      user_metadata: { full_name: 'Phạm Minh Hiếu' },
      app_metadata: {},
      identities: [{ provider: 'email' }],
    }
    expect(mapSupabaseUser(adminSupaUser).role).toBe('ADMIN')
    expect(mapSupabaseUser({ ...adminSupaUser, email: 'member@example.com' }).role).toBe('USER')

    authMock.signInWithPassword.mockResolvedValueOnce({
      data: { user: adminSupaUser, session: { access_token: 'tok-123', user: adminSupaUser } },
      error: null,
    })

    const view = mount(<LoginPage />, '/login')
    expect(view.container.querySelector('[data-testid="supabase-missing"]')).toBeNull()
    setInput(view.container.querySelector('#login-email') as HTMLInputElement, 'phamminhhieu18022004@gmail.com')
    setInput(view.container.querySelector('#login-password') as HTMLInputElement, 'StrongPass1')
    await act(async () => {
      view.container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })

    expect(authMock.signInWithPassword).toHaveBeenCalledWith({
      email: 'phamminhhieu18022004@gmail.com',
      password: 'StrongPass1',
    })
    expect(useAuthStore.getState().user).toMatchObject({ id: 'u-admin', role: 'ADMIN', name: 'Phạm Minh Hiếu' })
    expect(useAuthStore.getState().accessToken).toBe('tok-123')

    await act(async () => { await useAuthStore.getState().logout() })
    expect(authMock.signOut).toHaveBeenCalled()
    expect(useAuthStore.getState().user).toBeNull()
    view.unmount()
  })

  it('validates password strength on RegisterPage and handles Supabase email confirmation', async () => {
    mockState.configured = true
    const view = mount(<RegisterPage />, '/register')

    setInput(view.container.querySelector('#reg-name') as HTMLInputElement, 'Test User')
    setInput(view.container.querySelector('#reg-email') as HTMLInputElement, 'new@example.com')
    setInput(view.container.querySelector('#reg-password') as HTMLInputElement, 'weak')
    expect(view.container.querySelector('[data-testid="password-rules"]')).toBeTruthy()

    await act(async () => {
      view.container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })
    expect(view.container.querySelector('[data-testid="auth-error"]')?.textContent).toContain('Mật khẩu chưa đáp ứng đủ yêu cầu')
    expect(authMock.signUp).not.toHaveBeenCalled()

    // Now provide a strong password; Supabase returns user without session (confirmation required)
    authMock.signUp.mockResolvedValueOnce({
      data: {
        user: { id: 'u-new', email: 'new@example.com', identities: [{ provider: 'email' }], user_metadata: { name: 'Test User' } },
        session: null,
      },
      error: null,
    })
    setInput(view.container.querySelector('#reg-password') as HTMLInputElement, 'StrongPass1')
    await act(async () => {
      view.container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })
    expect(authMock.signUp).toHaveBeenCalled()
    expect(view.container.querySelector('[data-testid="confirm-email"]')?.textContent).toContain('new@example.com')
    view.unmount()
  })
})
