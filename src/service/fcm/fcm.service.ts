import { Inject, Injectable } from '@nestjs/common';
import * as admin from 'firebase-admin';

@Injectable()
export class FcmService {
  constructor(@Inject('FIREBASE_ADMIN') private readonly firebaseApp: admin.app.App) {}

  async sendNotification(token: string, title: string, body: string, data?: any) {
    try {
      const messaging = this.firebaseApp.messaging();
      const response = await messaging.send({
        token,
        notification: {
          title,
          body,
        },
        data,
      });
      console.log('Successfully sent:', response);
      return response;
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  }
}
