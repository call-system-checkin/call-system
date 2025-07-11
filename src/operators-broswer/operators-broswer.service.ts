import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { OperatorBrowser } from './schema/operators.schema';


@Injectable()
export class OperatorsBrowserService {
  constructor(
    @InjectModel(OperatorBrowser.name) private readonly operatorBrowserModel: Model<OperatorBrowser>,
  ) {}

  async saveOrUpdateOperatorBrowser(operatorId: string, browserName: string, uniqueId: string, fcmToken?: string) {
    const existingBrowser = await this.operatorBrowserModel.findOne({ operator_id: operatorId, unique_id: uniqueId });
    if (existingBrowser) {
      existingBrowser.browser_name = browserName;
      existingBrowser.fcm_token = fcmToken || existingBrowser.fcm_token;
      return existingBrowser.save();
    }

    const newBrowser = new this.operatorBrowserModel({
      operator_id: operatorId,
      browser_name: browserName,
      unique_id: uniqueId,
      fcm_token: fcmToken,
    });
    return newBrowser.save();
  }

  async getOperatorBrowsers(operatorId: string) {
    return this.operatorBrowserModel.find({ operator_id: operatorId });
  }

  async getBrowsersByLanguage(language: string) {
    // Hypothetical logic to fetch operators matching a language
    // This assumes you have a way to associate operators with languages
    return this.operatorBrowserModel.find({ /* Add language-based filtering here */ });
  }

  async getFcmTokensForOperator(operatorId: string): Promise<string[]> {
    const browsers = await this.operatorBrowserModel.find({ operator_id: operatorId });
    return browsers.map(browser => browser.fcm_token).filter((token): token is string => typeof token === 'string'); // Filter out null/undefined tokens
  }

  async removeInvalidFcmToken(operatorId: string, fcmToken: string): Promise<void> {
    try {
      console.log(`🔄 Removing invalid FCM token for operator ID: ${operatorId}`);
      await this.operatorBrowserModel.updateOne(
        { operatorId },
        { $pull: { fcmTokens: fcmToken } }, // Remove the invalid token from the fcmTokens array
      );
      console.log(`✅ Invalid FCM token removed successfully for operator ID: ${operatorId}`);
    } catch (error) {
      console.error(`❌ Failed to remove invalid FCM token for operator ID: ${operatorId}`, error.message);
    }
  }
}
