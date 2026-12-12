import { supabase, isSupabaseConfigured } from './supabase'
import projectProfilePlus from '../assets/projects/project-profile-plus.png'
import projectProfilePremium from '../assets/projects/project-profile-premium.png'
import projectPortfolio from '../assets/projects/project-portfolio.png'
import projectMyProfile from '../assets/projects/project-my-profile.png'
import projectLoveyou from '../assets/projects/project-loveyou.png'
import heroImg from '../assets/picture1.jpg'

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

// ─── Media Upload (Supabase Storage bucket "media") ─────────────────────────

export async function uploadMediaFiles(files: FileList | File[]): Promise<string[]> {
  if (!isSupabaseConfigured) throw new Error('Chưa cấu hình Supabase Storage')
  const list = Array.from(files)
  const urls: string[] = []
  for (const file of list) {
    const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin'
    const filePath = `uploads/${Date.now()}-${Math.random().toString(36).slice(2, 9)}.${ext}`
    const { error } = await supabase.storage.from('media').upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    })
    if (error) throw new Error(error.message || 'Tải tệp lên thất bại')
    const { data } = supabase.storage.from('media').getPublicUrl(filePath)
    urls.push(data.publicUrl)
  }
  return urls
}

// ─── Blog Posts (public.blog_posts) ─────────────────────────────────────────

export interface BlogPostRecord {
  id: string
  slug: string
  title: string
  excerpt: string
  content: string
  date: string
  readTime: number
  tags: string[]
  imageUrl?: string
  image?: string
  mediaUrls: string[]
  featured: boolean
}

export const DEFAULT_BLOG_POSTS: BlogPostRecord[] = [
  {
    id: 'f918c5a7-ce62-496a-8720-c7e29d994e5a',
    title: 'Giới thiệu về Google Gemini AI: Hướng dẫn cho developer',
    slug: 'gioi-thieu-ve-google-gemini-ai-huong-dan-cho-developer',
    excerpt: 'Tìm hiểu về Gemini API của Google, cách tích hợp vào ứng dụng, streaming response và các use case phổ biến.',
    content: 'Google Gemini là model AI mạnh mẽ với khả năng xử lý đa phương thức...',
    date: '2026-10-15',
    readTime: 10,
    tags: ['Gemini', 'AI', 'Google'],
    image: heroImg,
    imageUrl: '/assets/picture1.jpg',
    mediaUrls: [],
    featured: true,
  },
]

function mapBlogRow(row: any): BlogPostRecord {
  const created = row.created_at ? String(row.created_at).slice(0, 10) : new Date().toISOString().slice(0, 10)
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt || '',
    content: row.content || '',
    tags: Array.isArray(row.tags) ? row.tags : [],
    imageUrl: row.image_url || undefined,
    mediaUrls: Array.isArray(row.media_urls) ? row.media_urls : [],
    featured: Boolean(row.featured),
    readTime: Number(row.read_time) || 5,
    date: created,
  }
}

export async function listBlogPosts(): Promise<BlogPostRecord[]> {
  if (!isSupabaseConfigured) return DEFAULT_BLOG_POSTS
  const { data, error } = await supabase
    .from('blog_posts')
    .select('*')
    .order('featured', { ascending: false })
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return (data || []).map(mapBlogRow)
}

export async function getBlogPost(idOrSlug: string): Promise<BlogPostRecord | null> {
  if (!isSupabaseConfigured) {
    return DEFAULT_BLOG_POSTS.find((p) => p.id === idOrSlug || p.slug === idOrSlug) || null
  }
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrSlug)
  const query = supabase.from('blog_posts').select('*')
  const { data, error } = isUuid
    ? await query.or(`id.eq.${idOrSlug},slug.eq.${idOrSlug}`).maybeSingle()
    : await query.eq('slug', idOrSlug).maybeSingle()
  if (error) throw new Error(error.message)
  return data ? mapBlogRow(data) : null
}

