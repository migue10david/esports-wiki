import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { RefreshTokenCleanupService } from './refresh-token-cleanup.service';

@Module({
  // Secrets are passed per sign/verify call, so the empty options are intended.
  imports: [JwtModule.register({}), UsersModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtAuthGuard,
    RolesGuard,
    RefreshTokenCleanupService,
  ],
  exports: [JwtModule, JwtAuthGuard, RolesGuard, RefreshTokenCleanupService],
})
export class AuthModule {}
