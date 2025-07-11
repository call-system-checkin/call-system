import { Controller, Post, Body, Get, UseGuards, Request, Headers } from '@nestjs/common';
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
  async registerGuest(@Body() registerGuestDto: RegisterGuestDto) {
    return this.authService.registerGuest(registerGuestDto);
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
  async loginGuest(@Body() loginGuestDto: LoginGuestDto) {
    return this.authService.loginGuest(loginGuestDto);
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
