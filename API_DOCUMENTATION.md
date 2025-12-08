# Call System Backend API Documentation

## Overview
This document provides comprehensive documentation for the Call System Backend API. The system is built using NestJS and provides endpoints for authentication, device management, room/call management, listings, and online check-in functionality.

## Base URL
- Development: `http://localhost:3000`
- Production: `https://your-production-domain.com`

## Authentication
The API uses JWT-based authentication for operators and guests. API key authentication is required for device endpoints.

### Headers
- **Content-Type**: `application/json`
- **Authorization**: `Bearer <jwt_token>` (for authenticated endpoints)
- **X-API-KEY**: `<device_api_key>` (for device endpoints)

---

## API Endpoints

### 1. Authentication (`/auth`)

#### 1.1 Register Operator
**POST** `/auth/register/operator`

Registers a new operator in the system.

**Request Body:**
```json
{
  "email": "operator@example.com",
  "password": "securePassword123",
  "name": "Operator Name",
  "role": "operator"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Operator registered successfully",
  "data": {
    "id": "operator_id",
    "email": "operator@example.com",
    "name": "Operator Name",
    "role": "operator"
  }
}
```

<!-- #### 1.2 Register Guest
**POST** `/auth/register/guest`

Registers a new guest user.

**Request Body:**
```json
{
  "full_name": "Guest Name",
  "email": "guest@example.com",
  "password": "password123",
  "phone": "+1234567890",
  "preferred_language": "en",
  "company_name": "Company Inc."
}
```

**Response:**
```json
{
  "success": true,
  "message": "Guest account created successfully",
  "data": {
    "id": "guest_id",
    "name": "Guest Name",
    "email": "guest@example.com",
    "language": "en"
  }
}
``` -->

#### 1.3 Login Operator
**POST** `/auth/login/operator`

Authenticates an operator and returns JWT token.

**Request Body:**
```json
{
  "email": "operator@example.com",
  "password": "securePassword123"
}
```

**Response:**
```json
{
  "success": true,
  "access_token": "jwt_token_here",
  "user": {
    "id": "operator_id",
    "email": "operator@example.com",
    "role": "operator"
  }
}
```

<!-- #### 1.4 Login Guest
**POST** `/auth/login/guest`

Authenticates a guest and returns JWT token.

**Request Body:**
```json
{
  "email": "guest@example.com",
  "password": "password123"
}
``` -->

---

### 2. Device Management (`/online-checkin`)

> **Note:** All device endpoints require `X-API-KEY` header for authentication.

#### 2.1 Register Device
**POST** `online-checkin/register_fcm_token`

Registers or updates a device in the system.

**Headers:**
```
X-API-KEY: your_device_api_key
```

**Request Body:**
```json
{
  "deviceId": "unique_device_id",
  "guestId": "guest_id",
  "deviceType": "mobile|web|tablet",
  "fcmToken": "firebase_cloud_messaging_token"
}
```

**Response:**
```json
{
  "success": true,
  "device": {
    "_id": "device_object_id",
    "deviceId": "unique_device_id",
    "deviceType": "mobile",
    "hasValidFcmToken": true,
    "lastUpdated": "2025-09-15T10:30:00Z"
  }
}
```

#### 2.2 Get Device Status
**GET** `/device/status/:deviceId`

Retrieves the current status of a specific device.

**Headers:**
```
X-API-KEY: your_device_api_key
```

#### 2.3 Update Device
**PUT** `/device/:deviceId`

Updates device information.

**Headers:**
```
X-API-KEY: your_device_api_key
```

#### 2.4 Delete Device
**DELETE** `/device/:deviceId`

Removes a device from the system.

**Headers:**
```
X-API-KEY: your_device_api_key
```

---

### 3. Room/Call Management (`/rooms`)

#### 3.1 Get Call History
**GET** `/rooms/history`

Retrieves paginated call history.

