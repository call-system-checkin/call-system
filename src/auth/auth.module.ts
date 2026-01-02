import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';

import { AuthService } from './auth.service';
import { OperatorAuthController } from './controllers/operator-auth.controller';
import { GuestAuthController } from './controllers/guest-auth.controller';
import { SessionController } from './controllers/session.controller';
import { ProfileController } from './controllers/profile.controller';
import { OperatorAuthService } from './services/operator-auth.service';
import { GuestAuthService } from './services/guest-auth.service';
import { TokenService } from './services/token.service';
import { FcmModule } from '../service/fcm/fcm.module';
import { GuestModule } from '../guest/guest.module';
import { OperatorsModule } from '../operators/operators.module';
import { OperatorsBrowserModule } from '../operators-broswer/operators-browser.module';
import { Operator, OperatorSchema } from '../operators/schema/operators.schema';
import { Guest, GuestSchema } from '../guest/schema/guest.schema';
import { OperatorBrowser, OperatorBrowserSchema } from '../operators-broswer/schema/operators.schema';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from './guards/auth.guard';
import { RolesGuard } from './guards/roles.guard';

@Module({
  imports: [
    ConfigModule,
    GuestModule,
    OperatorsModule,
    OperatorsBrowserModule,
    FcmModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: '15m',
        },
      }),
      inject: [ConfigService],
    }),
    MongooseModule.forFeature([
      { name: Operator.name, schema: OperatorSchema },
      { name: Guest.name, schema: GuestSchema },
      { name: OperatorBrowser.name, schema: OperatorBrowserSchema },
    ]),
  ],
  controllers: [
    OperatorAuthController,
    GuestAuthController,
    SessionController,
    ProfileController,
  ],
  providers: [
    AuthService,
    TokenService,
    OperatorAuthService,
    GuestAuthService,
    Reflector,
    AuthGuard,
    RolesGuard,
  ],
  exports: [AuthService, TokenService],
})
export class AuthModule {
  // This module handles authentication, including JWT generation and validation.
  // It uses the FcmModule for Firebase Cloud Messaging operations.
  // The MongooseModule is used to define schemas for Operators, Guests, and OperatorBrowsers.
}