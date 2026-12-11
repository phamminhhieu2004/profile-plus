import { Injectable } from '@nestjs/common'
import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common'
import { AuthGuard } from '@nestjs/passport'
import { ConfigService } from '@nestjs/config'
import { JwtService } from '@nestjs/jwt'
import { PrismaClient } from '@prisma/client'
import axios from 'axios'

const prisma = new PrismaClient()
const ADMIN_EMAILS = ['phamminhhieu18022004@gmail.com']

/**
 * Accepts either a Supabase access token (verified against SUPABASE_URL/auth/v1/user)
 * or a legacy backend-issued JWT, so the admin blog endpoints work with Supabase Auth
 * while keeping existing backend tests green.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') { }
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) { }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest()
    const header: string = req.headers?.authorization || ''
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : ''
    if (!token) throw new UnauthorizedException()

    const supabaseUrl = (this.configService.get<string>('SUPABASE_URL') || '').trim().replace(/\/$/, '')
    const supabaseKey = (this.configService.get<string>('SUPABASE_ANON_KEY') || '').trim()
    if (supabaseUrl && supabaseKey) {
      try {
        const res = await axios.get(`${supabaseUrl}/auth/v1/user`, {
          headers: { Authorization: `Bearer ${token}`, apikey: supabaseKey },
          timeout: 5000,
        })
        const u = res.data
        const email: string | undefined = u?.email
        const isAdmin =
          u?.app_metadata?.role === 'admin' ||
          (email ? ADMIN_EMAILS.includes(email.toLowerCase()) : false)
        req.user = {
          id: u.id,
          email,
          role: isAdmin ? 'ADMIN' : 'USER',
          name: u?.user_metadata?.name || u?.user_metadata?.full_name,
          avatar: u?.user_metadata?.avatar || u?.user_metadata?.avatar_url,
        }
        return true
      } catch {
        // Fall through to legacy JWT check
      }
    }

    try {
      const secret = this.configService.get<string>('JWT_SECRET') || 'fallback_secret'
      const payload = this.jwtService.verify<{ sub: string; email: string; role: string }>(token, { secret })
      const user = await prisma.user.findUnique({ where: { id: payload.sub } })
      if (!user) throw new UnauthorizedException()
      req.user = { id: user.id, email: user.email, role: user.role, name: user.name, avatar: user.avatar }
      return true
    } catch {
      throw new UnauthorizedException()
    }
  }
}

@Injectable()
export class GoogleAuthGuard extends AuthGuard('google') { }

@Injectable()
export class GithubAuthGuard extends AuthGuard('github') { }

@Injectable()
export class AdminGuard {
  canActivate(context: any): boolean {
    const request = context.switchToHttp().getRequest()
    const user = request.user
    if (!user || user.role !== 'ADMIN') {
      return false
    }
    return true
  }
}

