import { Controller, Post, Get, Body, Request, UseGuards, Headers } from '@nestjs/common';
import { OperatorsBrowserService } from './operators-broswer.service';
import { AuthGuard } from '../auth/guards/auth.guard';
import { v4 as uuidv4 } from 'uuid';
import { FcmService } from '../service/fcm/fcm.service';

@Controller('operators/browser')
@UseGuards(AuthGuard)
export class OperatorsBrowserController {
  constructor(
    private readonly operatorsBrowserService: OperatorsBrowserService,
    private readonly fcmService: FcmService, // Inject FcmService
  ) {}

  @Post('save-browser')
  async saveOperatorBrowser(
    @Request() req,
    @Headers('user-agent') userAgent: string,
    @Body() body: any,
  ) {
    try {
      console.log('Controller: Full request user object:', JSON.stringify(req.user, null, 2));
      console.log('Controller: User-Agent header:', userAgent);
      console.log('Controller: Request body:', body);
      
      // Extract FCM token from either 'fcmToken' or 'fcm_token' keys
      const fcmToken = body.fcmToken || body.fcm_token;
      console.log('Controller: FCM token from body:', fcmToken);
      
      // Extract operator ID from JWT token (could be in 'id' or 'sub' field)
      const operatorId = req.user?.id || req.user?.sub;
      
      console.log('Controller: Extracted operator ID:', operatorId);
      
      if (!operatorId) {
        throw new Error('Operator ID not found in token');
      }

      // Extract browser name using improved string parsing
      let browserName = 'Unknown Browser';
      if (userAgent) {
        console.log('Controller: Processing User-Agent:', userAgent);
        
        const ua = userAgent.toLowerCase();

        if (ua.includes('chrome') && !ua.includes('edg') && !ua.includes('opera')) {
          browserName = 'Chrome';
        } else if (ua.includes('firefox')) {
          browserName = 'Firefox';
        } else if (ua.includes('safari') && !ua.includes('chrome')) {
          browserName = 'Safari';
        } else if (ua.includes('edg')) {
          browserName = 'Edge';
        } else if (ua.includes('opera') || ua.includes('opr')) {
          browserName = 'Opera';
        } else if (ua.includes('postman')) {
          browserName = 'Postman';
        }
        
        console.log('Controller: Detected browser:', browserName);
      } else {
        console.log('Controller: No User-Agent header found');
      }

      const uniqueId = `${operatorId}-${uuidv4()}`;
      
      console.log('Controller: Calling service with:', { operatorId, browserName, uniqueId, fcmToken });

      // Use FcmService for any Firebase-related operations
      // For example, to subscribe to a topic:
      // await this.fcmService.subscribeToTopic(fcmToken, 'some-topic');

      return this.operatorsBrowserService.saveOrUpdateOperatorBrowser(operatorId, browserName, uniqueId, fcmToken);
    } catch (error) {
      console.error('Controller: Error in saveOperatorBrowser:', error);
      throw error;
    }
  }

  @Get('get-browsers')
  async getOperatorBrowsers(@Request() req) {
    try {
      const operatorId = req.user?.id || req.user?.sub;
      
      if (!operatorId) {
        throw new Error('Operator ID not found in token');
      }

      console.log('Controller: Getting browsers for operator ID:', operatorId);
      
      return this.operatorsBrowserService.getOperatorBrowsers(operatorId);
    } catch (error) {
      console.error('Controller: Error in getOperatorBrowsers:', error);
      throw error;
    }
  }
}
