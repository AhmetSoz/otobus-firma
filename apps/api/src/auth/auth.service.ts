import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../infra/prisma/prisma.service';
import { RegisterInput, LoginInput } from '@otobus/validators';
import { User, UserRole } from '@otobus/db';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import * as crypto from 'crypto';

export interface TokenPayload {
  sub: string;
  email: string;
  role: UserRole;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  /** Kullanıcı kaydı. Parola bcryptjs ile hashlenir. */
  async register(input: RegisterInput): Promise<Omit<User, 'passwordHash'>> {
    const existing = await this.prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
    });

    if (existing) {
      throw new ConflictException('Bu e-posta adresi zaten kullanımda');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(input.password, salt);

    const user = await this.prisma.user.create({
      data: {
        email: input.email.toLowerCase(),
        passwordHash,
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone || null,
        role: UserRole.CUSTOMER,
      },
    });

    const { passwordHash: _, ...result } = user;
    return result;
  }

  /** Kullanıcı girişi. Parola doğrulanır, access ve refresh token üretilir. */
  async login(input: LoginInput) {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
    });

    if (!user) {
      throw new UnauthorizedException('E-posta adresi veya şifre hatalı');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Hesabınız aktif değil');
    }

    const isMatch = await bcrypt.compare(input.password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('E-posta adresi veya şifre hatalı');
    }

    return this.generateTokens(user);
  }

  /** Refresh token ile yeni access ve refresh token çifti üretir (Token rotation). */
  async refresh(refreshToken: string) {
    const refreshSecret = this.config.get<string>('JWT_REFRESH_SECRET');
    if (!refreshSecret) {
      throw new Error('JWT_REFRESH_SECRET ortam değişkeni bulunamadı');
    }

    try {
      jwt.verify(refreshToken, refreshSecret);
    } catch {
      throw new UnauthorizedException('Geçersiz veya süresi dolmuş refresh token');
    }

    const tokenHash = this.hashToken(refreshToken);
    const storedToken = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!storedToken || storedToken.revokedAt || storedToken.expiresAt < new Date()) {
      throw new UnauthorizedException('Geçersiz, iptal edilmiş veya süresi dolmuş refresh token');
    }

    // Eski refresh token'ı iptal et (Rotate)
    await this.prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: { revokedAt: new Date() },
    });

    if (!storedToken.user.isActive) {
      throw new UnauthorizedException('Kullanıcı hesabı aktif değil');
    }

    // Yeni token çifti üret
    return this.generateTokens(storedToken.user);
  }

  /** Kullanıcı çıkışı. İlgili refresh token iptal edilir. */
  async logout(refreshToken: string): Promise<void> {
    const tokenHash = this.hashToken(refreshToken);
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  /** Kullanıcı id'sine göre profil bilgilerini döner. */
  async getProfile(userId: string): Promise<Omit<User, 'passwordHash'>> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new UnauthorizedException('Kullanıcı bulunamadı');
    }

    const { passwordHash: _, ...result } = user;
    return result;
  }

  /** Token çifti (Access + Refresh) üreten yardımcı metod. */
  private async generateTokens(user: User) {
    const accessSecret = this.config.get<string>('JWT_SECRET');
    const refreshSecret = this.config.get<string>('JWT_REFRESH_SECRET');
    const accessTtl = Number(this.config.get<number>('JWT_ACCESS_TTL', 900));
    const refreshTtl = Number(this.config.get<number>('JWT_REFRESH_TTL', 1209600));

    if (!accessSecret || !refreshSecret) {
      throw new Error('JWT_SECRET veya JWT_REFRESH_SECRET ortam değişkenleri tanımlı değil');
    }

    const payload: TokenPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const accessToken = jwt.sign(payload, accessSecret, { expiresIn: accessTtl });
    
    // Her refresh token'ı benzersiz kılmak için payload'a rastgele jti ekliyoruz
    const refreshToken = jwt.sign(
      { ...payload, jti: crypto.randomBytes(16).toString('hex') },
      refreshSecret,
      { expiresIn: refreshTtl },
    );

    const tokenHash = this.hashToken(refreshToken);
    
    // Refresh token'ı DB'ye kaydet
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt: new Date(Date.now() + refreshTtl * 1000),
      },
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: accessTtl,
    };
  }

  /** Token'ı DB'de saklamak üzere SHA-256 ile hashler. */
  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }
}
