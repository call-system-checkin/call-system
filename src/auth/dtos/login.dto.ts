import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class LoginOperatorDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;
}

export class LoginGuestDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  language?: string;
}

export class RefreshTokenDto {
  @IsString()
  refresh_token: string;
}

export class UpdateFcmTokenDto {
  @IsString()
  fcm_token: string;
}