**Query Parameters:**
- `take`: Number of records to fetch (default: 10)
- `skip`: Number of records to skip (default: 0)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "callId": "call_unique_id",
      "guestId": "guest_device_id",
      "operatorId": "operator_id",
      "status": "completed|ongoing|declined",
      "startTime": "2025-09-15T10:00:00Z",
      "endTime": "2025-09-15T10:15:00Z",
      "duration": 900,
      "guestFcmToken": "fcm_token",
      "guestDeviceType": "mobile"
    }
  ],
  "total": 50,
  "page": 1
}
```

#### 3.2 Create Room/Call
**POST** `/rooms/create`

Creates a new call room.

**Request Body:**
```json
{
  "guestId": "guest_device_id",
  "operatorId": "operator_id",
  "roomType": "voice|video",
  "priority": "normal|high|urgent"
}
```

**Response:**
```json
{
  "success": true,
  "callId": "generated_call_id",
  "roomUrl": "https://call-room-url.com/room/call_id",
  "status": "created"
}
```

#### 3.3 Join Room
**POST** `/rooms/join`

Allows a user to join an existing call room.

**Request Body:**
```json
{
  "callId": "call_unique_id",
  "userId": "user_id",
  "userType": "guest|operator"
}
```

#### 3.4 Decline Call
**POST** `/rooms/decline`

Declines an incoming call.

**Request Body:**
```json
{
  "callId": "call_unique_id",
  "reason": "busy|unavailable|other"
}
```

#### 3.5 Get Room Info
**GET** `/rooms/:callId`

Retrieves information about a specific call room.

**Response:**
```json
{
  "callId": "call_unique_id",
  "status": "active|completed|declined",
  "participants": [
    {
      "userId": "user_id",
      "userType": "guest|operator",
      "joinTime": "2025-09-15T10:00:00Z",
      "isActive": true
    }
  ],
  "startTime": "2025-09-15T10:00:00Z",
  "duration": 300
}
```

#### 3.6 Get Guest Info
**GET** `/rooms/guest-info/:callId`

Retrieves guest information for a specific call.

#### 3.7 Start Recording
**POST** `/rooms/record-start`

Starts recording a call.

**Request Body:**
```json
{
  "callId": "call_unique_id",
  "recordingOptions": {
    "audio": true,
    "video": true
  }
}
```

#### 3.8 Stop Recording
**POST** `/rooms/record-end`

Stops recording a call.

**Request Body:**
```json
{
  "callId": "call_unique_id"
}
```

#### 3.9 Delete Call History (Soft Delete)
**DELETE** `/rooms/history/:id/soft-delete`

Soft deletes a call from history (marks as deleted but keeps data).

#### 3.10 Delete Call History (Hard Delete)
**DELETE** `/rooms/history/:id/hard-delete`

Permanently deletes a call from history.

#### 3.11 Store Confirmation Code
**POST** `/rooms/store-code-confirmed`

Stores a confirmation code for call verification.

#### 3.12 Get Call Info
**GET** `/rooms/call-info/:callId`

Retrieves detailed call information including metadata.

---

### 4. Listing Management (`/listing`)

> **Note:** All listing endpoints require `X-API-KEY` header for authentication.

#### 4.1 Search Listing
**GET** `/listing/search`

Searches for listings by apartment name.

**Headers:**
```
X-API-KEY: your_device_api_key
```

**Query Parameters:**
- `apartment_name`: Name of the apartment to search for

**Response:**
```json
{
  "status": "success",
  "message": "listing_found",
  "data": {
    "listing": {
      "id": "listing_id",
      "apartment_name": "Luxury Apartment 101",
      "address": "123 Main St",
      "details": "2BR/2BA apartment with modern amenities"
    }
  }
}
```

#### 4.2 Create Listing
**POST** `/listing/create`

Creates a new property listing.

**Headers:**
```
X-API-KEY: your_device_api_key
```

**Request Body:**
```json
{
  "apartment_name": "Luxury Apartment 101",
  "address": "123 Main St",
  "bedrooms": 2,
  "bathrooms": 2,
  "description": "Modern apartment with all amenities",
  "price": 2500,
  "availability": true
}
```

#### 4.3 Update Listing
**PUT** `/listing/:id`

Updates an existing listing.

#### 4.4 Delete Listing
**DELETE** `/listing/:id`

Deletes a listing from the system.

---

### 5. Online Check-in (`/online-checkin`)

#### 5.1 Save Signature
**POST** `/online-checkin/save_signature`

Saves a digital signature for online check-in process.

**Request Body:**
```json
{
  "signature_data": "base64_encoded_signature",
  "guest_info": {
    "name": "Guest Name",
    "email": "guest@example.com",
    "confirmation_code": "ABC123"
  },
  "document_type": "lease|agreement|checkin"
}
```

**Response:**
```json
{
  "success": true,
  "signature_id": "signature_unique_id",
  "confirmation_code": "ABC123",
  "status": "saved"
}
```

#### 5.2 Get Signature by Confirmation Code
**GET** `/online-checkin/by-confirmation/:confirmation_code`

Retrieves signature data using confirmation code.

**Response:**
```json
{
  "success": true,
  "data": {
    "signature_id": "signature_unique_id",
    "signature_data": "base64_encoded_signature",
    "guest_info": {
      "name": "Guest Name",
      "email": "guest@example.com"
    },
    "created_at": "2025-09-15T10:00:00Z"
  }
}
```

#### 5.3 List Signatures
**GET** `/online-checkin/list-signature`

Retrieves all signatures with pagination.

**Query Parameters:**
- `page`: Page number (default: 1)
- `limit`: Records per page (default: 10)

#### 5.4 Delete Signature
**DELETE** `/online-checkin/:id`

Deletes a signature record.

---

### 6. Operator Browser Management (`/operators/browser`)

#### 6.1 Save Browser Information
**POST** `/operators/browser/save-browser`

Saves operator browser information for session management.

**Request Body:**
```json
{
  "operator_id": "operator_id",
  "browser_info": {
    "userAgent": "Mozilla/5.0...",
    "platform": "Windows",
    "language": "en-US"
  },
  "session_data": {
    "login_time": "2025-09-15T10:00:00Z",
    "ip_address": "192.168.1.1"
  }
}
```

---

## Error Handling

### Standard Error Response Format
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable error message",
    "details": "Additional error details"
  },
  "timestamp": "2025-09-15T10:00:00Z"
}
```

