import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { GuestService } from '../../guest/guest.service';
import { OperatorsService } from '../../operators/operators.service';
import { UserRole } from '../../common/decorators/roles.decorator';

@Injectable()
export class TokenService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly guestService: GuestService,
    private readonly operatorsService: OperatorsService,
  ) {}

  async generateTokens(userId: string, role: UserRole, userData: Record<string, any>) {
    const payload = { sub: userId, role, userData };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('JWT_SECRET'),
      expiresIn: '1h',
    });

    const refreshToken = this.jwtService.sign(
      { ...payload, type: 'refresh' },
      {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
        expiresIn: '7d',
      },
    );

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      user: {
        id: userId,
        role,
        ...userData,
      },
    };
  }

  async refreshTokens(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      });

      if (payload.type !== 'refresh') {
        throw new UnauthorizedException('Invalid token type');
      }

      const user = await this.validateUser(payload);
      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      return this.generateTokens(payload.sub, payload.role, payload.userData);
    } catch (error) {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async validateUser(payload: any) {
    if (payload.role === UserRole.USER) {
      const guest = await this.guestService.findOne(payload.sub);
      if (!guest) return null;
      return {
        id: guest._id,
        role: UserRole.USER,
        name: guest.name,
        language: guest.language,
        email: guest.email,
      };
    }

    if (payload.role === UserRole.OPERATOR) {
      const operator = await this.operatorsService.findOne(payload.sub);
      if (!operator) return null;
      return {
        id: operator._id,
        role: UserRole.OPERATOR,
        email: operator.email,
        full_name: operator.full_name,
      };
    }

    return null;
  }
}

