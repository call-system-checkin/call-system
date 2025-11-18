import { Controller, Post, Body, Get, Param } from '@nestjs/common';
import { DigitalSignatureService } from './digital-signature.service';
import { CreateDigitalSignatureDto } from './dto/create-digital-signature.dto';

@Controller('signature')
export class DigitalSignatureController {
  constructor(private readonly digitalSignatureService: DigitalSignatureService) {}

  @Post('digital-sign')
  async createDigitalSignature(@Body() createSignatureDto: CreateDigitalSignatureDto) {
    return this.digitalSignatureService.createDigitalSignature(createSignatureDto);
  }

  @Get('confirmation/:confirmationCode')
  async getSignatureByConfirmationCode(@Param('confirmationCode') confirmationCode: string) {
    return this.digitalSignatureService.getSignatureByConfirmationCode(confirmationCode);
  }

  @Get('guest/:guestId')
  async getSignaturesByGuest(@Param('guestId') guestId: string) {
    return this.digitalSignatureService.getSignaturesByGuest(guestId);
  }
}