export interface UpsertBlogInput {
  title: string
  slug?: string
  excerpt?: string
  content: string
  tags: string[]
  imageUrl?: string
  mediaUrls?: string[]
  featured?: boolean
  readTime?: number
}

export async function createBlogPost(input: UpsertBlogInput): Promise<BlogPostRecord> {
  if (!isSupabaseConfigured) throw new Error('Chưa cấu hình Supabase')
  let baseSlug = slugify(input.slug || input.title)
  if (!baseSlug) baseSlug = `post-${Date.now()}`
  const existing = await supabase.from('blog_posts').select('id').eq('slug', baseSlug).maybeSingle()
  if (existing.data) baseSlug = `${baseSlug}-${Date.now().toString().slice(-4)}`

  const { data, error } = await supabase
    .from('blog_posts')
    .insert({
      title: input.title.trim(),
      slug: baseSlug,
      excerpt: (input.excerpt || input.title).trim().slice(0, 240),
      content: input.content.trim(),
      tags: input.tags || [],
      image_url: input.imageUrl?.trim() || null,
      media_urls: input.mediaUrls || [],
      featured: Boolean(input.featured),
      read_time: Number(input.readTime) || 5,
    })
    .select('*')
    .single()
  if (error || !data) throw new Error(error?.message || 'Không thể tạo bài viết (kiểm tra quyền Admin)')
  return mapBlogRow(data)
}

export async function updateBlogPost(id: string, input: UpsertBlogInput): Promise<BlogPostRecord> {
  if (!isSupabaseConfigured) throw new Error('Chưa cấu hình Supabase')
  let nextSlug = input.slug ? slugify(input.slug) : slugify(input.title)
  if (!nextSlug) nextSlug = `post-${Date.now()}`
  const clash = await supabase.from('blog_posts').select('id').eq('slug', nextSlug).neq('id', id).maybeSingle()
  if (clash.data) nextSlug = `${nextSlug}-${Date.now().toString().slice(-4)}`

  const { data, error } = await supabase
    .from('blog_posts')
    .update({
      title: input.title.trim(),
      slug: nextSlug,
      excerpt: (input.excerpt || input.title).trim().slice(0, 240),
      content: input.content.trim(),
      tags: input.tags || [],
      image_url: input.imageUrl?.trim() || null,
      media_urls: input.mediaUrls || [],
      featured: Boolean(input.featured),
      read_time: Number(input.readTime) || 5,
    })
    .eq('id', id)
    .select('*')
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) throw new Error('Không tìm thấy bài viết hoặc tài khoản không có quyền Admin trên Supabase')
  return mapBlogRow(data)
}

export async function deleteBlogPost(id: string): Promise<void> {
  if (!isSupabaseConfigured) throw new Error('Chưa cấu hình Supabase')
  const { data, error } = await supabase.from('blog_posts').delete().eq('id', id).select('id')
  if (error) throw new Error(error.message)
  if (!data || data.length === 0) {
    throw new Error('Không xóa được bài viết (hãy đăng nhập bằng tài khoản Admin trên Supabase)')
  }
}

// ─── Projects (public.projects) ─────────────────────────────────────────────

export interface ProjectRecord {
  id: string
  slug: string
  title: string
  description: string
  tags: string[]
  category: 'fullstack' | 'web' | 'desktop'
  github?: string
  demo?: string
  image: string
  imageUrl?: string
  featured: boolean
  sortOrder: number
}

const BUNDLED_PROJECT_IMAGES: Record<string, string> = {
  'profile-plus': projectProfilePlus,
  'profile-premium': projectProfilePremium,
  portfolio: projectPortfolio,
  'my-profile': projectMyProfile,
  loveyou: projectLoveyou,
}

