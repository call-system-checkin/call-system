import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { GuestService } from '../../guest/guest.service';
import { RegisterGuestDto } from '../dtos/register.dto';
import { LoginGuestDto } from '../dtos/login.dto';
import { TokenService } from './token.service';
import { UserRole } from '../../common/decorators/roles.decorator';

@Injectable()
export class GuestAuthService {
  constructor(
    private readonly guestService: GuestService,
    private readonly tokenService: TokenService,
  ) {}

  async registerGuest(registerGuestDto: RegisterGuestDto) {
    if (registerGuestDto.email && !registerGuestDto.password) {
      throw new BadRequestException('Password is required when email is provided');
    }

    if (registerGuestDto.email) {
      const existingGuest = await this.guestService.findByEmail(registerGuestDto.email);
      if (existingGuest) {
        throw new BadRequestException('Guest with this email already exists');
      }
    }

    const hashedPassword = registerGuestDto.password
      ? await this.hashPassword(registerGuestDto.password)
      : undefined;

    const guest = await this.guestService.create({
      name: registerGuestDto.name,
      email: registerGuestDto.email,
      language: registerGuestDto.language,
      deviceId: registerGuestDto.deviceId,
      fcmToken: registerGuestDto.fcmToken,
      deviceType: registerGuestDto.deviceType,
      password: hashedPassword,
    });

    const tokens = await this.tokenService.generateTokens(
      (guest._id as string).toString(),
      UserRole.USER,
      {
        name: guest.name,
        language: guest.language,
        email: guest.email,
      },
    );

    return {
      success: true,
      code: 201,
      message: 'Guest registered successfully',
      data: {
        tokens: {
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token,
        },
        user: tokens.user,
      },
    };
  }

  async loginGuest(loginGuestDto: LoginGuestDto) {
    const guest = await this.guestService.findByEmail(loginGuestDto.email);
    if (!guest || !guest.password) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(loginGuestDto.password, guest.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const tokens = await this.tokenService.generateTokens(
      (guest._id as string).toString(),
      UserRole.USER,
      {
        name: guest.name,
        language: guest.language,
        email: guest.email,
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
      },
    };
  }

  private async hashPassword(password: string): Promise<string> {
    const saltRounds = 12;
    return bcrypt.hash(password, saltRounds);
  }
}

