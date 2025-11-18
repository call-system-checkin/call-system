import { IsString, IsOptional, IsObject, IsDateString } from 'class-validator';

export class PassportInfoDto {
  @IsOptional()
  @IsString()
  documentNumber?: string;

  @IsOptional()
  @IsString()
  fullName?: string;

  @IsOptional()
  @IsString()
  nationality?: string;

  @IsOptional()
  @IsString()
  dateOfBirth?: string;

  @IsOptional()
  @IsString()
  expiryDate?: string;
}

export class CreatePassportVerificationDto {
  @IsString()
  guestId: string;

  @IsString()
  confirmationCode: string;

  @IsString()
  passportImageBase64: string;

  @IsString()
  selfieImageBase64: string;

  @IsOptional()
  @IsObject()
  passportInfo?: PassportInfoDto;

  @IsDateString()
  timestamp: string;
}