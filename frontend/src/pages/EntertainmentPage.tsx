import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Music2, Cloud, Clock, MapPin, Droplets, Wind, Thermometer, Search, LocateFixed, Loader2, Sparkles, Link2, Sun, CloudRain, CloudSnow, CloudLightning, CloudSun, Shield, Save,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { inputStyle, parseSpotifyInput } from '../lib/spotify'
import { useAuthStore } from '../store/authStore'
import { DEFAULT_SPOTIFY_EMBED, getSpotifyEmbedPath, saveSpotifyEmbedPath } from '../lib/contentApi'

// ─── Spotify ────────────────────────────────────────────────────────────────

interface Preset {
  id: string
  label: string
  embedPath: string
}

const SPOTIFY_PRESETS: Preset[] = [
  { id: 'lofi', label: 'Lo-Fi Beats', embedPath: 'playlist/37i9dQZF1DWWQRwui0ExPn' },
  { id: 'coding', label: 'Deep Focus', embedPath: 'playlist/37i9dQZF1DWZeKCadgRdKQ' },
  { id: 'vpop', label: 'V-Pop Không Thể Thiếu', embedPath: 'playlist/37i9dQZF1DX4g8Gs5nUhpp' },
  { id: 'jazz', label: 'Coffee Table Jazz', embedPath: 'playlist/37i9dQZF1DWVqfgj8NZEp1' },
  { id: 'synth', label: 'Night Rider', embedPath: 'playlist/37i9dQZF1DX6GJXiuZRisr' },
]

