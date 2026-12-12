import {
  Controller,
  Post,
  Get,
  Put,
  Body,
  UseGuards,
  Req,
  Res,
  HttpCode,
  Query,
} from '@nestjs/common'
import { AuthService } from './auth.service'
import {
  RegisterDto,
  LoginDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  RefreshTokenDto,
  UpdateProfileDto,
  ChangePasswordDto,
} from './dto/auth.dto'
import { JwtAuthGuard, GoogleAuthGuard, GithubAuthGuard } from './guards/auth.guard'
import { ConfigService } from '@nestjs/config'

@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private configService: ConfigService,
  ) {}

  // ─── Email/Password ────────────────────────────────────────────────────

  @Post('register')
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(dto)
  }

  @Post('login')
  @HttpCode(200)
  async login(@Body() dto: LoginDto) {
    return this.authService.login(dto)
  }

  @Post('refresh')
  @HttpCode(200)
  async refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refreshToken(dto.refreshToken)
  }

  @Post('logout')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  async logout(@Req() req: any, @Body() body: { refreshToken?: string }) {
    return this.authService.logout(req.user.id, body.refreshToken)
  }

  @Post('forgot-password')
  @HttpCode(200)
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto)
  }

  @Post('reset-password')
  @HttpCode(200)
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto)
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getMe(@Req() req: any) {
    return this.authService.getMe(req.user.id)
  }

  @Put('profile')
  @UseGuards(JwtAuthGuard)
  async updateProfile(@Req() req: any, @Body() dto: UpdateProfileDto) {
    return this.authService.updateProfile(req.user.id, dto)
  }

  @Put('change-password')
  @UseGuards(JwtAuthGuard)
  async changePassword(@Req() req: any, @Body() dto: ChangePasswordDto) {
    return this.authService.changePassword(req.user.id, dto)
  }

  private resolveFrontendOrigin(req: any, res?: any): string {
    const allowed = (url: string) =>
      /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(url) ||
      /^https:\/\/([a-z0-9-]+\.)?minhhieudev\.site$/i.test(url) ||
      /^https:\/\/[a-z0-9-]+\.netlify\.app$/i.test(url)
    const cookieHeader: string = req?.headers?.cookie || ''
    const match = cookieHeader.match(/(?:^|;\s*)oauth_origin=([^;]+)/)
    if (match) {
      res?.setHeader?.('Set-Cookie', 'oauth_origin=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax')
      const decoded = decodeURIComponent(match[1])
      if (allowed(decoded)) return decoded
    }
    return (this.configService.get('FRONTEND_URL') || 'http://localhost:5173').replace(/\/$/, '')
  }

  private rememberOriginCookie(queryOrigin: string | undefined, res: any) {
    const clean = (queryOrigin || '').trim().replace(/\/$/, '')
    if (
      clean &&
      (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(clean) ||
        /^https:\/\/([a-z0-9-]+\.)?minhhieudev\.site$/i.test(clean) ||
        /^https:\/\/[a-z0-9-]+\.netlify\.app$/i.test(clean))
    ) {
      res.setHeader('Set-Cookie', `oauth_origin=${encodeURIComponent(clean)}; Path=/; Max-Age=300; HttpOnly; SameSite=Lax`)
    }
  }

  // ─── Google OAuth ──────────────────────────────────────────────────────

  @Get('google')
  @UseGuards(GoogleAuthGuard)
  async googleAuth() {
    // Redirects to Google
  }

  @Get('google/start')
  googleStart(@Query('origin') origin: string | undefined, @Res() res: any) {
    this.rememberOriginCookie(origin, res)
    res.redirect('/api/auth/google')
  }

  @Get('google/callback')
  @UseGuards(GoogleAuthGuard)
  async googleCallback(@Req() req: any, @Res() res: any) {
    const tokens = await this.authService.handleOAuthLogin(req.user)
    const frontendUrl = this.resolveFrontendOrigin(req, res)
    const params = new URLSearchParams({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: JSON.stringify(tokens.user),
    })
    res.redirect(`${frontendUrl}/auth/callback?${params.toString()}`)
  }

  // ─── GitHub OAuth ──────────────────────────────────────────────────────

  @Get('github')
  @UseGuards(GithubAuthGuard)
  async githubAuth() {
    // Redirects to GitHub
  }

  @Get('github/start')
  githubStart(@Query('origin') origin: string | undefined, @Res() res: any) {
    this.rememberOriginCookie(origin, res)
    res.redirect('/api/auth/github')
  }

  @Get('github/callback')
  @UseGuards(GithubAuthGuard)
  async githubCallback(@Req() req: any, @Res() res: any) {
    const tokens = await this.authService.handleOAuthLogin(req.user)
    const frontendUrl = this.resolveFrontendOrigin(req, res)
    const params = new URLSearchParams({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: JSON.stringify(tokens.user),
    })
    res.redirect(`${frontendUrl}/auth/callback?${params.toString()}`)
  }

  // ─── Telegram OAuth ────────────────────────────────────────────────────

  @Post('telegram')
  @HttpCode(200)
  async telegramLogin(@Body() telegramData: any) {
    return this.authService.handleTelegramLogin(telegramData)
  }
}
