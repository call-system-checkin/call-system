import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../guards/auth.guard';
import { Roles, UserRole, CurrentUser } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../guards/roles.guard';

@Controller('auth')
export class ProfileController {
  @Get('profile')
  @UseGuards(AuthGuard)
  getProfile(@CurrentUser() user: any) {
    return {
      success: true,
      code: 200,
      message: 'Profile retrieved successfully',
      data: { user },
    };
  }

  @Get('operator-only')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.OPERATOR)
  operatorOnly(@CurrentUser() user: any) {
    return { message: 'Operator only endpoint', user };
  }

  @Get('admin-only')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  adminOnly(@CurrentUser() user: any) {
    return { message: 'Admin only endpoint', user };
  }
}

