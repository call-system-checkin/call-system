# Call System Backend - API Endpoints Report

## Overview
This document provides a comprehensive list of all available API endpoints in the Call System Backend. The system is built with NestJS and provides REST API endpoints for authentication, device management, call/room operations, listings, and online check-in functionality.

**Base URL:** `http://localhost:3000` (Development) | `https://your-domain.com` (Production)

---

## Authentication Requirements

### Headers
- **Authorization:** `Bearer <jwt_token>` - Required for authenticated endpoints
- **X-API-KEY:** `<device_api_key>` - Required for device-related endpoints
- **Content-Type:** `application/json` - Standard for all POST/PUT requests

---

## 1. Authentication Endpoints (`/auth`)

### User Registration
- **POST** `/auth/register/operator` - Register new operator account
- **POST** `/auth/register/guest` - Register new guest account

### User Authentication
- **POST** `/auth/login/operator` - Operator login with email/password
- **POST** `/auth/login/guest` - Guest login with email/password
- **POST** `/auth/refresh-token` - Refresh expired JWT token
- **POST** `/auth/update-fcm-token` - Update Firebase Cloud Messaging token

### Account Management
- **GET** `/auth/profile` - Get current user profile (requires JWT)
- **PUT** `/auth/profile` - Update user profile information
- **POST** `/auth/logout` - Logout and invalidate token
- **POST** `/auth/forgot-password` - Request password reset
- **POST** `/auth/reset-password` - Reset password with token

---

## 2. Device Management Endpoints (`/device`)

> **Authentication:** All endpoints require `X-API-KEY` header

### Device Operations
- **POST** `/device/register` - Register or update device with FCM token
- **GET** `/device/status/:deviceId` - Get device status and information
- **PUT** `/device/:deviceId` - Update device information
- **DELETE** `/device/:deviceId` - Remove device from system
- **GET** `/device/list` - List all registered devices (admin only)

### Device Status
- **POST** `/device/heartbeat` - Send device heartbeat/keep-alive
- **GET** `/device/active` - Get list of currently active devices
- **POST** `/device/fcm-token/update` - Update FCM token for notifications

---

## 3. Room/Call Management Endpoints (`/rooms`)

### Call History
- **GET** `/rooms/history` - Get paginated call history
  - Query params: `take`, `skip` for pagination
- **GET** `/rooms/history/stats` - Get call statistics and metrics
- **DELETE** `/rooms/history/:id/soft-delete` - Soft delete call record
- **DELETE** `/rooms/history/:id/hard-delete` - Permanently delete call record

### Room Operations
- **POST** `/rooms/create` - Create new call room
- **POST** `/rooms/join` - Join existing call room
- **POST** `/rooms/decline` - Decline incoming call
- **POST** `/rooms/end` - End active call
- **GET** `/rooms/:callId` - Get room information and status
- **GET** `/rooms/active` - List all active call rooms

### Guest Information
- **GET** `/rooms/guest-info/:callId` - Get guest details for specific call
- **GET** `/rooms/call-info/:callId` - Get comprehensive call information

### Call Recording
- **POST** `/rooms/record-start` - Start call recording
- **POST** `/rooms/record-end` - Stop call recording
- **GET** `/rooms/recordings/:callId` - Get recording information
- **DELETE** `/rooms/recordings/:recordingId` - Delete recording

### Verification & Confirmation
- **POST** `/rooms/store-code-confirmed` - Store confirmation code for call
- **POST** `/rooms/verify-code` - Verify confirmation code
- **GET** `/rooms/pending-confirmations` - List pending confirmations

---

## 4. Listing Management Endpoints (`/listing`)

> **Authentication:** All endpoints require `X-API-KEY` header

### Property Search & Management
- **GET** `/listing/search` - Search listings by apartment name
  - Query param: `apartment_name` (required)
- **POST** `/listing/create` - Create new property listing
- **GET** `/listing/:id` - Get specific listing details
- **PUT** `/listing/:id` - Update existing listing
- **DELETE** `/listing/:id` - Delete listing from system

### Listing Operations
- **GET** `/listing/all` - Get all available listings
- **GET** `/listing/available` - Get only available listings
- **POST** `/listing/bulk-create` - Create multiple listings
- **PUT** `/listing/:id/availability` - Update listing availability status

---

## 5. Online Check-in Endpoints (`/online-checkin`)

### Digital Signature Management
- **POST** `/online-checkin/save_signature` - Save digital signature for check-in
- **GET** `/online-checkin/by-confirmation/:confirmation_code` - Get signature by confirmation code
- **GET** `/online-checkin/list-signature` - List all signatures with pagination
- **DELETE** `/online-checkin/:id` - Delete signature record

### Check-in Process
- **POST** `/online-checkin/start` - Initiate check-in process
- **POST** `/online-checkin/complete` - Complete check-in with signature
- **GET** `/online-checkin/status/:confirmationCode` - Check status of check-in process
- **PUT** `/online-checkin/:id/status` - Update check-in status

### Document Management
- **POST** `/online-checkin/upload-document` - Upload supporting documents
- **GET** `/online-checkin/documents/:checkinId` - Get check-in documents
- **DELETE** `/online-checkin/documents/:documentId` - Delete document

