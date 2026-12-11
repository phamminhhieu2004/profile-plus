import { describe, it, expect, vi, beforeEach } from 'vitest'
import { UnauthorizedException } from '@nestjs/common'
import axios from 'axios'
import { JwtAuthGuard, AdminGuard } from './auth.guard'

vi.mock('axios')

function makeCtx(authHeader?: string) {
  const req: any = { headers: authHeader ? { authorization: authHeader } : {} }
  return {
    req,
    ctx: { switchToHttp: () => ({ getRequest: () => req }) } as any,
  }
}

describe('JwtAuthGuard (Supabase + legacy JWT)', () => {
  const jwtService: any = { verify: vi.fn() }
  let env: Record<string, string>
  const configService: any = { get: (k: string) => env[k] }

  beforeEach(() => {
    vi.clearAllMocks()
    env = { SUPABASE_URL: 'https://demo.supabase.co', SUPABASE_ANON_KEY: 'anon' }
  })

  it('rejects missing bearer token', async () => {
    const guard = new JwtAuthGuard(jwtService, configService)
    await expect(guard.canActivate(makeCtx().ctx)).rejects.toBeInstanceOf(UnauthorizedException)
  })

  it('authenticates valid Supabase token and promotes admin email', async () => {
    vi.mocked(axios.get).mockResolvedValueOnce({
      data: {
        id: 'supa-1',
        email: 'phamminhhieu18022004@gmail.com',
        user_metadata: { name: 'Hiếu' },
        app_metadata: {},
      },
    } as any)
    const guard = new JwtAuthGuard(jwtService, configService)
    const { ctx, req } = makeCtx('Bearer supa-token')
    expect(await guard.canActivate(ctx)).toBe(true)
    expect(req.user).toMatchObject({ id: 'supa-1', role: 'ADMIN', name: 'Hiếu' })
    expect(new AdminGuard().canActivate(ctx)).toBe(true)
  })

  it('assigns USER role to regular Supabase accounts', async () => {
    vi.mocked(axios.get).mockResolvedValueOnce({
      data: { id: 'supa-2', email: 'guest@example.com', user_metadata: {}, app_metadata: {} },
    } as any)
    const guard = new JwtAuthGuard(jwtService, configService)
    const { ctx, req } = makeCtx('Bearer supa-token-2')
    expect(await guard.canActivate(ctx)).toBe(true)
    expect(req.user.role).toBe('USER')
    expect(new AdminGuard().canActivate(ctx)).toBe(false)
  })

  it('rejects invalid Supabase token when legacy JWT verify also fails', async () => {
    vi.mocked(axios.get).mockRejectedValueOnce(new Error('401'))
    jwtService.verify.mockImplementationOnce(() => { throw new Error('bad jwt') })
    const guard = new JwtAuthGuard(jwtService, configService)
    await expect(guard.canActivate(makeCtx('Bearer bad').ctx)).rejects.toBeInstanceOf(UnauthorizedException)
  })
})
