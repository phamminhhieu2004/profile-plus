import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { GraduationCap, Briefcase, Heart, Download, Edit, Save, X, Plus, Trash2, Shield, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import PageWrapper from '../components/ui/PageWrapper'
import FadeIn, { StaggerContainer, StaggerItem } from '../components/ui/FadeIn'
import { useAuthStore } from '../store/authStore'
import {
  DEFAULT_ABOUT,
  getAboutContent,
  saveAboutContent,
  type AboutContent,
  type EducationItem,
  type ExperienceItem,
} from '../lib/contentApi'
import { inputStyle } from '../lib/spotify'
import avatarImg from '../assets/avatar.png'
import picture2 from '../assets/picture2.jpg'

export default function AboutPage() {
  const { t } = useTranslation()
  const { user } = useAuthStore()
  const isAdmin = user?.role === 'ADMIN' || user?.email === 'phamminhhieu18022004@gmail.com'

  const [about, setAbout] = useState<AboutContent>(DEFAULT_ABOUT)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<AboutContent>(DEFAULT_ABOUT)
  const [interestsText, setInterestsText] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    getAboutContent()
      .then((data) => setAbout(data))
      .catch(() => {})
  }, [])

  const openEditor = () => {
    setDraft(JSON.parse(JSON.stringify(about)))
    setInterestsText(about.interests.join(', '))
    setEditing(true)
  }

  const updateEdu = (idx: number, patch: Partial<EducationItem>) => {
    setDraft((prev) => ({
      ...prev,
      education: prev.education.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    }))
  }

  const updateExp = (idx: number, patch: Partial<ExperienceItem>) => {
    setDraft((prev) => ({
      ...prev,
      experience: prev.experience.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    }))
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    const next: AboutContent = {
      ...draft,
      name: draft.name.trim() || DEFAULT_ABOUT.name,
      role: draft.role.trim(),
      location: draft.location.trim(),
      phone: draft.phone.trim(),
      telegram: draft.telegram.trim(),
      badge: draft.badge.trim(),
      bio: draft.bio.trim(),
      interests: interestsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      education: draft.education.map((ed) => ({
        ...ed,
        details: ed.details.map((d) => d.trim()).filter(Boolean),
      })),
      experience: draft.experience.map((ex) => ({
        ...ex,
        details: ex.details.map((d) => d.trim()).filter(Boolean),
      })),
    }
    try {
      await saveAboutContent(next)
      setAbout(next)
      setEditing(false)
      toast.success('Đã lưu thông tin Giới thiệu!')
    } catch (err) {
      toast.error((err as Error).message || 'Không thể lưu thông tin')
    } finally {
      setSaving(false)
    }
  }

  return (
    <PageWrapper>
      <div className="pt-24 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn className="text-center mb-12">
            <h1 className="section-title mb-4" style={{ color: 'var(--color-text-primary)' }}>
              {t('about.title')}
            </h1>
            <p className="section-subtitle mx-auto">{t('about.subtitle')}</p>

            {isAdmin && (
              <div className="mt-6 inline-flex items-center gap-3 p-2 px-5 rounded-2xl border shadow-sm"
                style={{ background: 'var(--color-surface)', borderColor: 'rgba(20,184,166,0.35)' }}>
                <span className="flex items-center gap-1.5 text-xs font-bold text-teal-600 dark:text-teal-400">
                  <Shield size={14} /> Quản trị viên
                </span>
                <button
                  type="button"
                  data-testid="edit-about-btn"
                  onClick={() => (editing ? setEditing(false) : openEditor())}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-opacity hover:opacity-90 cursor-pointer"
                  style={{ background: 'linear-gradient(135deg, #0d9488, #14b8a6)' }}
                >
                  {editing ? <X size={14} /> : <Edit size={14} />}
                  <span>{editing ? 'Đóng trình sửa' : 'Chỉnh sửa Giới thiệu'}</span>
                </button>
              </div>
            )}
          </FadeIn>

          {isAdmin && editing && (
            <form onSubmit={handleSave} data-testid="about-editor" className="card-static p-6 sm:p-8 mb-14 space-y-6">
              <div className="flex items-center justify-between border-b pb-4" style={{ borderColor: 'var(--color-border)' }}>
                <h2 className="text-lg font-bold flex items-center gap-2" style={{ color: 'var(--color-text-primary)' }}>
                  <Edit size={18} className="text-teal-500" /> Chỉnh sửa thông tin Giới thiệu
                </h2>
                <button type="button" onClick={() => setEditing(false)} className="p-1.5 rounded-lg hover:bg-[var(--color-bg)] cursor-pointer">
                  <X size={18} style={{ color: 'var(--color-text-muted)' }} />
                </button>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--color-text-primary)' }}>Họ và tên</label>
                  <input data-testid="about-input-name" type="text" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none focus:!border-teal-500" style={inputStyle} required />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--color-text-primary)' }}>Chức danh</label>
                  <input data-testid="about-input-role" type="text" value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none focus:!border-teal-500" style={inputStyle} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--color-text-primary)' }}>Nhãn trạng thái</label>
                  <input type="text" value={draft.badge} onChange={(e) => setDraft({ ...draft, badge: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none focus:!border-teal-500" style={inputStyle} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--color-text-primary)' }}>Địa chỉ</label>
                  <input type="text" value={draft.location} onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none focus:!border-teal-500" style={inputStyle} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--color-text-primary)' }}>Số điện thoại</label>
                  <input type="text" value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none focus:!border-teal-500" style={inputStyle} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--color-text-primary)' }}>Telegram</label>
                  <input type="text" value={draft.telegram} onChange={(e) => setDraft({ ...draft, telegram: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none focus:!border-teal-500" style={inputStyle} />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--color-text-primary)' }}>Giới thiệu bản thân</label>
                <textarea data-testid="about-input-bio" rows={3} value={draft.bio} onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none resize-y focus:!border-teal-500" style={inputStyle} />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--color-text-primary)' }}>
                  Sở thích (ngăn cách bằng dấu phẩy)
                </label>
                <input type="text" value={interestsText} onChange={(e) => setInterestsText(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none focus:!border-teal-500" style={inputStyle} />
              </div>

              {/* Education editor */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold" style={{ color: 'var(--color-text-primary)' }}>Học vấn</h3>
                  <button
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, education: [...p.education, { period: '', major: '', institution: '', details: [] }] }))}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold border inline-flex items-center gap-1 hover:border-teal-500 cursor-pointer"
                    style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }}
                  >
                    <Plus size={13} /> Thêm mục
                  </button>
                </div>
                {draft.education.map((edu, idx) => (
                  <div key={idx} className="p-4 rounded-xl border space-y-3" style={{ background: 'var(--color-bg)', borderColor: 'var(--color-border)' }}>
                    <div className="grid sm:grid-cols-3 gap-3">
                      <input type="text" placeholder="Thời gian (VD: 2022 – Hiện tại)" value={edu.period}
                        onChange={(e) => updateEdu(idx, { period: e.target.value })}
                        className="px-3 py-2 rounded-lg text-xs outline-none border" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)', background: 'var(--color-surface)' }} />
                      <input type="text" placeholder="Chuyên ngành / Lớp" value={edu.major}
                        onChange={(e) => updateEdu(idx, { major: e.target.value })}
                        className="px-3 py-2 rounded-lg text-xs outline-none border" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)', background: 'var(--color-surface)' }} />
                      <div className="flex gap-2">
                        <input type="text" placeholder="Trường" value={edu.institution}
                          onChange={(e) => updateEdu(idx, { institution: e.target.value })}
                          className="flex-1 px-3 py-2 rounded-lg text-xs outline-none border" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)', background: 'var(--color-surface)' }} />
                        <button type="button" onClick={() => setDraft((p) => ({ ...p, education: p.education.filter((_, i) => i !== idx) }))}
                          className="p-2 rounded-lg text-red-500 hover:bg-red-500/10 cursor-pointer" title="Xóa mục">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <textarea rows={2} placeholder="Chi tiết (mỗi dòng 1 ý)" value={edu.details.join('\n')}
                      onChange={(e) => updateEdu(idx, { details: e.target.value.split('\n') })}
                      className="w-full px-3 py-2 rounded-lg text-xs outline-none border resize-y"
                      style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)', background: 'var(--color-surface)' }} />
                  </div>
                ))}
              </div>

              {/* Experience editor */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold" style={{ color: 'var(--color-text-primary)' }}>Kinh nghiệm</h3>
                  <button
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, experience: [...p.experience, { period: '', role: '', type: '', details: [] }] }))}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold border inline-flex items-center gap-1 hover:border-teal-500 cursor-pointer"
                    style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }}
                  >
                    <Plus size={13} /> Thêm mục
                  </button>
                </div>
                {draft.experience.map((exp, idx) => (
                  <div key={idx} className="p-4 rounded-xl border space-y-3" style={{ background: 'var(--color-bg)', borderColor: 'var(--color-border)' }}>
                    <div className="grid sm:grid-cols-3 gap-3">
                      <input type="text" placeholder="Thời gian" value={exp.period}
                        onChange={(e) => updateExp(idx, { period: e.target.value })}
                        className="px-3 py-2 rounded-lg text-xs outline-none border" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)', background: 'var(--color-surface)' }} />
                      <input type="text" placeholder="Vị trí" value={exp.role}
                        onChange={(e) => updateExp(idx, { role: e.target.value })}
                        className="px-3 py-2 rounded-lg text-xs outline-none border" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)', background: 'var(--color-surface)' }} />
                      <div className="flex gap-2">
                        <input type="text" placeholder="Hình thức (VD: Freelance)" value={exp.type}
                          onChange={(e) => updateExp(idx, { type: e.target.value })}
                          className="flex-1 px-3 py-2 rounded-lg text-xs outline-none border" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)', background: 'var(--color-surface)' }} />
                        <button type="button" onClick={() => setDraft((p) => ({ ...p, experience: p.experience.filter((_, i) => i !== idx) }))}
                          className="p-2 rounded-lg text-red-500 hover:bg-red-500/10 cursor-pointer" title="Xóa mục">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <textarea rows={2} placeholder="Chi tiết công việc (mỗi dòng 1 ý)" value={exp.details.join('\n')}
                      onChange={(e) => updateExp(idx, { details: e.target.value.split('\n') })}
                      className="w-full px-3 py-2 rounded-lg text-xs outline-none border resize-y"
                      style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)', background: 'var(--color-surface)' }} />
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setEditing(false)}
                  className="px-4 py-2.5 rounded-xl text-sm font-medium border cursor-pointer"
                  style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-secondary)' }}>
                  Hủy
                </button>
                <button type="submit" disabled={saving} data-testid="save-about-btn"
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white inline-flex items-center gap-2 transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer"
                  style={{ background: 'linear-gradient(135deg, #0d9488, #14b8a6)' }}>
                  {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  <span>{saving ? 'Đang lưu...' : 'Lưu thông tin'}</span>
                </button>
              </div>
            </form>
          )}

          <div className="grid lg:grid-cols-5 gap-12 mb-20">
            <FadeIn className="lg:col-span-2 flex flex-col items-center gap-6">
              <div className="relative">
                <div className="w-52 h-52 rounded-3xl overflow-hidden shadow-2xl"
                  style={{ border: '3px solid transparent', backgroundImage: 'linear-gradient(var(--color-surface), var(--color-surface)), linear-gradient(135deg, #0d9488, #22d3ee)', backgroundOrigin: 'border-box', backgroundClip: 'padding-box, border-box' }}>
                  <img src={avatarImg} alt={about.name} className="w-full h-full object-cover object-top" />
                </div>
                {about.badge && (
                  <div className="absolute -bottom-3 -right-3 glass rounded-xl px-3 py-1.5 text-xs font-semibold text-teal-600 dark:text-teal-400 border border-teal-400/30">
                    {about.badge}
                  </div>
                )}
              </div>

              <div className="text-center">
                <h2 data-testid="about-name" className="text-2xl font-bold mb-1" style={{ color: 'var(--color-text-primary)' }}>{about.name}</h2>
                <p data-testid="about-role" className="text-sm mb-4" style={{ color: 'var(--color-text-secondary)' }}>{about.role}</p>
                <div className="text-sm space-y-1" style={{ color: 'var(--color-text-secondary)' }}>
                  <p>📍 {about.location}</p>
                  <p>📞 {about.phone}</p>
                  <p>✉️ Telegram: {about.telegram}</p>
                </div>
              </div>

              <a href="/assets/cv.pdf" download className="btn-primary w-full justify-center" id="about-download-cv">
                <Download size={16} />
                <span>{t('about.download_cv')}</span>
              </a>
            </FadeIn>

            <div className="lg:col-span-3 space-y-8">
              <FadeIn delay={0.1}>
                <div className="card p-6">
                  <h3 className="font-bold text-lg mb-3" style={{ color: 'var(--color-text-primary)' }}>Giới thiệu</h3>
                  <p data-testid="about-bio" className="leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>
                    {about.bio}
                  </p>
                </div>
              </FadeIn>

              <FadeIn delay={0.2}>
                <div className="card p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Heart size={18} className="text-teal-500" />
                    <h3 className="font-bold text-lg" style={{ color: 'var(--color-text-primary)' }}>{t('about.interests')}</h3>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {about.interests.map((interest) => (
                      <span key={interest} className="px-3 py-1.5 rounded-xl text-sm font-medium"
                        style={{ background: 'rgba(20,184,166,0.12)', color: 'var(--color-primary-from)', border: '1px solid rgba(20,184,166,0.25)' }}>
                        {interest}
                      </span>
                    ))}
                  </div>
                </div>
              </FadeIn>

              <FadeIn delay={0.3}>
                <img src={picture2} alt={about.name} className="rounded-2xl w-full h-80 sm:h-96 object-cover object-top shadow-lg"
                  style={{ border: '1px solid var(--color-border)' }} loading="lazy" decoding="async" />
              </FadeIn>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-12">
            <FadeIn>
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2.5 rounded-xl" style={{ background: 'rgba(20,184,166,0.1)' }}>
                  <GraduationCap size={20} className="text-teal-500" />
                </div>
                <h2 className="text-xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{t('about.education')}</h2>
              </div>
              <StaggerContainer className="space-y-6">
                {about.education.map((edu, idx) => (
                  <StaggerItem key={`${edu.institution}-${idx}`}>
                    <div className="card p-5 relative overflow-hidden">
                      <div className="absolute left-0 top-0 bottom-0 w-1 rounded-l-lg" style={{ background: 'linear-gradient(180deg, #0d9488, #22d3ee)' }} />
                      <div className="pl-2">
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-md mb-2 inline-block"
                          style={{ background: 'rgba(20,184,166,0.12)', color: 'var(--color-primary-from)' }}>{edu.period}</span>
                        <h3 className="font-bold mb-0.5" style={{ color: 'var(--color-text-primary)' }}>{edu.major}</h3>
                        <p className="text-sm mb-3" style={{ color: 'var(--color-text-secondary)' }}>{edu.institution}</p>
                        {edu.details.length > 0 && (
                          <ul className="space-y-1">
                            {edu.details.map((d) => (
                              <li key={d} className="text-sm flex gap-2" style={{ color: 'var(--color-text-secondary)' }}>
                                <span className="text-teal-500 mt-1 flex-shrink-0">▸</span>
                                {d}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </StaggerItem>
                ))}
              </StaggerContainer>
            </FadeIn>

            <FadeIn delay={0.2}>
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2.5 rounded-xl" style={{ background: 'rgba(6,182,212,0.12)' }}>
                  <Briefcase size={20} className="text-cyan-500" />
                </div>
                <h2 className="text-xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{t('about.experience')}</h2>
              </div>
              <StaggerContainer className="space-y-6">
                {about.experience.map((exp, idx) => (
                  <StaggerItem key={`${exp.role}-${idx}`}>
                    <div className="card p-5 relative overflow-hidden">
                      <div className="absolute left-0 top-0 bottom-0 w-1 rounded-l-lg" style={{ background: 'linear-gradient(180deg, #06b6d4, #0d9488)' }} />
                      <div className="pl-2">
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-md mb-2 inline-block"
                          style={{ background: 'rgba(6,182,212,0.12)', color: '#06b6d4' }}>{exp.period}</span>
                        <h3 className="font-bold mb-0.5" style={{ color: 'var(--color-text-primary)' }}>{exp.role}</h3>
                        <p className="text-sm mb-3" style={{ color: 'var(--color-text-secondary)' }}>{exp.type}</p>
                        <ul className="space-y-1">
                          {exp.details.map((d) => (
                            <li key={d} className="text-sm flex gap-2" style={{ color: 'var(--color-text-secondary)' }}>
                              <span className="text-cyan-500 mt-1 flex-shrink-0">▸</span>
                              {d}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </StaggerItem>
                ))}
              </StaggerContainer>
            </FadeIn>
          </div>
        </div>
      </div>
    </PageWrapper>
  )
}