function SpotifySection() {
  const { user } = useAuthStore()
  const isAdmin = user?.role === 'ADMIN' || user?.email === 'phamminhhieu18022004@gmail.com'

  const [embedPath, setEmbedPath] = useState(DEFAULT_SPOTIFY_EMBED)
  const [custom, setCustom] = useState('')
  const [customErr, setCustomErr] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    getSpotifyEmbedPath()
      .then((saved) => {
        if (active && saved) setEmbedPath(saved)
      })
      .catch(() => {})
    return () => { active = false }
  }, [])

  const persistSpotifyPath = async (nextPath: string) => {
    setSaving(true)
    setCustomErr('')
    try {
      await saveSpotifyEmbedPath(nextPath)
      setEmbedPath(nextPath)
      toast.success('Đã lưu playlist Spotify vĩnh viễn!')
    } catch (err) {
      const msg = (err as Error).message || 'Không thể lưu playlist Spotify'
      setCustomErr(msg)
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  const applyCustom = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isAdmin) return
    const parsed = parseSpotifyInput(custom)
    if (!parsed) {
      setCustomErr('Link không hợp lệ. Hãy dán link từ open.spotify.com (bài hát, album hoặc playlist).')
      return
    }
    await persistSpotifyPath(parsed)
    setCustom('')
  }

  const height = embedPath.startsWith('track/') ? 152 : 352

  return (
    <section data-testid="spotify-section" className="card-static p-6 sm:p-7 h-full flex flex-col">
      <div className="flex items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white" style={{ background: 'linear-gradient(135deg, #0d9488, #14b8a6)' }}>
            <Music2 size={20} />
          </div>
          <div>
            <h2 className="text-lg font-bold" style={{ color: 'var(--color-text-primary)' }}>Nghe nhạc Spotify</h2>
            <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
              {isAdmin ? 'Chế độ Admin: Đổi playlist và lưu vĩnh viễn cho mọi người' : 'Thưởng thức âm nhạc trực tuyến'}
            </p>
          </div>
        </div>
        {isAdmin && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold text-white"
            style={{ background: 'linear-gradient(135deg, #0d9488, #14b8a6)' }}>
            <Shield size={11} /> ADMIN
          </span>
        )}
      </div>

      {isAdmin && (
        <div data-testid="spotify-admin-controls" className="mb-4 p-3.5 rounded-xl border" style={{ background: 'var(--color-bg)', borderColor: 'var(--color-border)' }}>
          <div className="flex flex-wrap gap-2 mb-3" role="tablist" aria-label="Spotify playlists">
            {SPOTIFY_PRESETS.map((p) => {
              const active = embedPath === p.embedPath
              return (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  disabled={saving}
                  aria-selected={active}
                  data-testid={`preset-${p.id}`}
                  onClick={() => persistSpotifyPath(p.embedPath)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${active ? 'text-white shadow-sm' : 'hover:border-teal-500'}`}
                  style={active
                    ? { background: 'linear-gradient(135deg, #0d9488, #14b8a6)' }
                    : { background: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text-secondary)' }}
                >
                  {p.label}
                </button>
              )
            })}
          </div>

          <form onSubmit={applyCustom} className="flex gap-2">
            <div className="relative flex-1">
              <Link2 size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-muted)' }} />
              <input
                type="text"
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
                placeholder="Dán link Spotify mới để lưu vĩnh viễn..."
                aria-label="Link Spotify"
                data-testid="spotify-input"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl text-xs outline-none transition-colors focus:!border-teal-500"
                style={{ ...inputStyle, background: 'var(--color-surface)' }}
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              data-testid="spotify-apply"
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer"
              style={{ background: 'linear-gradient(135deg, #0d9488, #14b8a6)' }}
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              <span>Lưu vĩnh viễn</span>
            </button>
          </form>
          {customErr && <p role="alert" data-testid="spotify-error" className="text-xs mt-2" style={{ color: '#ef4444' }}>{customErr}</p>}
        </div>
      )}

      <div className="rounded-xl overflow-hidden mt-auto" style={{ border: '1px solid var(--color-border)' }}>
        <iframe
          key={embedPath}
          data-testid="spotify-iframe"
          title="Spotify Player"
          src={`https://open.spotify.com/embed/${embedPath}?utm_source=generator&theme=0`}
          width="100%"
          height={height}
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
          style={{ border: 0, display: 'block' }}
        />
      </div>
    </section>
  )
}

// ─── Live Clock ─────────────────────────────────────────────────────────────

const WORLD_ZONES = [
  { city: 'Hà Nội', tz: 'Asia/Ho_Chi_Minh' },
  { city: 'Tokyo', tz: 'Asia/Tokyo' },
  { city: 'London', tz: 'Europe/London' },
  { city: 'New York', tz: 'America/New_York' },
]

function LiveClockSection() {
  const [now, setNow] = useState(() => new Date())
  const [is24h, setIs24h] = useState(true)

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  const sec = now.getSeconds()
  const min = now.getMinutes()
  const hr = now.getHours()
  const secDeg = sec * 6
  const minDeg = min * 6 + sec * 0.1
  const hrDeg = (hr % 12) * 30 + min * 0.5

  const timeStr = useMemo(
    () =>
      now.toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: !is24h,
      }),
    [now, is24h],
  )
  const dateStr = useMemo(
    () =>
      now.toLocaleDateString('vi-VN', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      }),
    [now],
  )

  return (
    <section data-testid="clock-section" className="card-static p-6 sm:p-7 h-full flex flex-col">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white" style={{ background: 'linear-gradient(135deg, #0d9488, #14b8a6)' }}>
            <Clock size={20} />
          </div>
          <div>
            <h2 className="text-lg font-bold" style={{ color: 'var(--color-text-primary)' }}>Đồng hồ trực tiếp</h2>
            <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>Cập nhật theo thời gian thực</p>
          </div>
        </div>
        <button
          type="button"
          data-testid="clock-toggle-format"
          onClick={() => setIs24h((v) => !v)}
          className="px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors hover:border-teal-500 cursor-pointer"
          style={{ background: 'var(--color-bg)', borderColor: 'var(--color-border)', color: 'var(--color-text-secondary)' }}
        >
          {is24h ? '24H' : '12H'}
        </button>
      </div>

      <div className="flex flex-col items-center my-2">
        <svg viewBox="0 0 160 160" className="w-40 h-40 mb-4" aria-hidden>
          <defs>
            <linearGradient id="dial-ring" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0d9488" />
              <stop offset="100%" stopColor="#06b6d4" />
            </linearGradient>
          </defs>
          <circle cx="80" cy="80" r="74" fill="var(--color-bg)" stroke="url(#dial-ring)" strokeWidth="3" />
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i * 30 * Math.PI) / 180
            const r1 = i % 3 === 0 ? 60 : 64
            return (
              <line
                key={i}
                x1={80 + r1 * Math.sin(a)}
                y1={80 - r1 * Math.cos(a)}
                x2={80 + 69 * Math.sin(a)}
                y2={80 - 69 * Math.cos(a)}
                stroke="var(--color-text-muted)"
                strokeWidth={i % 3 === 0 ? 2.5 : 1.2}
                strokeLinecap="round"
              />
            )
          })}
          <line x1="80" y1="80" x2="80" y2="42" stroke="var(--color-text-primary)" strokeWidth="4" strokeLinecap="round" transform={`rotate(${hrDeg} 80 80)`} />
          <line x1="80" y1="80" x2="80" y2="28" stroke="#14b8a6" strokeWidth="2.8" strokeLinecap="round" transform={`rotate(${minDeg} 80 80)`} />
          <line x1="80" y1="90" x2="80" y2="22" stroke="#06b6d4" strokeWidth="1.5" strokeLinecap="round" transform={`rotate(${secDeg} 80 80)`} />
          <circle cx="80" cy="80" r="4.5" fill="#0d9488" />
        </svg>

        <p data-testid="live-time" className="text-3xl sm:text-4xl font-bold tabular-nums tracking-tight gradient-text">
          {timeStr}
        </p>
        <p data-testid="live-date" className="text-xs mt-1 capitalize" style={{ color: 'var(--color-text-secondary)' }}>
          {dateStr}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5 mt-auto pt-4">
        {WORLD_ZONES.map((z) => (
          <div key={z.tz} className="rounded-xl px-3 py-2 border flex items-center justify-between"
            style={{ background: 'var(--color-bg)', borderColor: 'var(--color-border)' }}>
            <span className="text-xs font-medium" style={{ color: 'var(--color-text-secondary)' }}>{z.city}</span>
            <span className="text-xs font-bold tabular-nums" style={{ color: 'var(--color-text-primary)' }}>
              {now.toLocaleTimeString('vi-VN', { timeZone: z.tz, hour: '2-digit', minute: '2-digit', hour12: !is24h })}
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}

// ─── Weather (Open-Meteo, keyless) ──────────────────────────────────────────

interface Forecast {
  city: string
  temp: number
  feels: number
  humidity: number
  wind: number
  code: number
  daily: { date: string; max: number; min: number; code: number }[]
}

function describeCode(code: number): { label: string; Icon: typeof Sun } {
  if (code === 0) return { label: 'Trời quang', Icon: Sun }
  if (code <= 3) return { label: 'Có mây', Icon: CloudSun }
  if (code <= 48) return { label: 'Sương mù', Icon: Cloud }
  if (code <= 67 || (code >= 80 && code <= 82)) return { label: 'Có mưa', Icon: CloudRain }
  if (code <= 77 || code === 85 || code === 86) return { label: 'Có tuyết', Icon: CloudSnow }
  return { label: 'Giông bão', Icon: CloudLightning }
}

async function fetchForecast(lat: number, lon: number, city: string): Promise<Forecast> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`
  const res = await fetch(url)
  if (!res.ok) throw new Error('weather fetch failed')
  const d = await res.json()
  return {
    city,
    temp: Math.round(d.current.temperature_2m),
    feels: Math.round(d.current.apparent_temperature),
    humidity: Math.round(d.current.relative_humidity_2m),
    wind: Math.round(d.current.wind_speed_10m),
    code: d.current.weather_code,
    daily: (d.daily.time as string[]).map((t, i) => ({
      date: t,
      max: Math.round(d.daily.temperature_2m_max[i]),
      min: Math.round(d.daily.temperature_2m_min[i]),
      code: d.daily.weather_code[i],
    })),
  }
}

const QUICK_CITIES = [
  { name: 'Thái Nguyên', lat: 21.5942, lon: 105.8481 },
  { name: 'Hà Nội', lat: 21.0285, lon: 105.8542 },
  { name: 'Đà Nẵng', lat: 16.0544, lon: 108.2022 },
  { name: 'TP. Hồ Chí Minh', lat: 10.8231, lon: 106.6297 },
]

function WeatherSection() {
  const [data, setData] = useState<Forecast | null>(null)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')
  const [query, setQuery] = useState('')

  const load = async (lat: number, lon: number, city: string) => {
    setLoading(true)
    setErr('')
    try {
      setData(await fetchForecast(lat, lon, city))
    } catch {
      setErr('Không thể tải dữ liệu thời tiết. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    fetchForecast(QUICK_CITIES[0].lat, QUICK_CITIES[0].lon, QUICK_CITIES[0].name)
      .then((d) => { if (active) setData(d) })
      .catch(() => { if (active) setErr('Không thể tải dữ liệu thời tiết. Vui lòng thử lại.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const searchCity = async (e: React.FormEvent) => {
    e.preventDefault()
    const q = query.trim()
    if (!q) return
    setLoading(true)
    setErr('')
    try {
      const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=vi`)
      const json = await res.json()
      const hit = json?.results?.[0]
      if (!hit) {
        setErr(`Không tìm thấy địa điểm "${q}"`)
        setLoading(false)
        return
      }
      await load(hit.latitude, hit.longitude, [hit.name, hit.country].filter(Boolean).join(', '))
    } catch {
      setErr('Không thể tra cứu địa điểm')
      setLoading(false)
    }
  }

  const locateMe = () => {
    if (!navigator.geolocation) {
      setErr('Trình duyệt không hỗ trợ định vị')
      return
    }
    setLoading(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => load(pos.coords.latitude, pos.coords.longitude, 'Vị trí hiện tại'),
      () => {
        setErr('Không lấy được quyền truy cập vị trí')
        setLoading(false)
      },
    )
  }

  const meta = data ? describeCode(data.code) : null
  const WeatherIcon = meta?.Icon ?? Cloud

  return (
    <section data-testid="weather-section" className="card-static p-6 sm:p-7">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white" style={{ background: 'linear-gradient(135deg, #14b8a6, #06b6d4)' }}>
            <Cloud size={20} />
          </div>
          <div>
            <h2 className="text-lg font-bold" style={{ color: 'var(--color-text-primary)' }}>Thời tiết trực tiếp</h2>
            <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>Tìm kiếm thành phố bất kỳ hoặc dùng vị trí hiện tại</p>
          </div>
        </div>

        <form onSubmit={searchCity} className="flex gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-muted)' }} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm thành phố..."
              aria-label="Tìm thành phố"
              data-testid="weather-search"
              className="pl-8 pr-3 py-2.5 rounded-xl text-xs outline-none w-44 sm:w-52 transition-colors focus:!border-teal-500"
              style={inputStyle}
            />
          </div>
          <button
            type="submit"
            data-testid="weather-search-btn"
            className="px-4 py-2.5 rounded-xl text-xs font-semibold text-white transition-opacity hover:opacity-90 cursor-pointer"
            style={{ background: 'linear-gradient(135deg, #0d9488, #14b8a6)' }}
          >
            Tìm
          </button>
          <button type="button" onClick={locateMe} title="Dùng vị trí của tôi" aria-label="Dùng vị trí của tôi"
            className="p-2.5 rounded-xl border transition-colors hover:border-teal-500 cursor-pointer"
            style={{ background: 'var(--color-bg)', borderColor: 'var(--color-border)', color: 'var(--color-text-secondary)' }}>
            <LocateFixed size={15} />
          </button>
        </form>
      </div>

      <div className="flex flex-wrap gap-2 mb-5">
        {QUICK_CITIES.map((c) => (
          <button
            key={c.name}
            type="button"
            data-testid={`city-${c.name}`}
            onClick={() => load(c.lat, c.lon, c.name)}
            className="px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors hover:border-teal-500 cursor-pointer"
            style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-secondary)', background: 'var(--color-bg)' }}
          >
            {c.name}
          </button>
        ))}
      </div>

      {err && <p role="alert" data-testid="weather-error" className="text-xs mb-4" style={{ color: '#ef4444' }}>{err}</p>}

      {loading ? (
        <div className="py-10 flex items-center justify-center gap-2 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          <Loader2 size={18} className="animate-spin text-teal-500" /> Đang tải thời tiết...
        </div>
      ) : data && meta ? (
        <div className="grid lg:grid-cols-5 gap-6 items-center">
          <div className="lg:col-span-2 flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, rgba(20,184,166,0.14), rgba(6,182,212,0.14))' }}>
              <WeatherIcon size={34} className="text-teal-500" />
            </div>
            <div>
              <p className="text-xs flex items-center gap-1" style={{ color: 'var(--color-text-muted)' }}>
                <MapPin size={12} /> <span data-testid="weather-city">{data.city}</span>
              </p>
              <p data-testid="weather-temp" className="text-4xl font-bold tabular-nums" style={{ color: 'var(--color-text-primary)' }}>
                {data.temp}°C
              </p>
              <p className="text-xs font-medium text-teal-600 dark:text-teal-400">{meta.label}</p>
            </div>
          </div>

          <div className="lg:col-span-3 grid grid-cols-3 gap-3">
            <div className="rounded-xl p-3 border" style={{ background: 'var(--color-bg)', borderColor: 'var(--color-border)' }}>
              <p className="text-[11px] flex items-center gap-1" style={{ color: 'var(--color-text-muted)' }}><Thermometer size={12} /> Cảm giác</p>
              <p className="text-base font-bold mt-0.5" style={{ color: 'var(--color-text-primary)' }}>{data.feels}°C</p>
            </div>
            <div className="rounded-xl p-3 border" style={{ background: 'var(--color-bg)', borderColor: 'var(--color-border)' }}>
              <p className="text-[11px] flex items-center gap-1" style={{ color: 'var(--color-text-muted)' }}><Droplets size={12} /> Độ ẩm</p>
              <p className="text-base font-bold mt-0.5" style={{ color: 'var(--color-text-primary)' }}>{data.humidity}%</p>
            </div>
            <div className="rounded-xl p-3 border" style={{ background: 'var(--color-bg)', borderColor: 'var(--color-border)' }}>
              <p className="text-[11px] flex items-center gap-1" style={{ color: 'var(--color-text-muted)' }}><Wind size={12} /> Gió</p>
              <p className="text-base font-bold mt-0.5" style={{ color: 'var(--color-text-primary)' }}>{data.wind} km/h</p>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-2 border-t" style={{ borderColor: 'var(--color-border)' }}>
            {data.daily.map((d) => {
              const dm = describeCode(d.code)
              const DIcon = dm.Icon
              const day = new Date(d.date + 'T00:00:00').toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit' })
              return (
                <div key={d.date} className="rounded-xl p-3 border flex sm:flex-col items-center justify-between sm:justify-center gap-1.5 text-center"
                  style={{ background: 'var(--color-bg)', borderColor: 'var(--color-border)' }}>
                  <span className="text-xs font-medium capitalize" style={{ color: 'var(--color-text-secondary)' }}>{day}</span>
                  <DIcon size={18} className="text-teal-500" />
                  <span className="text-xs font-bold tabular-nums" style={{ color: 'var(--color-text-primary)' }}>
                    {d.max}° <span className="font-normal" style={{ color: 'var(--color-text-muted)' }}>/ {d.min}°</span>
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      ) : null}
    </section>
  )
}

// ─── Page ───────────────────────────────────────────────────────────────────

export default function EntertainmentPage() {
  const { t } = useTranslation()

  return (
    <div className="pt-24 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold mb-4"
            style={{ background: 'rgba(20,184,166,0.12)', color: 'var(--color-primary-from)', border: '1px solid rgba(20,184,166,0.28)' }}>
            <Sparkles size={14} /> Không gian thư giãn
          </div>
          <h1 className="section-title mb-3" style={{ color: 'var(--color-text-primary)' }}>
            {t('entertainment.title')}
          </h1>
          <p className="section-subtitle mx-auto">{t('entertainment.subtitle')}</p>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 mb-6">
          <div className="lg:col-span-7">
            <SpotifySection />
          </div>
          <div className="lg:col-span-5">
            <LiveClockSection />
          </div>
        </div>

        <WeatherSection />
      </div>
    </div>
  )
}