export const DEFAULT_PROJECTS: ProjectRecord[] = [
  {
    id: 'profile-plus',
    slug: 'profile-plus',
    title: 'Profile Plus (Minh Hieu Dev)',
    description: 'Website cá nhân full-stack cao cấp: React 19, NestJS, tích hợp AI Chatbot Gemini, tra cứu thời tiết real-time, đa ngôn ngữ và tối ưu SEO.',
    tags: ['React 19', 'NestJS', 'TypeScript', 'TailwindCSS', 'Gemini AI', 'Vite'],
    category: 'fullstack',
    github: 'https://github.com/phamminhhieu2004/profile-plus',
    demo: 'https://minhhieudev.site',
    image: projectProfilePlus,
    featured: true,
    sortOrder: 1,
  },
  {
    id: 'profile-premium',
    slug: 'profile-premium',
    title: 'Profile Premium',
    description: 'Nền tảng portfolio cao cấp triển khai trực tiếp trên Vercel với thiết kế UI/UX hiện đại, hoạt ảnh mượt mà và tương tác tối ưu.',
    tags: ['React', 'TypeScript', 'TailwindCSS', 'Framer Motion', 'Vercel'],
    category: 'web',
    github: 'https://github.com/phamminhhieu2004/profile-premium',
    demo: 'https://profile-premium.vercel.app',
    image: projectProfilePremium,
    featured: false,
    sortOrder: 2,
  },
  {
    id: 'portfolio',
    slug: 'portfolio',
    title: 'Personal Portfolio',
    description: 'Website hồ sơ năng lực cá nhân giới thiệu hành trình học tập tại ICTU, kỹ năng lập trình phần mềm và các dự án tiêu biểu.',
    tags: ['Next.js 16', 'TypeScript', 'TailwindCSS', 'Three.js 3D', 'WebGL'],
    category: 'web',
    github: 'https://github.com/phamminhhieu2004/portfolio',
    demo: 'https://portfolio-pham-minh-hieu.vercel.app',
    image: projectPortfolio,
    featured: false,
    sortOrder: 3,
  },
  {
    id: 'my-profile',
    slug: 'my-profile',
    title: 'My Profile',
    description: 'Website profile cá nhân đầu tay xây dựng với giao diện responsive thân thiện, bố cục gọn gàng giới thiệu thông tin và liên hệ.',
    tags: ['HTML5', 'CSS3', 'JavaScript', 'Responsive Web'],
    category: 'web',
    github: 'https://github.com/phamminhhieu2004/my-profile',
    demo: 'https://github.com/phamminhhieu2004/my-profile',
    image: projectMyProfile,
    featured: false,
    sortOrder: 4,
  },
  {
    id: 'loveyou',
    slug: 'loveyou',
    title: 'LoveYou App (Interactive Web & C#)',
    description: 'Ứng dụng tương tác với giao diện lãng mạn độc đáo, khung mô phỏng điện thoại, hiệu ứng hoạt họa và âm nhạc thổ lộ cảm xúc.',
    tags: ['HTML5', 'CSS3 Animation', 'JavaScript', 'C# .NET'],
    category: 'desktop',
    github: 'https://github.com/phamminhhieu2004/loveyou',
    image: projectLoveyou,
    featured: false,
    sortOrder: 5,
  },
]

function mapProjectRow(row: any): ProjectRecord {
  const customImg = row.image_url ? String(row.image_url) : undefined
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description || '',
    tags: Array.isArray(row.tags) ? row.tags : [],
    category: (['fullstack', 'web', 'desktop'].includes(row.category) ? row.category : 'web') as ProjectRecord['category'],
    github: row.github || undefined,
    demo: row.demo || undefined,
    imageUrl: customImg,
    image: customImg || BUNDLED_PROJECT_IMAGES[row.slug] || projectProfilePlus,
    featured: Boolean(row.featured),
    sortOrder: Number(row.sort_order) || 0,
  }
}

export async function listProjects(): Promise<ProjectRecord[]> {
  if (!isSupabaseConfigured) return DEFAULT_PROJECTS
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .order('featured', { ascending: false })
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return data && data.length > 0 ? data.map(mapProjectRow) : DEFAULT_PROJECTS
}

export interface UpsertProjectInput {
  title: string
  slug?: string
  description: string
  tags: string[]
  category: 'fullstack' | 'web' | 'desktop'
  github?: string
  demo?: string
  imageUrl?: string
  featured?: boolean
  sortOrder?: number
}

