import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { OperatorsBrowserService } from './operators-broswer.service';
import { OperatorsBrowserController } from './operators-browser.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { OperatorBrowser, OperatorBrowserSchema } from './schema/operators.schema';
import { FcmService } from 'src/service/fcm/fcm.service';
import { FcmModule } from 'src/service/fcm/fcm.module'; // Import the FcmModule

@Module({
  imports: [
    ConfigModule,
    FcmModule, // Import FcmModule to access FIREBASE_ADMIN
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
    MongooseModule.forFeature([{ name: OperatorBrowser.name, schema: OperatorBrowserSchema }]), // Register schema
  ],
  controllers: [OperatorsBrowserController],
  providers: [OperatorsBrowserService, FcmService],
  exports: [OperatorsBrowserService],
})
export class OperatorsBrowserModule {}
