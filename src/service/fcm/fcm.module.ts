import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FcmService } from './fcm.service';
import * as admin from 'firebase-admin';

@Module({
  providers: [
    {
      provide: 'FIREBASE_ADMIN',
      useFactory: (configService: ConfigService) => {
        if (!admin.apps.length) {
          const firebaseKeyPath = configService.get<string>('FIREBASE_KEY_PATH');
          
          if (firebaseKeyPath) {
            console.log('Initializing Firebase with service account key:', firebaseKeyPath);
            return admin.initializeApp({
              credential: admin.credential.cert(firebaseKeyPath),
            });
          } else {
            console.log('No Firebase key path found, using application default credentials');
            return admin.initializeApp({
              credential: admin.credential.applicationDefault(),
            });
          }
        }
        return admin.app();
      },
      inject: [ConfigService],
    },
    FcmService,
  ],
  exports: ['FIREBASE_ADMIN', FcmService],
})
export class FcmModule {}