import { IsString, IsBoolean, IsOptional, IsObject, IsDateString } from 'class-validator';

export class DeviceInfoDto {
  @IsString()
  userAgent: string;

  @IsString()
  deviceType: string;

  @IsOptional()
  @IsString()
  ipAddress?: string;

  @IsOptional()
  @IsString()
  screenResolution?: string;

  @IsOptional()
  @IsString()
  timestamp?: string;
}

export class CreateDigitalSignatureDto {
  @IsString()
  guestId: string;

  @IsString()
  confirmationCode: string;

  @IsString()
  signatureBase64: string;

  @IsBoolean()
  agreementAccepted: boolean;

  @IsDateString()
  timestamp: string;

  @IsOptional()
  @IsObject()
  deviceInfo?: DeviceInfoDto;
}