import { Controller, Post, Get, Body, Req, Res, UseGuards, UsePipes, UnauthorizedException } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { ConfigService } from '@nestjs/config';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { registerSchema, RegisterInput, loginSchema, LoginInput } from '@otobus/validators';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Post('register')
  @ApiOperation({ summary: 'Kullanıcı kaydı oluşturur' })
  @UsePipes(new ZodValidationPipe(registerSchema))
  async register(@Body() input: RegisterInput) {
    return this.authService.register(input);
  }

  @Post('login')
  @ApiOperation({ summary: 'Kullanıcı girişi yapar ve token çifti üretir' })
  @UsePipes(new ZodValidationPipe(loginSchema))
  async login(
    @Body() input: LoginInput,
    @Res({ passthrough: true }) res: Response,
  ) {
    const tokens = await this.authService.login(input);
    this.setRefreshTokenCookie(res, tokens.refreshToken);
    return {
      accessToken: tokens.accessToken,
      expiresIn: tokens.expiresIn,
    };
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Refresh token ile yeni access ve refresh token üretir' })
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const oldRefreshToken = req.cookies.refresh_token;
    if (!oldRefreshToken) {
      throw new UnauthorizedException('Refresh token bulunamadı');
    }
    const tokens = await this.authService.refresh(oldRefreshToken);
    this.setRefreshTokenCookie(res, tokens.refreshToken);
    return {
      accessToken: tokens.accessToken,
      expiresIn: tokens.expiresIn,
    };
  }

  @Post('logout')
  @ApiOperation({ summary: 'Kullanıcı çıkışı yapar' })
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken = req.cookies.refresh_token;
    if (refreshToken) {
      await this.authService.logout(refreshToken);
    }
    res.clearCookie('refresh_token', {
      httpOnly: true,
      secure: this.config.get<string>('NODE_ENV') === 'production',
      sameSite: 'lax',
    });
    return { message: 'Başarıyla çıkış yapıldı' };
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Giriş yapmış kullanıcının profil bilgilerini döner' })
  @UseGuards(JwtAuthGuard)
  async getProfile(@Req() req: Request & { user: { sub: string } }) {
    const userId = req.user.sub;
    return this.authService.getProfile(userId);
  }

  /** Yardımcı metod: refresh_token cookie set etme */
  private setRefreshTokenCookie(res: Response, token: string) {
    const refreshTtl = Number(this.config.get<number>('JWT_REFRESH_TTL', 1209600));
    res.cookie('refresh_token', token, {
      httpOnly: true,
      secure: this.config.get<string>('NODE_ENV') === 'production',
      sameSite: 'lax',
      maxAge: refreshTtl * 1000,
    });
  }
}
