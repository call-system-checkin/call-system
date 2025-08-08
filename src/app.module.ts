import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { GuestModule } from './guest/guest.module';
import { FcmModule } from './service/fcm/fcm.module';
import { AircallModule } from './service/aircall/aircall.module';
import { TwilioModule } from './service/twilio/twilio.module';
import { RoomsModule } from './rooms/rooms.module';
import { OperatorsModule } from './operators/operators.module';
import { AuthModule } from './auth/auth.module';
import { OperatorsBrowserModule } from './operators-broswer/operators-browser.module';
import { MongooseModule } from '@nestjs/mongoose';
import { DeviceModule } from './deivce/device.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env.dev',
    }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        uri: configService.get<string>('MONGODB_URI'),
        onConnectionCreate: (connection) => {
          console.log('MongoDB connection established:', connection.name);
        },
        connectionErrorFactory(error) {
          console.error('MongoDB connection error:', error);
          throw error;
        },

      }),
      inject: [ConfigService],
    }),
    GuestModule,
    OperatorsModule, 
    RoomsModule, 
    TwilioModule, 
    AircallModule, 
    FcmModule, 
    AuthModule,
    OperatorsBrowserModule,
    DeviceModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
