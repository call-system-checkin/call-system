import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { OperatorsService } from '../../operators/operators.service';
import { OperatorsBrowserService } from '../../operators-broswer/operators-broswer.service';
import { FcmService } from '../../service/fcm/fcm.service';
import { RegisterOperatorDto } from '../dtos/register.dto';
import { LoginOperatorDto, UpdateFcmTokenDto } from '../dtos/login.dto';
import { TokenService } from './token.service';
import { UserRole } from '../../common/decorators/roles.decorator';

@Injectable()
export class OperatorAuthService {
  constructor(
    private readonly operatorsService: OperatorsService,
    private readonly operatorsBrowserService: OperatorsBrowserService,
    private readonly tokenService: TokenService,
    private readonly fcmService: FcmService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async registerOperator(registerOperatorDto: RegisterOperatorDto) {
    const existingOperator = await this.operatorsService.findByEmail(registerOperatorDto.email);
    if (existingOperator) {
      throw new ConflictException('Operator with this email already exists');
    }

    const hashedPassword = await this.hashPassword(registerOperatorDto.password);
    const operator = await this.operatorsService.create({
      ...registerOperatorDto,
      login_password: hashedPassword,
    });

    const tokens = await this.tokenService.generateTokens(
      (operator._id as string).toString(),
      UserRole.OPERATOR,
      {
        email: operator.email,
        full_name: operator.full_name,
        fcm_token: operator.fcmTokens || [],
      },
    );

    return {
      success: true,
      code: 201,
      message: 'Operator registered successfully',
      data: {
        tokens: {
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token,
        },
        user: tokens.user,
      },
    };
  }

  async loginOperator(loginOperatorDto: LoginOperatorDto, fcmToken?: string, userAgent?: string) {
    const operator = await this.operatorsService.findByEmail(loginOperatorDto.email);
    if (!operator) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(loginOperatorDto.password, operator.login_password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const browserName = this.extractBrowser(userAgent);
    const uniqueId = `${operator._id}-${uuidv4()}`;

    let browserInfo: any = null;
    if (fcmToken) {
      browserInfo = await this.operatorsBrowserService.saveOrUpdateOperatorBrowser(
        (operator._id as string).toString(),
        browserName,
        uniqueId,
        fcmToken,
      );
      await this.operatorsService.updateFcmToken(operator._id as string, fcmToken);
    }

    const tokens = await this.tokenService.generateTokens(
      (operator._id as string).toString(),
      UserRole.OPERATOR,
      {
        email: operator.email,
        full_name: operator.full_name,
        fcm_token: operator.fcmTokens || [],
      },
    );

    return {
      success: true,
      code: 200,
      message: 'Login successful',
      data: {
        tokens: {
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token,
        },
        user: tokens.user,
        browser_info: browserInfo,
      },
    };
  }

  async updateFcmToken(userId: string, fcmToken: string) {
    await this.operatorsService.updateFcmToken(userId, fcmToken);
    return {
      success: true,
      code: 200,
      message: 'FCM token updated successfully',
      data: null,
    };
  }

  async updateFcmTokenByEmail(email: string, fcmToken: string) {
    const operator = await this.operatorsService.findByEmail(email);
    if (!operator) {
      throw new UnauthorizedException('Operator not found');
    }

    await this.operatorsService.updateFcmToken((operator._id as string).toString(), fcmToken);

    return {
      success: true,
      code: 200,
      message: 'FCM token updated successfully',
      data: null,
    };
  }

  async requestPasswordReset(email: string) {
    const operator = await this.operatorsService.findByEmail(email);
    if (!operator) {
      throw new NotFoundException('Operator not found');
    }

    const token = this.jwtService.sign(
      { sub: (operator._id as string).toString(), type: 'reset' },
      {
        secret: this.configService.get<string>('JWT_RESET_SECRET') || this.configService.get<string>('JWT_SECRET'),
        expiresIn: '15m',
      },
    );

    return {
      success: true,
      code: 200,
      message: 'Password reset token generated',
      data: { reset_token: token },
    };
  }

  async resetPassword(token: string, newPassword: string) {
    try {
      const payload = this.jwtService.verify(token, {
        secret: this.configService.get<string>('JWT_RESET_SECRET') || this.configService.get<string>('JWT_SECRET'),
      });

      if (payload.type !== 'reset') {
        throw new BadRequestException('Invalid reset token');
      }

      const operator = await this.operatorsService.findOne(payload.sub);
      if (!operator) {
        throw new NotFoundException('Operator not found');
      }

      const hashedPassword = await this.hashPassword(newPassword);
      await this.operatorsService.update(payload.sub, { login_password: hashedPassword });

      return {
        success: true,
        code: 200,
        message: 'Password has been reset successfully',
        data: null,
      };
    } catch (error) {
      throw new BadRequestException(error.message || 'Invalid reset token');
    }
  }

  async sendNotificationToOperator(operatorId: string, title: string, body: string, data?: any) {
    const fcmTokens = await this.operatorsBrowserService.getFcmTokensForOperator(operatorId);
    if (fcmTokens.length === 0) {
      throw new Error('No active FCM tokens found for the operator');
    }

    for (const token of fcmTokens) {
      await this.fcmService.sendNotification(token, title, body, data);
    }

    return {
      success: true,
      message: 'Notification sent to all active browser sessions',
    };
  }

  private async hashPassword(password: string): Promise<string> {
    const saltRounds = 12;
    return bcrypt.hash(password, saltRounds);
  }

  private extractBrowser(userAgent?: string): string {
    if (!userAgent) return 'Unknown Browser';
    if (userAgent.includes('Chrome') && !userAgent.includes('Edg')) return 'Chrome';
    if (userAgent.includes('Firefox')) return 'Firefox';
    if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) return 'Safari';
    if (userAgent.includes('Edg')) return 'Edge';
    if (userAgent.includes('Opera')) return 'Opera';
    return 'Unknown Browser';
  }
}

