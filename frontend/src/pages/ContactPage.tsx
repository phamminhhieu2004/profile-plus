import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Send, Mail, Phone, MapPin, Loader2, CheckCircle2, AlertCircle } from 'lucide-react'
import { Github, Facebook, Instagram, TikTok } from '../components/icons/SocialIcons'
import axios from 'axios'
import { API_BASE_URL } from '../store/authStore'
import emailjs from '@emailjs/browser'
import toast from 'react-hot-toast'
import PageWrapper from '../components/ui/PageWrapper'
import FadeIn, { StaggerContainer, StaggerItem } from '../components/ui/FadeIn'
import { insertContactMessage } from '../lib/contentApi'
import { inputStyle } from '../lib/spotify'

interface ContactForm {
  name: string
  email: string
  subject: string
  message: string
}

const socialLinks = [
  { href: 'https://github.com/phamminhhieu2004', icon: Github, label: 'GitHub', username: 'phamminhhieu2004', color: '#ffffff', bg: '#24292e' },
  { href: 'https://www.facebook.com/minhhieudev.site/', icon: Facebook, label: 'Facebook', username: 'minhhieudev.site', color: '#ffffff', bg: '#1877f2' },
  { href: 'https://www.tiktok.com/@goodboy.real_minhhieu', icon: TikTok, label: 'TikTok', username: '@goodboy.real_minhhieu', color: '#ffffff', bg: '#000000' },
  { href: 'https://www.instagram.com/minhhieudev.site/', icon: Instagram, label: 'Instagram', username: '@minhhieudev.site', color: '#ffffff', bg: 'linear-gradient(135deg, #833ab4, #fd1d1d, #fcb045)' },
  { href: 'https://t.me/minhhieudev', icon: Send, label: 'Telegram', username: '@minhhieudev', color: '#ffffff', bg: '#2AABEE' },
]

const contactInfo = [
  { icon: Phone, label: 'Điện thoại', value: '0989 770 905', href: 'tel:0989770905' },
  { icon: Mail, label: 'Email', value: 'phamminhhieu18022004@gmail.com', href: 'mailto:phamminhhieu18022004@gmail.com' },
  { icon: MapPin, label: 'Địa chỉ', value: 'Thái Nguyên, Việt Nam', href: null },
]

function isRealKey(val: string) {
  return Boolean(val && !val.startsWith('your_'))
}

