import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ExternalLink, Plus, Edit, Trash2, Save, X, Shield, Upload, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { Github } from '../components/icons/SocialIcons'
import PageWrapper from '../components/ui/PageWrapper'
import FadeIn, { StaggerContainer, StaggerItem } from '../components/ui/FadeIn'
import Tilt3D from '../components/ui/Tilt3D'
import { useAuthStore } from '../store/authStore'
import {
  DEFAULT_PROJECTS,
  listProjects,
  createProject,
  updateProject,
  deleteProject,
  uploadMediaFiles,
  type ProjectRecord,
} from '../lib/contentApi'
import { inputStyle } from '../lib/spotify'

const categories = [
  { value: 'all', label: 'Tất cả' },
  { value: 'fullstack', label: 'Full-stack' },
  { value: 'web', label: 'Web Apps' },
  { value: 'desktop', label: 'Desktop / C#' },
]

interface ProjectDraft {
  title: string
  description: string
  category: 'fullstack' | 'web' | 'desktop'
  tagsText: string
  github: string
  demo: string
  imageUrl: string
  featured: boolean
  sortOrder: number
}

const emptyDraft: ProjectDraft = {
  title: '',
  description: '',
  category: 'web',
  tagsText: '',
  github: '',
  demo: '',
  imageUrl: '',
  featured: false,
  sortOrder: 10,
}

