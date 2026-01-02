import {
  Body,
  Controller,
  Headers,
  Post,
  Request,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { AuthService } from '../auth.service';
import { RegisterOperatorDto } from '../dtos/register.dto';
import { LoginOperatorDto, UpdateFcmTokenDto } from '../dtos/login.dto';
import { AuthGuard } from '../guards/auth.guard';

@Controller('auth')
@UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
export class OperatorAuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register/operator')
  registerOperator(@Body() dto: RegisterOperatorDto) {
    return this.authService.registerOperator(dto);
  }

  @Post('login/operator')
  loginOperator(
    @Body() dto: LoginOperatorDto,
    @Body('fcmToken') fcmToken?: string,
    @Headers('user-agent') userAgent?: string,
  ) {
    return this.authService.loginOperator(dto, fcmToken, userAgent);
  }

  @Post('fcm-token')
  @UseGuards(AuthGuard)
  updateFcmToken(@Request() req, @Body() dto: UpdateFcmTokenDto) {
    const userId = req.user?.sub || req.user?.id;
    const userRole = req.user?.role;
    return this.authService.updateFcmToken(userId, dto.fcm_token, userRole);
  }

  @Post('fcm-token/public')
  updateFcmTokenPublic(@Body() body: { email: string; fcm_token: string }) {
    return this.authService.updateFcmTokenByEmail(body.email, body.fcm_token);
  }

  @Post('password/forgot')
  requestPasswordReset(@Body() body: { email: string }) {
    return this.authService.requestPasswordReset(body.email);
  }

  @Post('password/reset')
  resetPassword(@Body() body: { token: string; newPassword: string }) {
    return this.authService.resetPassword(body.token, body.newPassword);
  }
}

