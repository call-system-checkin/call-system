import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { GuestService } from '../guest/guest.service';
import { OperatorsService } from '../operators/operators.service';
import { OperatorsBrowserService } from '../operators-broswer/operators-broswer.service';
import { FcmModule } from '../service/fcm/fcm.module';
import { MongooseModule } from '@nestjs/mongoose';
import { Operator, OperatorSchema } from '../operators/schema/operators.schema';
import { Guest, GuestSchema } from '../guest/schema/guest.schema';
import { OperatorBrowser, OperatorBrowserSchema } from '../operators-broswer/schema/operators.schema';

@Module({
  imports: [
    ConfigModule,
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
  controllers: [AuthController],
  providers: [AuthService, GuestService, OperatorsService, OperatorsBrowserService],
  exports: [AuthService],
})
export class AuthModule {
  // This module handles authentication, including JWT generation and validation.
  // It uses the FcmModule for Firebase Cloud Messaging operations.
  // The MongooseModule is used to define schemas for Operators, Guests, and OperatorBrowsers.
}