export default function ContactPage() {
  const { t } = useTranslation()
  const [form, setForm] = useState<ContactForm>({ name: '', email: '', subject: '', message: '' })
  const [submitting, setSubmitting] = useState(false)
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus(null)

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      subject: form.subject.trim(),
      message: form.message.trim(),
    }

    if (!payload.name || !payload.email || !payload.subject || !payload.message) {
      const msg = 'Vui lòng điền đầy đủ họ tên, email, chủ đề và nội dung tin nhắn.'
      setStatus({ type: 'error', text: msg })
      toast.error(msg)
      return
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(payload.email)) {
      const msg = 'Địa chỉ email không hợp lệ.'
      setStatus({ type: 'error', text: msg })
      toast.error(msg)
      return
    }

    setSubmitting(true)

    const serviceId = (import.meta.env.VITE_EMAILJS_SERVICE_ID || '').trim()
    const templateId = (import.meta.env.VITE_EMAILJS_TEMPLATE_ID || '').trim()
    const publicKey = (import.meta.env.VITE_EMAILJS_PUBLIC_KEY || '').trim()

    const notifySecondary = () => {
      const bg: Promise<unknown>[] = [
        axios.post(`${API_BASE_URL}/contact`, payload, { timeout: 6000 }).catch(() => null),
      ]
      if (isRealKey(serviceId) && isRealKey(templateId) && isRealKey(publicKey)) {
        bg.push(
          emailjs
            .send(
              serviceId,
              templateId,
              {
                name: payload.name,
                email: payload.email,
                subject: payload.subject,
                message: payload.message,
                from_name: payload.name,
                from_email: payload.email,
                reply_to: payload.email,
              },
              publicKey,
            )
            .catch(() => null),
        )
      }
      return Promise.all(bg)
    }

    try {
      let storedInSupabase = false
      try {
        storedInSupabase = await insertContactMessage(payload)
      } catch {
        storedInSupabase = false
      }

      if (storedInSupabase) {
        // Persist succeeded immediately — trigger email notifications in background without blocking UI
        void notifySecondary()
        const msg = t('contact.success')
        setStatus({ type: 'success', text: msg })
        toast.success(msg)
        setForm({ name: '', email: '', subject: '', message: '' })
        return
      }

      // Fallback when Supabase is unconfigured/unreachable: wait for EmailJS or Backend
      const fallbackTasks: Promise<boolean>[] = [
        axios.post(`${API_BASE_URL}/contact`, payload, { timeout: 6000 }).then(() => true),
      ]
      if (isRealKey(serviceId) && isRealKey(templateId) && isRealKey(publicKey)) {
        fallbackTasks.push(
          emailjs
            .send(
              serviceId,
              templateId,
              {
                name: payload.name,
                email: payload.email,
                subject: payload.subject,
                message: payload.message,
                from_name: payload.name,
                from_email: payload.email,
                reply_to: payload.email,
              },
              publicKey,
            )
            .then(() => true),
        )
      }
      const results = await Promise.allSettled(fallbackTasks)
      const anySucceeded = results.some((r) => r.status === 'fulfilled' && r.value === true)

      if (anySucceeded) {
        const msg = t('contact.success')
        setStatus({ type: 'success', text: msg })
        toast.success(msg)
        setForm({ name: '', email: '', subject: '', message: '' })
      } else {
        const msg = t('contact.error')
        setStatus({ type: 'error', text: msg })
        toast.error(msg)
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (status) setStatus(null)
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  return (
    <PageWrapper>
      <div className="pt-24 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn className="text-center mb-16">
            <h1 className="section-title mb-4" style={{ color: 'var(--color-text-primary)' }}>{t('contact.title')}</h1>
            <p className="section-subtitle mx-auto">{t('contact.subtitle')}</p>
          </FadeIn>

          <div className="grid lg:grid-cols-5 gap-12">
            <div className="lg:col-span-3">
              <div className="card-static p-8">
                <h2 className="text-xl font-bold mb-6" style={{ color: 'var(--color-text-primary)' }}>Gửi tin nhắn</h2>

                {status && (
                  <div
                    role="alert"
                    data-testid="contact-status"
                    className="flex items-center gap-2.5 p-3.5 rounded-xl mb-5 text-sm"
                    style={
                      status.type === 'success'
                        ? { background: 'rgba(20,184,166,0.12)', color: 'var(--color-primary-from)', border: '1px solid rgba(20,184,166,0.3)' }
                        : { background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.25)' }
                    }
                  >
                    {status.type === 'success' ? <CheckCircle2 size={17} className="shrink-0" /> : <AlertCircle size={17} className="shrink-0" />}
                    <span>{status.text}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} id="contact-form" className="space-y-5" noValidate>
                  <div className="grid sm:grid-cols-2 gap-5">
                    <div>
                      <label htmlFor="contact-name" className="block text-sm font-medium mb-2" style={{ color: 'var(--color-text-primary)' }}>
                        {t('contact.name')} *
                      </label>
                      <input
                        id="contact-name"
                        name="name"
                        type="text"
                        value={form.name}
                        onChange={handleChange}
                        placeholder={t('contact.placeholders.name')}
                        required
                        className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-colors focus:!border-teal-500"
                        style={inputStyle}
                      />
                    </div>
                    <div>
                      <label htmlFor="contact-email" className="block text-sm font-medium mb-2" style={{ color: 'var(--color-text-primary)' }}>
                        {t('contact.email')} *
                      </label>
                      <input
                        id="contact-email"
                        name="email"
                        type="email"
                        value={form.email}
                        onChange={handleChange}
                        placeholder={t('contact.placeholders.email')}
                        required
                        className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-colors focus:!border-teal-500"
                        style={inputStyle}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contact-subject" className="block text-sm font-medium mb-2" style={{ color: 'var(--color-text-primary)' }}>
                      {t('contact.subject')} *
                    </label>
                    <input
                      id="contact-subject"
                      name="subject"
                      type="text"
                      value={form.subject}
                      onChange={handleChange}
                      placeholder={t('contact.placeholders.subject')}
                      required
                      className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-colors focus:!border-teal-500"
                      style={inputStyle}
                    />
                  </div>

                  <div>
                    <label htmlFor="contact-message" className="block text-sm font-medium mb-2" style={{ color: 'var(--color-text-primary)' }}>
                      {t('contact.message')} *
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      value={form.message}
                      onChange={handleChange}
                      placeholder={t('contact.placeholders.message')}
                      required
                      rows={5}
                      className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-colors resize-y min-h-[130px] focus:!border-teal-500"
                      style={inputStyle}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    id="contact-submit"
                    className="w-full py-3.5 px-6 rounded-xl font-semibold text-sm text-white inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                    style={{ background: 'linear-gradient(135deg, #0d9488, #14b8a6)' }}
                  >
                    {submitting ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        <span>{t('contact.sending')}</span>
                      </>
                    ) : (
                      <>
                        <Send size={16} />
                        <span>{t('contact.send')}</span>
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>

            <div className="lg:col-span-2 space-y-6">
              <FadeIn delay={0.1}>
                <div className="card-static p-6">
                  <h3 className="font-bold mb-5" style={{ color: 'var(--color-text-primary)' }}>Thông tin liên hệ</h3>
                  <div className="space-y-4">
                    {contactInfo.map(({ icon: Icon, label, value, href }) => (
                      <div key={label} className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl flex-shrink-0" style={{ background: 'rgba(20,184,166,0.12)' }}>
                          <Icon size={16} className="text-teal-500" />
                        </div>
                        <div>
                          <p className="text-xs mb-0.5" style={{ color: 'var(--color-text-muted)' }}>{label}</p>
                          {href ? (
                            <a href={href} className="text-sm font-medium transition-colors hover:text-teal-500"
                              style={{ color: 'var(--color-text-primary)' }}>{value}</a>
                          ) : (
                            <p className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>{value}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </FadeIn>

              <FadeIn delay={0.2}>
                <div className="card-static p-6">
                  <h3 className="font-bold mb-5" style={{ color: 'var(--color-text-primary)' }}>{t('contact.social')}</h3>
                  <StaggerContainer className="space-y-3">
                    {socialLinks.map(({ href, icon: Icon, label, username, color, bg }) => (
                      <StaggerItem key={label}>
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          id={`social-${label.toLowerCase()}`}
                          className="flex items-center gap-3 p-3 rounded-xl transition-colors hover:border-teal-500"
                          style={{ border: '1px solid var(--color-border)' }}
                        >
                          <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                            style={{ background: bg, color }}>
                            <Icon size={18} />
                          </div>
                          <div>
                            <p className="font-semibold text-sm" style={{ color: 'var(--color-text-primary)' }}>{label}</p>
                            <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{username}</p>
                          </div>
                        </a>
                      </StaggerItem>
                    ))}
                  </StaggerContainer>
                </div>
              </FadeIn>

              <FadeIn delay={0.3}>
                <div className="card-static p-5 text-center"
                  style={{ background: 'linear-gradient(135deg, rgba(20,184,166,0.12), rgba(6,182,212,0.1))' }}>
                  <div className="w-12 h-12 rounded-full mx-auto mb-3 flex items-center justify-center shadow-md"
                    style={{ background: 'linear-gradient(135deg, #0d9488, #06b6d4)' }}>
                    <span className="text-white text-xl">🚗</span>
                  </div>
                  <p className="text-sm font-semibold mb-1" style={{ color: 'var(--color-text-primary)' }}>Automotive + Software</p>
                  <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                    Kết hợp độc đáo giữa công nghệ ô tô và lập trình phần mềm
                  </p>
                </div>
              </FadeIn>
            </div>
          </div>
        </div>
      </div>
    </PageWrapper>
  )
}