### Common Error Codes
- `400` - Bad Request: Invalid request format or parameters
- `401` - Unauthorized: Missing or invalid authentication
- `403` - Forbidden: Insufficient permissions
- `404` - Not Found: Resource not found
- `409` - Conflict: Resource already exists
- `422` - Unprocessable Entity: Validation errors
- `500` - Internal Server Error: Server-side error

### Authentication Errors
- `INVALID_CREDENTIALS` - Wrong email/password combination
- `EXPIRED_TOKEN` - JWT token has expired
- `INVALID_API_KEY` - Invalid or missing X-API-KEY header
- `INSUFFICIENT_PERMISSIONS` - User doesn't have required permissions

---

## Rate Limiting
- **Authentication endpoints**: 5 requests per minute per IP
- **Device endpoints**: 100 requests per minute per API key
- **General endpoints**: 1000 requests per hour per authenticated user

---

## Data Models

### User (Operator/Guest)
```typescript
{
  id: string;
  email: string;
  name: string;
  role: "operator" | "guest";
  created_at: Date;
  updated_at: Date;
  is_active: boolean;
}
```

### Device
```typescript
{
  _id: string;
  deviceId: string;
  guestId: string;
  deviceType: "mobile" | "web" | "tablet";
  fcmToken: string;
  lastUpdated: Date;
  isActive: boolean;
}
```

### Call/Room
```typescript
{
  callId: string;
  guestId: string;
  operatorId: string;
  status: "pending" | "active" | "completed" | "declined";
  startTime: Date;
  endTime?: Date;
  duration?: number;
  recordingUrl?: string;
  metadata: object;
}
```

### Listing
```typescript
{
  id: string;
  apartment_name: string;
  address: string;
  bedrooms: number;
  bathrooms: number;
  description: string;
  price: number;
  availability: boolean;
  created_at: Date;
  updated_at: Date;
}
```

---

## WebSocket Events (Real-time Features)

### Call Events
- `call:incoming` - New call notification
- `call:accepted` - Call was accepted
- `call:declined` - Call was declined
- `call:ended` - Call has ended
- `call:participant_joined` - Someone joined the call
- `call:participant_left` - Someone left the call

### Device Events
- `device:online` - Device came online
- `device:offline` - Device went offline
- `device:status_update` - Device status changed

---

## Integration Services

### Firebase Cloud Messaging (FCM)
Used for push notifications to mobile devices when calls are incoming.

### Twilio
Integrated for voice/video calling functionality and communication services.

### Cloudinary
Used for image and file uploads, particularly for signatures and profile images.

---

## Environment Variables

### Required Configuration
```bash
# Database
MONGODB_URI=mongodb://localhost:27017/callsystem-dev

# Authentication
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRATION=24h

# API Security
DEVICE_API_KEY=your_device_api_key

# Firebase
FIREBASE_PROJECT_ID=your_firebase_project_id
FIREBASE_PRIVATE_KEY=your_firebase_private_key
FIREBASE_CLIENT_EMAIL=your_firebase_client_email

# Twilio
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token

# Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

---

## Deployment

### Docker
The application can be deployed using Docker with the provided `docker-compose.yml` files:

```bash
# Development
docker-compose up -d

# Production
docker-compose -f docker-compose.prod.yml up -d
```

### Health Check
**GET** `/health`
Returns the current health status of the application.

---

## Support and Maintenance

### Logging
All API requests and responses are logged with appropriate log levels for debugging and monitoring.

### Monitoring
- Application performance monitoring
- Error tracking and alerting
- Database performance monitoring

### Backup
- Automated daily database backups
- File storage backups for uploaded content

---

*Last Updated: September 15, 2025*
*API Version: 1.0.0*
