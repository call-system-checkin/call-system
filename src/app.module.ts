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
import { ListingModule } from './listing/listing.module';
import { PassportModule } from './passport/passport.module';
import { ReservationModule } from './reservation/reservation.module';
import { SignatureModule } from './signature/signature.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env.dev',
    }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => {
        const mongoUri = configService.get<string>('MONGODB_URI') || 'mongodb://localhost:27017/callsystem-dev';
        console.log('[AppModule] MongoDB URI (masked):', mongoUri.replace(/\/\/.*@/, '//***:***@'));
        
        return {
          uri: mongoUri,
          onConnectionCreate: (connection) => {
            console.log('✅ MongoDB connection established:', {
              name: connection.name || 'default',
              host: connection.host,
              port: connection.port,
              readyState: connection.readyState
            });
          },
          connectionErrorFactory(error) {
            console.error('❌ MongoDB connection error:', error);
            throw error;
          },
        };
      },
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
    ListingModule,
    PassportModule,
    ReservationModule,
    SignatureModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
