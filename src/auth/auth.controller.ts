import { Controller, Post, Body, Get, UseGuards, Request, Headers, BadRequestException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterOperatorDto, RegisterGuestDto } from './dtos/register.dto';
import { LoginOperatorDto, LoginGuestDto, RefreshTokenDto, UpdateFcmTokenDto } from './dtos/login.dto';
import { AuthGuard } from './guards/auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/roles.decorator';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register/operator')
  async registerOperator(@Body() registerOperatorDto: RegisterOperatorDto) {
    return this.authService.registerOperator(registerOperatorDto);
  }

  @Post('register/guest')
  async registerGuest(@Body() body: {
    full_name: string;
    email: string;
    password: string;
    phone?: string;
    preferred_language: string;
    company_name?: string;
  }) {
    try {
      // Map incoming body to RegisterGuestDto
      const registerGuestDto = {
        name: body.full_name,
        email: body.email,
        language: body.preferred_language,
        // Add other fields if needed, e.g. deviceId
      };
      const guest = await this.authService.registerGuest(registerGuestDto);
      return {
        success: true,
        message: 'Guest account created successfully',
        data: guest
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Post('login/operator')
  async loginOperator(
    @Body() loginOperatorDto: LoginOperatorDto,
    @Body('fcmToken') fcmToken?: string, // Extract FCM token from the request body
    @Headers('user-agent') userAgent?: string, // Extract user-agent from headers
  ) {
    console.log(`🔄 Received login request for email: ${loginOperatorDto.email}`);
    console.log(`🔄 Received FCM token: ${fcmToken}`);

    return this.authService.loginOperator(loginOperatorDto, fcmToken, userAgent);
  }

  @Post('login/guest')
  async loginGuest(@Body() body: { email: string; password: string }) {
    try {
      // Create LoginGuestDto with the correct properties
      const loginGuestDto: LoginGuestDto = {
        email: body.email,
        password: body.password
      };
      
      const result = await this.authService.loginGuest(body.email, body.password, loginGuestDto);
      return {
        success: true,
        message: 'Guest login successful',
        data: result
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Post('refresh')
  async refreshToken(@Body() refreshTokenDto: RefreshTokenDto) {
    return this.authService.refreshToken(refreshTokenDto.refresh_token);
  }

  @Post('fcm-token')
  @UseGuards(AuthGuard)
  async updateFcmToken(@Request() req, @Body() updateFcmTokenDto: UpdateFcmTokenDto) {
    const userId = req.user.sub;
    const userRole = req.user.role;
    
    return this.authService.updateFcmToken(userId, updateFcmTokenDto.fcm_token, userRole);
  }

  @Post('fcm-token/public')
  async updateFcmTokenPublic(@Body() body: { email: string; fcm_token: string }) {
    const { email, fcm_token } = body;
    
    // Find operator by email and update FCM token
    const operator = await this.authService.updateFcmTokenByEmail(email, fcm_token);
    
    return {
      success: true,
      code: 200,
      message: 'FCM token updated successfully',
      data: null
    };
  }

  @Get('profile')
  @UseGuards(AuthGuard)
  async getProfile(@CurrentUser() user: any) {
    return {
      success: true,
      code: 200,
      message: 'Profile retrieved successfully',
      data: { user }
    };
  }

  @Get('operator-only')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.OPERATOR)
  async operatorOnly(@CurrentUser() user: any) {
    return { message: 'Operator only endpoint', user };
  }

  @Get('admin-only')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async adminOnly(@CurrentUser() user: any) {
    return { message: 'Admin only endpoint', user };
  }
}
  