export default function PortfolioPage() {
  const { t } = useTranslation()
  const { user } = useAuthStore()
  const isAdmin = user?.role === 'ADMIN' || user?.email === 'phamminhhieu18022004@gmail.com'

  const [projects, setProjects] = useState<ProjectRecord[]>(DEFAULT_PROJECTS)
  const [filter, setFilter] = useState<string>('all')

  const [editorOpen, setEditorOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<ProjectDraft>(emptyDraft)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  useEffect(() => {
    listProjects()
      .then((rows) => setProjects(rows))
      .catch(() => {})
  }, [])

  const openNewProject = () => {
    setEditingId(null)
    setDraft({ ...emptyDraft, sortOrder: projects.length + 1 })
    setEditorOpen(true)
  }

  const openEditProject = (p: ProjectRecord) => {
    setEditingId(p.id)
    setDraft({
      title: p.title,
      description: p.description,
      category: p.category,
      tagsText: p.tags.join(', '),
      github: p.github || '',
      demo: p.demo || '',
      imageUrl: p.imageUrl || '',
      featured: p.featured,
      sortOrder: p.sortOrder || 0,
    })
    setEditorOpen(true)
    window.scrollTo({ top: 180, behavior: 'smooth' })
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return
    setUploading(true)
    try {
      const urls = await uploadMediaFiles(files)
      if (urls[0]) {
        setDraft((prev) => ({ ...prev, imageUrl: urls[0] }))
        toast.success('Đã tải ảnh dự án lên!')
      }
    } catch (err) {
      toast.error((err as Error).message || 'Tải ảnh thất bại')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!draft.title.trim() || !draft.description.trim()) {
      toast.error('Vui lòng nhập tên và mô tả dự án')
      return
    }
    setSaving(true)
    const payload = {
      title: draft.title.trim(),
      description: draft.description.trim(),
      category: draft.category,
      tags: draft.tagsText.split(',').map((s) => s.trim()).filter(Boolean),
      github: draft.github.trim() || undefined,
      demo: draft.demo.trim() || undefined,
      imageUrl: draft.imageUrl.trim() || undefined,
      featured: draft.featured,
      sortOrder: Number(draft.sortOrder) || 0,
    }
    try {
      if (editingId) {
        const updated = await updateProject(editingId, payload)
        setProjects((prev) => prev.map((p) => (p.id === editingId ? updated : p)))
        toast.success('Đã cập nhật dự án!')
      } else {
        const created = await createProject(payload)
        setProjects((prev) => [created, ...prev])
        toast.success('Đã thêm dự án mới!')
      }
      setEditorOpen(false)
      setEditingId(null)
    } catch (err) {
      toast.error((err as Error).message || 'Không thể lưu dự án')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteProject = async (id: string) => {
    try {
      await deleteProject(id)
      setProjects((prev) => prev.filter((p) => p.id !== id))
      setConfirmDeleteId(null)
      if (editingId === id) setEditorOpen(false)
      toast.success('Đã xóa dự án')
    } catch (err) {
      toast.error((err as Error).message || 'Không thể xóa dự án')
    }
  }

  const filtered = filter === 'all' ? projects : projects.filter((p) => p.category === filter)
  const featuredProject = projects.find((p) => p.featured)

  return (
    <PageWrapper>
      <div className="pt-24 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn className="text-center mb-10">
            <h1 className="section-title mb-4" style={{ color: 'var(--color-text-primary)' }}>{t('portfolio.title')}</h1>
            <p className="section-subtitle mx-auto">{t('portfolio.subtitle')}</p>

            {isAdmin && (
              <div className="mt-6 inline-flex items-center gap-3 p-2 px-5 rounded-2xl border shadow-sm"
                style={{ background: 'var(--color-surface)', borderColor: 'rgba(20,184,166,0.35)' }}>
                <span className="flex items-center gap-1.5 text-xs font-bold text-teal-600 dark:text-teal-400">
                  <Shield size={14} /> Quản trị dự án
                </span>
                <button
                  type="button"
                  data-testid="add-project-btn"
                  onClick={openNewProject}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-opacity hover:opacity-90 cursor-pointer"
                  style={{ background: 'linear-gradient(135deg, #0d9488, #14b8a6)' }}
                >
                  <Plus size={14} />
                  <span>Thêm dự án mới</span>
                </button>
              </div>
            )}
          </FadeIn>

          {isAdmin && editorOpen && (
            <form onSubmit={handleSaveProject} data-testid="project-editor" className="card-static p-6 sm:p-8 mb-12 space-y-5">
              <div className="flex items-center justify-between border-b pb-4" style={{ borderColor: 'var(--color-border)' }}>
                <h2 className="text-lg font-bold flex items-center gap-2" style={{ color: 'var(--color-text-primary)' }}>
                  <Edit size={18} className="text-teal-500" />
                  <span>{editingId ? 'Chỉnh sửa dự án' : 'Thêm dự án mới'}</span>
                </h2>
                <button type="button" onClick={() => setEditorOpen(false)} className="p-1.5 rounded-lg hover:bg-[var(--color-bg)] cursor-pointer">
                  <X size={18} style={{ color: 'var(--color-text-muted)' }} />
                </button>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--color-text-primary)' }}>Tên dự án *</label>
                  <input data-testid="project-input-title" type="text" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    placeholder="Ví dụ: Profile Plus" required className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none focus:!border-teal-500" style={inputStyle} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--color-text-primary)' }}>Danh mục</label>
                  <select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value as ProjectDraft['category'] })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none focus:!border-teal-500" style={inputStyle}>
                    <option value="fullstack">Full-stack</option>
                    <option value="web">Web Apps</option>
                    <option value="desktop">Desktop / C#</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--color-text-primary)' }}>Mô tả dự án *</label>
                <textarea data-testid="project-input-desc" rows={3} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  placeholder="Mô tả công nghệ, tính năng chính của dự án..." required
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none resize-y focus:!border-teal-500" style={inputStyle} />
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--color-text-primary)' }}>Công nghệ (cách nhau dấu phẩy)</label>
                  <input data-testid="project-input-tags" type="text" value={draft.tagsText} onChange={(e) => setDraft({ ...draft, tagsText: e.target.value })}
                    placeholder="React, NestJS, TypeScript" className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none focus:!border-teal-500" style={inputStyle} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--color-text-primary)' }}>Link GitHub</label>
                  <input type="url" value={draft.github} onChange={(e) => setDraft({ ...draft, github: e.target.value })}
                    placeholder="https://github.com/..." className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none focus:!border-teal-500" style={inputStyle} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--color-text-primary)' }}>Link Demo</label>
                  <input type="url" value={draft.demo} onChange={(e) => setDraft({ ...draft, demo: e.target.value })}
                    placeholder="https://..." className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none focus:!border-teal-500" style={inputStyle} />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4 items-end">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--color-text-primary)' }}>Ảnh dự án (URL hoặc tải lên)</label>
                  <div className="flex gap-2">
                    <input type="text" value={draft.imageUrl} onChange={(e) => setDraft({ ...draft, imageUrl: e.target.value })}
                      placeholder="Để trống để giữ ảnh mặc định hoặc dán URL ảnh..."
                      className="flex-1 px-3.5 py-2.5 rounded-xl text-sm outline-none focus:!border-teal-500" style={inputStyle} />
                    <label className="px-3.5 py-2.5 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 cursor-pointer hover:border-teal-500"
                      style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)', background: 'var(--color-bg)' }}>
                      <Upload size={14} />
                      <span>{uploading ? 'Đang tải...' : 'Tải ảnh'}</span>
                      <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={uploading} />
                    </label>
                  </div>
                </div>
                <label className="flex items-center gap-2.5 py-2.5 cursor-pointer select-none">
                  <input type="checkbox" checked={draft.featured} onChange={(e) => setDraft({ ...draft, featured: e.target.checked })}
                    className="w-4 h-4 accent-teal-600 rounded" />
                  <span className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>Đặt làm dự án nổi bật</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setEditorOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-sm font-medium border cursor-pointer"
                  style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-secondary)' }}>
                  Hủy
                </button>
                <button type="submit" disabled={saving} data-testid="save-project-btn"
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white inline-flex items-center gap-2 transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer"
                  style={{ background: 'linear-gradient(135deg, #0d9488, #14b8a6)' }}>
                  {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  <span>{saving ? 'Đang lưu...' : 'Lưu dự án'}</span>
                </button>
              </div>
            </form>
          )}

          <FadeIn className="flex justify-center gap-3 mb-12 flex-wrap">
            {categories.map((cat) => (
              <button
                key={cat.value}
                onClick={() => setFilter(cat.value)}
                id={`portfolio-filter-${cat.value}`}
                className={`px-5 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                  filter === cat.value ? 'text-white shadow-lg' : 'hover:bg-[var(--color-surface)]'
                }`}
                style={filter === cat.value
                  ? { background: 'linear-gradient(135deg, #0d9488, #14b8a6)' }
                  : { color: 'var(--color-text-secondary)', border: '1px solid var(--color-border)' }
                }
              >
                {t(`portfolio.${cat.value}` as any) || cat.label}
              </button>
            ))}
          </FadeIn>

          {featuredProject && filter === 'all' && (
            <FadeIn className="mb-12">
              <div className={isAdmin ? 'card-static overflow-hidden' : 'card overflow-hidden'}>
                <div className="grid lg:grid-cols-2">
                  <div className="relative h-64 lg:h-auto overflow-hidden">
                    <img
                      src={featuredProject.image}
                      alt={featuredProject.title}
                      className="w-full h-full object-cover object-top transition-transform duration-500 hover:scale-105"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="absolute top-4 left-4">
                      <span className="px-3 py-1 rounded-full text-xs font-bold text-white shadow-md"
                        style={{ background: 'linear-gradient(135deg, #0d9488, #06b6d4)' }}>
                        ⭐ Featured
                      </span>
                    </div>
                  </div>
                  <div className="p-8 flex flex-col justify-center">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <h2 className="text-2xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{featuredProject.title}</h2>
                      {isAdmin && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button type="button" data-testid={`edit-project-${featuredProject.id}`} onClick={() => openEditProject(featuredProject)}
                            className="px-2.5 py-1.5 rounded-lg border text-xs font-semibold text-teal-600 dark:text-teal-400 inline-flex items-center gap-1 hover:bg-[var(--color-bg)] cursor-pointer"
                            style={{ borderColor: 'var(--color-border)' }}>
                            <Edit size={13} /> Sửa
                          </button>
                          {confirmDeleteId === featuredProject.id ? (
                            <button type="button" data-testid={`confirm-delete-project-${featuredProject.id}`} onClick={() => handleDeleteProject(featuredProject.id)}
                              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-red-600 cursor-pointer">
                              Xác nhận
                            </button>
                          ) : (
                            <button type="button" data-testid={`delete-project-${featuredProject.id}`} onClick={() => setConfirmDeleteId(featuredProject.id)}
                              className="px-2.5 py-1.5 rounded-lg border text-xs font-semibold text-red-500 inline-flex items-center gap-1 hover:bg-red-500/10 cursor-pointer"
                              style={{ borderColor: 'rgba(239,68,68,0.25)' }}>
                              <Trash2 size={13} /> Xóa
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                    <p className="mb-6 leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>{featuredProject.description}</p>
                    <div className="flex flex-wrap gap-2 mb-6">
                      {featuredProject.tags.map((tag) => (
                        <span key={tag} className="px-2.5 py-1 rounded-lg text-xs font-medium"
                          style={{ background: 'rgba(20,184,166,0.12)', color: 'var(--color-primary-from)', border: '1px solid rgba(20,184,166,0.25)' }}>
                          {tag}
                        </span>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {featuredProject.github && (
                        <a href={featuredProject.github} target="_blank" rel="noopener noreferrer" className="btn-primary" id="featured-project-github">
                          <Github size={16} />
                          <span>{t('portfolio.view_code')}</span>
                        </a>
                      )}
                      {featuredProject.demo && (
                        <a href={featuredProject.demo} target="_blank" rel="noopener noreferrer" className="btn-secondary" id="featured-project-demo">
                          <ExternalLink size={16} />
                          <span>{t('portfolio.view_project')}</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </FadeIn>
          )}

          <StaggerContainer className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.filter((p) => !(featuredProject && p.id === featuredProject.id && filter === 'all')).map((project) => {
              const cardBody = (
                <div
                  className={`${isAdmin ? 'card-static' : 'card'} overflow-hidden flex flex-col h-full`}
                  id={`project-${project.id}`}
                >
                  <div className="h-56 overflow-hidden relative">
                    <img
                      src={project.image}
                      alt={project.title}
                      className="w-full h-full object-cover object-top transition-transform duration-500 hover:scale-105"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                    <div className="absolute bottom-3 left-3">
                      <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold text-white uppercase shadow-sm"
                        style={{ background: 'linear-gradient(135deg, rgba(20,184,166,0.9), rgba(6,182,212,0.9))' }}>
                        {project.category}
                      </span>
                    </div>
                  </div>
                  <div className="p-5 flex flex-col flex-1">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="font-bold" style={{ color: 'var(--color-text-primary)' }}>{project.title}</h3>
                      {isAdmin && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button type="button" data-testid={`edit-project-${project.id}`} onClick={() => openEditProject(project)}
                            className="px-2 py-1 rounded-lg border text-xs font-semibold text-teal-600 dark:text-teal-400 hover:bg-[var(--color-bg)] cursor-pointer"
                            style={{ borderColor: 'var(--color-border)' }} title="Sửa dự án">
                            Sửa
                          </button>
                          {confirmDeleteId === project.id ? (
                            <button type="button" data-testid={`confirm-delete-project-${project.id}`} onClick={() => handleDeleteProject(project.id)}
                              className="px-2 py-1 rounded-lg text-xs font-semibold text-white bg-red-600 cursor-pointer">
                              Xóa!
                            </button>
                          ) : (
                            <button type="button" data-testid={`delete-project-${project.id}`} onClick={() => setConfirmDeleteId(project.id)}
                              className="px-2 py-1 rounded-lg border text-xs font-semibold text-red-500 hover:bg-red-500/10 cursor-pointer"
                              style={{ borderColor: 'rgba(239,68,68,0.25)' }} title="Xóa dự án">
                              Xóa
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                    <p className="text-sm leading-relaxed flex-1 mb-4" style={{ color: 'var(--color-text-secondary)' }}>{project.description}</p>
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {project.tags.slice(0, 3).map((tag) => (
                        <span key={tag} className="px-2 py-0.5 rounded-md text-xs font-medium"
                          style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)', color: 'var(--color-text-secondary)' }}>
                          {tag}
                        </span>
                      ))}
                      {project.tags.length > 3 && (
                        <span className="px-2 py-0.5 rounded-md text-xs" style={{ color: 'var(--color-text-muted)' }}>
                          +{project.tags.length - 3}
                        </span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      {project.github && (
                        <a href={project.github} target="_blank" rel="noopener noreferrer"
                          className="flex-1 btn-secondary text-sm py-2" id={`project-${project.id}-github`}>
                          <Github size={14} />
                          <span>Code</span>
                        </a>
                      )}
                      {project.demo && (
                        <a href={project.demo} target="_blank" rel="noopener noreferrer"
                          className="flex-1 btn-primary text-sm py-2" id={`project-${project.id}-demo`}>
                          <ExternalLink size={14} />
                          <span>Demo</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              )
              return (
                <StaggerItem key={project.id}>
                  {isAdmin ? cardBody : <Tilt3D max={8} scale={1.02} className="rounded-2xl h-full">{cardBody}</Tilt3D>}
                </StaggerItem>
              )
            })}
          </StaggerContainer>
        </div>
      </div>
    </PageWrapper>
  )
}
