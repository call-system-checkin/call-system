import * as crypto from 'crypto';

export interface RegisteredDevice {
  device_token: string;
  device_name: string;
  registered_by: string;
  is_active: boolean;
  created_at: Date;
  last_accessed: Date;
  access_count: number;
  encrypted_payload: string;
}

export class FeatureDeviceRegister {
  private static readonly ENCRYPTION_KEY = process.env.DEVICE_ENCRYPTION_KEY || 'MySuperSecretKey123456789012345689y';
  private static readonly ALGORITHM = 'aes-256-cbc';
  // private static readonly BASE_URL = process.env.DEVICE_AUTH_BASE_URL || 'https://app.kimtry.blog/api';
  private static readonly BASE_URL = process.env.DEVICE_AUTH_BASE_URL || 'http://localhost:3001';


  /**
   * Admin creates a new device registration
   */
  static createDeviceRegistration(deviceName: string, deviceId: string): {
    device_token: string;
    access_url: string;
    qr_data: string;
  } {
    const deviceToken = this.generateDeviceToken();
    const timestamp = Date.now();
    
    // Create payload with device info
    const payload = {
      device_token: deviceToken,
      device_name: deviceName,
      registered_by: deviceId,
      created_at: timestamp,
      expires_at: null, // permanent until revoked
    };

    const encryptedPayload = this.encryptPayload(JSON.stringify(payload));
    const encodedToken = encodeURIComponent(encryptedPayload);
    const accessUrl = `${this.BASE_URL}?device=${encodedToken}`;
    
    return {
      device_token: deviceToken,
      access_url: accessUrl,
      qr_data: encryptedPayload // This can be used to generate QR code
    };
  }

  /**
   * Validate device access when device tries to access the system
   */
  static validateDeviceAccess(encryptedToken: string): {
    isValid: boolean;
    deviceInfo?: any;
    error?: string;
  } {
    try {
      const decryptedPayload = this.decryptPayload(encryptedToken);
      const deviceInfo = JSON.parse(decryptedPayload);

      // Basic validation
      if (!deviceInfo.device_token || !deviceInfo.created_at) {
        return { isValid: false, error: 'Invalid device token format' };
      }

      // Check if token is too old (optional safety check)
      const tokenAge = Date.now() - deviceInfo.created_at;
      const maxAge = 365 * 24 * 60 * 60 * 1000; // 1 year
      if (tokenAge > maxAge) {
        return { isValid: false, error: 'Device token expired' };
      }

      return {
        isValid: true,
        deviceInfo: {
          device_token: deviceInfo.device_token,
          device_name: deviceInfo.device_name,
          registered_by: deviceInfo.registered_by,
          created_at: new Date(deviceInfo.created_at)
        }
      };
    } catch (error) {
      return { isValid: false, error: 'Invalid or corrupted device token' };
    }
  }

  /**
   * Generate device session token for ongoing access
   */
  static generateDeviceSession(deviceToken: string): string {
    const sessionData = {
      device_token: deviceToken,
      session_start: Date.now(),
      session_id: crypto.randomUUID()
    };
    
    return this.encryptPayload(JSON.stringify(sessionData));
  }

  /**
   * Validate device session token
   */
  static validateDeviceSession(sessionToken: string): {
    isValid: boolean;
    deviceToken?: string;
    error?: string;
  } {
    try {
      const decryptedSession = this.decryptPayload(sessionToken);
      const sessionData = JSON.parse(decryptedSession);

      // Check session age (24 hours)
      const sessionAge = Date.now() - sessionData.session_start;
      const maxSessionAge = 24 * 60 * 60 * 1000; // 24 hours
      
      if (sessionAge > maxSessionAge) {
        return { isValid: false, error: 'Session expired' };
      }

      return {
        isValid: true,
        deviceToken: sessionData.device_token
      };
    } catch (error) {
      return { isValid: false, error: 'Invalid session token' };
    }
  }

  /**
   * Track device usage
   */
  static trackDeviceAccess(deviceToken: string): {
    device_token: string;
    last_accessed: Date;
    access_count: number;
  } {
    return {
      device_token: deviceToken,
      last_accessed: new Date(),
      access_count: 1 // You'll increment this in your database
    };
  }

  // Private helper methods
  private static generateDeviceToken(): string {
    return 'DVC_' + crypto.randomBytes(16).toString('hex').toUpperCase();
  }

  private static getEncryptionKey(): Buffer {
    const key = this.ENCRYPTION_KEY;
    if (key.length === 32) {
      return Buffer.from(key, 'utf8');
    } else if (key.length > 32) {
      return Buffer.from(key.substring(0, 32), 'utf8');
    } else {
      return Buffer.from(key.padEnd(32, '0'), 'utf8');
    }
  }

  private static encryptPayload(data: string): string {
    const iv = crypto.randomBytes(16);
    const key = this.getEncryptionKey();
    const cipher = crypto.createCipheriv(this.ALGORITHM, key, iv);
    let encrypted = cipher.update(data, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return iv.toString('hex') + ':' + encrypted;
  }

  private static decryptPayload(encryptedData: string): string {
    const parts = encryptedData.split(':');
    if (parts.length !== 2) throw new Error('Invalid encrypted data format');
    const iv = Buffer.from(parts[0], 'hex');
    const encryptedText = parts[1];
    const key = this.getEncryptionKey();
    const decipher = crypto.createDecipheriv(this.ALGORITHM, key, iv);
    let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  }

  /**
   * Generate QR code data for device registration
   */
  static generateQRCodeData(encryptedPayload: string): {
    qr_text: string;
    qr_url: string;
  } {
    const encodedToken = encodeURIComponent(encryptedPayload);
    const qr_url = `${this.BASE_URL}?device=${encodedToken}`;
    return {
      qr_text: encryptedPayload,
      qr_url: qr_url
    };
  }

  /**
   * Revoke device access
   */
  static revokeDeviceAccess(deviceToken: string): {
    revoked: boolean;
    revoked_at: Date;
  } {
    // This will be implemented with database update
    return {
      revoked: true,
      revoked_at: new Date()
    };
  }
}