export async function createProject(input: UpsertProjectInput): Promise<ProjectRecord> {
  if (!isSupabaseConfigured) throw new Error('Chưa cấu hình Supabase')
  let baseSlug = slugify(input.slug || input.title)
  if (!baseSlug) baseSlug = `project-${Date.now()}`
  const clash = await supabase.from('projects').select('id').eq('slug', baseSlug).maybeSingle()
  if (clash.data) baseSlug = `${baseSlug}-${Date.now().toString().slice(-4)}`

  const { data, error } = await supabase
    .from('projects')
    .insert({
      slug: baseSlug,
      title: input.title.trim(),
      description: input.description.trim(),
      tags: input.tags || [],
      category: input.category,
      github: input.github?.trim() || null,
      demo: input.demo?.trim() || null,
      image_url: input.imageUrl?.trim() || null,
      featured: Boolean(input.featured),
      sort_order: Number(input.sortOrder) || 0,
    })
    .select('*')
    .single()
  if (error || !data) throw new Error(error?.message || 'Không thể thêm dự án')
  return mapProjectRow(data)
}

export async function updateProject(id: string, input: UpsertProjectInput): Promise<ProjectRecord> {
  if (!isSupabaseConfigured) throw new Error('Chưa cấu hình Supabase')
  const { data, error } = await supabase
    .from('projects')
    .update({
      title: input.title.trim(),
      description: input.description.trim(),
      tags: input.tags || [],
      category: input.category,
      github: input.github?.trim() || null,
      demo: input.demo?.trim() || null,
      image_url: input.imageUrl?.trim() || null,
      featured: Boolean(input.featured),
      ...(input.sortOrder !== undefined && { sort_order: Number(input.sortOrder) || 0 }),
    })
    .eq('id', id)
    .select('*')
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) throw new Error('Không thể cập nhật dự án (kiểm tra quyền Admin)')
  return mapProjectRow(data)
}

export async function deleteProject(id: string): Promise<void> {
  if (!isSupabaseConfigured) throw new Error('Chưa cấu hình Supabase')
  const { data, error } = await supabase.from('projects').delete().eq('id', id).select('id')
  if (error) throw new Error(error.message)
  if (!data || data.length === 0) throw new Error('Không xóa được dự án (kiểm tra quyền Admin)')
}

// ─── Site Content (public.site_content: "about", "spotify") ─────────────────

export interface EducationItem {
  period: string
  institution: string
  major: string
  details: string[]
}

export interface ExperienceItem {
  period: string
  role: string
  type: string
  details: string[]
}

export interface AboutContent {
  name: string
  role: string
  location: string
  phone: string
  telegram: string
  badge: string
  bio: string
  interests: string[]
  education: EducationItem[]
  experience: ExperienceItem[]
}

