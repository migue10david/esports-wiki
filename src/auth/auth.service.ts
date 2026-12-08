import {
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { createHash, randomUUID } from 'crypto';
import { and, eq, isNull } from 'drizzle-orm';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import type { Response } from 'express';
import { DRIZZLE } from '../db/db.provider';
import { isUniqueViolation } from '../db/errors/is-unique-violation';
import { refreshToken } from '../db/schema';
import { UserRow, UsersService } from '../users/users.service';
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from './auth.constants';
import type { AuthTokens, JwtPayload } from './auth.types';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

const BCRYPT_ROUNDS = 12;

@Injectable()
export class AuthService {
  constructor(
    @Inject(DRIZZLE) private readonly db: PostgresJsDatabase,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
  ) {}

  setTokenCookies(res: Response, tokens: AuthTokens): void {
    const secure = this.isProduction();
    const baseOptions = { httpOnly: true, secure, sameSite: 'lax' as const };

    res.cookie(ACCESS_TOKEN_COOKIE, tokens.accessToken, {
      ...baseOptions,
      maxAge: this.accessTtlSeconds * 1000,
    });

    res.cookie(REFRESH_TOKEN_COOKIE, tokens.refreshToken, {
      ...baseOptions,
      maxAge: this.refreshTtlSeconds * 1000,
    });
  }

  clearTokenCookies(res: Response): void {
    const secure = this.isProduction();
    const baseOptions = { httpOnly: true, secure, sameSite: 'lax' as const };

    res.clearCookie(ACCESS_TOKEN_COOKIE, baseOptions);
    res.clearCookie(REFRESH_TOKEN_COOKIE, baseOptions);
  }

  async register(dto: RegisterDto): Promise<AuthTokens> {
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

    let user: UserRow;

    try {
      user = await this.usersService.create({
        name: dto.name.trim(),
        email: dto.email,
        passwordHash,
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('Email already in use');
      }

      throw error;
    }

    return this.createSession(user, randomUUID());
  }

  async login(dto: LoginDto): Promise<AuthTokens> {
    const user = await this.usersService.findByEmail(dto.email);

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordMatch = await bcrypt.compare(dto.password, user.passwordHash);

    if (!passwordMatch) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.createSession(user, randomUUID());
  }

  async refreshTokens(rawToken: string | undefined): Promise<AuthTokens> {
    if (!rawToken) {
      throw new UnauthorizedException('Missing refresh token');
    }

    let payload: JwtPayload;

    try {
      payload = this.jwtService.verify<JwtPayload>(rawToken, {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const [current] = await this.db
      .select()
      .from(refreshToken)
      .where(eq(refreshToken.tokenHash, hashToken(rawToken)))
      .limit(1);

    if (!current) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (current.revokedAt) {
      await this.revokeFamily(current.familyId);
      throw new UnauthorizedException('Refresh token reuse detected');
    }

    if (current.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException('Refresh token expired');
    }

    const user = await this.usersService.findById(payload.sub);

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    return this.db.transaction(async (tx) => {
      const tokens = this.signTokens(user.id, user.email, user.role);

      const [created] = await tx
        .insert(refreshToken)
        .values({
          userId: user.id,
          tokenHash: hashToken(tokens.refreshToken),
          familyId: current.familyId,
          expiresAt: this.refreshExpiresAt(),
        })
        .returning({ id: refreshToken.id });

      const rotated = await tx
        .update(refreshToken)
        .set({ revokedAt: new Date(), replacedByTokenId: created.id })
        .where(
          and(eq(refreshToken.id, current.id), isNull(refreshToken.revokedAt)),
        )
        .returning({ id: refreshToken.id });

      if (rotated.length === 0) {
        throw new UnauthorizedException('Refresh token already used');
      }

      return tokens;
    });
  }

  async logout(rawToken: string | undefined): Promise<void> {
    if (!rawToken) {
      return;
    }

    await this.db
      .update(refreshToken)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(refreshToken.tokenHash, hashToken(rawToken)),
          isNull(refreshToken.revokedAt),
        ),
      );
  }

  private async createSession(
    user: UserRow,
    familyId: string,
  ): Promise<AuthTokens> {
    const tokens = this.signTokens(user.id, user.email, user.role);

    await this.db.insert(refreshToken).values({
      userId: user.id,
      tokenHash: hashToken(tokens.refreshToken),
      familyId,
      expiresAt: this.refreshExpiresAt(),
    });

    return tokens;
  }

  private async revokeFamily(familyId: string): Promise<void> {
    await this.db
      .update(refreshToken)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(refreshToken.familyId, familyId),
          isNull(refreshToken.revokedAt),
        ),
      );
  }

  private signTokens(
    userId: string,
    email: string,
    role: UserRow['role'],
  ): AuthTokens {
    const payload: JwtPayload = { sub: userId, email, role };

    // A JWT is deterministic: the same payload signed in the same second is
    // byte-identical. `jti` gives every token a unique id so two logins (or a
    // rotation) never produce the same refresh token and collide on the
    // unique index over `token_hash`.
    const accessToken = this.jwtService.sign(payload, {
      secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
      expiresIn: this.accessTtlSeconds,
      jwtid: randomUUID(),
    });

    const refreshTokenValue = this.jwtService.sign(payload, {
      secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      expiresIn: this.refreshTtlSeconds,
      jwtid: randomUUID(),
    });

    return { accessToken, refreshToken: refreshTokenValue };
  }

  private refreshExpiresAt(): Date {
    return new Date(Date.now() + this.refreshTtlSeconds * 1000);
  }

  private isProduction(): boolean {
    return this.configService.getOrThrow<string>('NODE_ENV') === 'production';
  }

  private get accessTtlSeconds(): number {
    return this.configService.getOrThrow<number>('JWT_ACCESS_TTL_SECONDS');
  }

  private get refreshTtlSeconds(): number {
    return this.configService.getOrThrow<number>('JWT_REFRESH_TTL_SECONDS');
  }
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
