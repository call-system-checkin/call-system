import { Controller, Post, Body, Get, Param, Patch } from '@nestjs/common';
import { PassportVerificationService } from './passport-verification.service';
import { CreatePassportVerificationDto } from './dto/create-passport-verification.dto';

@Controller('passport')
export class PassportVerificationController {
  constructor(
    private readonly passportVerificationService: PassportVerificationService,
  ) {}

  @Post('verify-documents')
  async createPassportVerification(@Body() createVerificationDto: CreatePassportVerificationDto) {
    return this.passportVerificationService.createPassportVerification(createVerificationDto);
  }

  @Get('confirmation/:confirmationCode')
  async getVerificationByConfirmationCode(@Param('confirmationCode') confirmationCode: string) {
    return this.passportVerificationService.getVerificationByConfirmationCode(confirmationCode);
  }

  @Get('guest/:guestId')
  async getVerificationsByGuest(@Param('guestId') guestId: string) {
    return this.passportVerificationService.getVerificationsByGuest(guestId);
  }

  @Patch(':verificationId/status')
  async updateVerificationStatus(
    @Param('verificationId') verificationId: string,
    @Body() body: { status: string; verifiedBy?: string; notes?: string }
  ) {
    const { status, verifiedBy, notes } = body;
    return this.passportVerificationService.updateVerificationStatus(verificationId, status, verifiedBy, notes);
  }

  @Get('statistics')
  async getVerificationStatistics() {
    return this.passportVerificationService.getVerificationStatistics();
  }
}