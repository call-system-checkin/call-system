import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { RegisterGuestDto, RegisterOperatorDto } from './dtos/register.dto';
import { LoginGuestDto, LoginOperatorDto, UpdateFcmTokenDto } from './dtos/login.dto';
import { UserRole } from '../common/decorators/roles.decorator';
import { TokenService } from './services/token.service';
import { OperatorAuthService } from './services/operator-auth.service';
import { GuestAuthService } from './services/guest-auth.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly operatorAuthService: OperatorAuthService,
    private readonly guestAuthService: GuestAuthService,
    private readonly tokenService: TokenService,
  ) {}

  registerOperator(registerOperatorDto: RegisterOperatorDto) {
    return this.operatorAuthService.registerOperator(registerOperatorDto);
  }

  registerGuest(registerGuestDto: RegisterGuestDto) {
    return this.guestAuthService.registerGuest(registerGuestDto);
  }

  loginOperator(loginOperatorDto: LoginOperatorDto, fcmToken?: string, userAgent?: string) {
    return this.operatorAuthService.loginOperator(loginOperatorDto, fcmToken, userAgent);
  }

  loginGuest(loginGuestDto: LoginGuestDto) {
    return this.guestAuthService.loginGuest(loginGuestDto);
  }

  async refreshToken(refreshToken: string) {
    const tokens = await this.tokenService.refreshTokens(refreshToken);
    return {
      success: true,
      code: 200,
      message: 'Token refreshed successfully',
      data: {
        tokens: {
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token,
        },
        user: tokens.user,
      },
    };
  }

  validateUser(payload: any) {
    return this.tokenService.validateUser(payload);
  }

  updateFcmToken(userId: string, fcmToken: string, userRole: UserRole) {
    if (!userId) {
      throw new UnauthorizedException('Missing user context');
    }
    if (userRole !== UserRole.OPERATOR) {
      throw new UnauthorizedException('FCM tokens are only supported for operators');
    }
    return this.operatorAuthService.updateFcmToken(userId, fcmToken);
  }

  updateFcmTokenByEmail(email: string, fcmToken: string) {
    return this.operatorAuthService.updateFcmTokenByEmail(email, fcmToken);
  }

  updateOperatorFcmToken(operatorId: string, updateFcmTokenDto: UpdateFcmTokenDto) {
    return this.operatorAuthService.updateFcmToken(operatorId, updateFcmTokenDto.fcm_token);
  }

  requestPasswordReset(email: string) {
    if (!email) {
      throw new BadRequestException('Email is required');
    }
    return this.operatorAuthService.requestPasswordReset(email);
  }

  resetPassword(token: string, newPassword: string) {
    if (!token || !newPassword) {
      throw new BadRequestException('Token and new password are required');
    }
    return this.operatorAuthService.resetPassword(token, newPassword);
  }

  sendNotificationToOperator(operatorId: string, title: string, body: string, data?: any) {
    return this.operatorAuthService.sendNotificationToOperator(operatorId, title, body, data);
  }
}