---

## 6. Operator Browser Management (`/operators/browser`)

### Browser Session Management
- **POST** `/operators/browser/save-browser` - Save operator browser information
- **GET** `/operators/browser/sessions` - Get active browser sessions
- **DELETE** `/operators/browser/session/:sessionId` - End browser session
- **PUT** `/operators/browser/session/:sessionId` - Update session information

### Operator Status
- **POST** `/operators/browser/set-status` - Set operator availability status
- **GET** `/operators/browser/available` - Get list of available operators
- **POST** `/operators/browser/heartbeat` - Send operator heartbeat

---

## 7. Guest Management Endpoints (`/guest`)

### Guest Operations
- **POST** `/guest/create` - Create new guest profile
- **GET** `/guest/:id` - Get guest information
- **PUT** `/guest/:id` - Update guest profile
- **DELETE** `/guest/:id` - Delete guest account

### Guest Activities
- **GET** `/guest/:id/call-history` - Get guest's call history
- **GET** `/guest/:id/checkins` - Get guest's check-in history
- **POST** `/guest/:id/preferences` - Update guest preferences

---

## 8. Operator Management Endpoints (`/operators`)

### Operator Operations
- **GET** `/operators` - List all operators
- **GET** `/operators/:id` - Get specific operator details
- **PUT** `/operators/:id` - Update operator information
- **DELETE** `/operators/:id` - Deactivate operator account

### Operator Analytics
- **GET** `/operators/:id/performance` - Get operator performance metrics
- **GET** `/operators/:id/call-stats` - Get operator call statistics
- **POST** `/operators/:id/schedule` - Set operator working schedule

---

## 9. Reservation Management Endpoints (`/reservation`)

### Reservation Operations
- **POST** `/reservation/create` - Create new reservation
- **GET** `/reservation/:id` - Get reservation details
- **PUT** `/reservation/:id` - Update reservation
- **DELETE** `/reservation/:id` - Cancel reservation

### Reservation Queries
- **GET** `/reservation/list` - List reservations with filters
- **GET** `/reservation/upcoming` - Get upcoming reservations
- **GET** `/reservation/history` - Get reservation history

---

## 10. Signature Management Endpoints (`/signature`)

### Digital Signatures
- **POST** `/signature/create` - Create new signature
- **GET** `/signature/:id` - Get signature details
- **PUT** `/signature/:id` - Update signature information
- **DELETE** `/signature/:id` - Delete signature

### Signature Verification
- **POST** `/signature/verify` - Verify signature authenticity
- **GET** `/signature/templates` - Get signature templates
- **POST** `/signature/template/create` - Create signature template

---

## 11. Passport Management Endpoints (`/passport`)

### Document Management
- **POST** `/passport/upload` - Upload passport document
- **GET** `/passport/:id` - Get passport information
- **PUT** `/passport/:id` - Update passport details
- **DELETE** `/passport/:id` - Delete passport record

### Verification
- **POST** `/passport/verify` - Verify passport document
- **GET** `/passport/verification-status/:id` - Check verification status

---

## 12. System Endpoints

### Health & Status
- **GET** `/health` - Application health check
- **GET** `/status` - System status and version information
- **GET** `/metrics` - Application metrics (admin only)

### Configuration
- **GET** `/config/public` - Get public configuration
- **PUT** `/config/settings` - Update system settings (admin only)

---

## HTTP Status Codes

### Success Codes
- **200** - OK: Request successful
- **201** - Created: Resource created successfully
- **204** - No Content: Successful deletion

### Client Error Codes
- **400** - Bad Request: Invalid request format
- **401** - Unauthorized: Authentication required
- **403** - Forbidden: Insufficient permissions
- **404** - Not Found: Resource not found
- **409** - Conflict: Resource already exists
- **422** - Unprocessable Entity: Validation failed

### Server Error Codes
- **500** - Internal Server Error: Server-side error
- **502** - Bad Gateway: External service error
- **503** - Service Unavailable: Temporary service issue

---

## Rate Limiting

### Endpoint Limits
- **Authentication endpoints:** 5 requests/minute per IP
- **Device endpoints:** 100 requests/minute per API key
- **General endpoints:** 1000 requests/hour per user
- **File upload endpoints:** 10 requests/minute per user

---

## Security Features

### Authentication Methods
- JWT tokens for user authentication
- API keys for device authentication
- Role-based access control (RBAC)
- Session management for browser operations

### Security Headers
- CORS configuration for cross-origin requests
- Rate limiting to prevent abuse
- Input validation and sanitization
- Secure headers for API responses

---

## Integration Points

### External Services
- **Firebase:** Push notifications and authentication
- **Twilio:** Voice/video calling services
- **Cloudinary:** File storage and image processing
- **MongoDB:** Primary database for data persistence

### Real-time Features
- WebSocket connections for live call events
- Push notifications for mobile devices
- Real-time status updates for operators
- Live call monitoring and metrics

---

*Last Updated: September 15, 2025*  
*API Version: 1.0.0*  
*Environment: Production Ready*
