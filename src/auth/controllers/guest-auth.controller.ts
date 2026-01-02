import { Body, Controller, Post, UsePipes, ValidationPipe } from '@nestjs/common';
import { AuthService } from '../auth.service';
import { RegisterGuestDto } from '../dtos/register.dto';
import { LoginGuestDto } from '../dtos/login.dto';

@Controller('auth')
@UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
export class GuestAuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register/guest')
  registerGuest(@Body() dto: RegisterGuestDto) {
    return this.authService.registerGuest(dto);
  }

  @Post('login/guest')
  loginGuest(@Body() dto: LoginGuestDto) {
    return this.authService.loginGuest(dto);
  }
}