export const DEFAULT_ABOUT: AboutContent = {
  name: 'Phạm Minh Hiếu',
  role: 'Backend Developer & Automotive Engineer',
  location: 'Thái Nguyên, Việt Nam',
  phone: '0989 770 905',
  telegram: '@minhhieudev',
  badge: 'Open to work ✓',
  bio: 'Kết hợp chuyên môn kỹ thuật ô tô với kỹ năng phát triển phần mềm hiện đại. Tôi xây dựng các hệ thống backend ổn định với Spring Boot, FastAPI và Node.js, song song nghiên cứu chẩn đoán ECU/OBD và công nghệ xe điện hóa.',
  interests: ['Lập trình Backend', 'Kỹ thuật Ô tô', 'Trí tuệ nhân tạo', 'Sản xuất âm nhạc', 'Du lịch khám phá'],
  education: [
    {
      period: '2022 – Hiện tại',
      institution: 'ICTU – Đại học Công nghệ Thông tin và Truyền thông',
      major: 'Công nghệ Kỹ thuật Ô tô',
      details: [
        'Hệ thống ô tô, quản lý động cơ và gầm máy',
        'Chẩn đoán lỗi qua cổng OBD, phân tích tín hiệu ECU',
        'Công nghệ xe điện hóa (EV) và xe Hybrid hiện đại',
        'Song song phát triển phần mềm backend',
      ],
    },
    {
      period: '2019 – 2022',
      institution: 'THPT Phổ Yên, Thái Nguyên',
      major: 'Lớp CBA5',
      details: [],
    },
  ],
  experience: [
    {
      period: '2022 – Hiện tại',
      role: 'Backend Developer',
      type: 'Dự án cá nhân & Freelance',
      details: [
        'Thiết kế và phát triển RESTful API với Spring Boot, FastAPI, Node.js',
        'Tích hợp và xử lý dữ liệu ô tô, kết nối phần cứng – phần mềm',
        'Nghiên cứu Machine Learning với TensorFlow',
        'Hoạt động sáng tạo âm nhạc: Producer & DJ',
      ],
    },
    {
      period: '2020 – 2021',
      role: 'Social Media Services',
      type: 'Freelance',
      details: [
        'Cung cấp dịch vụ tối ưu tương tác mạng xã hội',
        'Hỗ trợ bảo mật và mở khóa tài khoản',
      ],
    },
  ],
}

export async function getAboutContent(): Promise<AboutContent> {
  if (!isSupabaseConfigured) return DEFAULT_ABOUT
  const { data, error } = await supabase.from('site_content').select('value').eq('key', 'about').maybeSingle()
  if (error || !data?.value) return DEFAULT_ABOUT
  const v = data.value as Partial<AboutContent>
  return {
    ...DEFAULT_ABOUT,
    ...v,
    interests: Array.isArray(v.interests) ? v.interests : DEFAULT_ABOUT.interests,
    education: Array.isArray(v.education) ? v.education : DEFAULT_ABOUT.education,
    experience: Array.isArray(v.experience) ? v.experience : DEFAULT_ABOUT.experience,
  }
}

export async function saveAboutContent(content: AboutContent): Promise<AboutContent> {
  if (!isSupabaseConfigured) throw new Error('Chưa cấu hình Supabase')
  const { data, error } = await supabase
    .from('site_content')
    .upsert({ key: 'about', value: content }, { onConflict: 'key' })
    .select('value')
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) throw new Error('Không thể lưu thông tin giới thiệu (kiểm tra quyền Admin)')
  return content
}

export const DEFAULT_SPOTIFY_EMBED = 'playlist/37i9dQZF1DWWQRwui0ExPn'

export async function getSpotifyEmbedPath(): Promise<string> {
  if (!isSupabaseConfigured) return DEFAULT_SPOTIFY_EMBED
  const { data, error } = await supabase.from('site_content').select('value').eq('key', 'spotify').maybeSingle()
  if (error || !data?.value) return DEFAULT_SPOTIFY_EMBED
  const path = (data.value as { embedPath?: string })?.embedPath
  return path && typeof path === 'string' ? path : DEFAULT_SPOTIFY_EMBED
}

export async function saveSpotifyEmbedPath(embedPath: string): Promise<string> {
  if (!isSupabaseConfigured) throw new Error('Chưa cấu hình Supabase')
  const { data, error } = await supabase
    .from('site_content')
    .upsert({ key: 'spotify', value: { embedPath } }, { onConflict: 'key' })
    .select('value')
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) throw new Error('Không thể lưu playlist Spotify (kiểm tra quyền Admin)')
  return embedPath
}

// ─── Contact Messages (public.contact_messages) ─────────────────────────────

export async function insertContactMessage(payload: {
  name: string
  email: string
  subject: string
  message: string
}): Promise<boolean> {
  if (!isSupabaseConfigured) return false
  const { error } = await supabase.from('contact_messages').insert({
    name: payload.name.trim(),
    email: payload.email.trim(),
    subject: payload.subject.trim(),
    message: payload.message.trim(),
  })
  if (error) throw new Error(error.message)
  return true
}
