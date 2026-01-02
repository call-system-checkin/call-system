# NestJS Real-Time Call Project

This project implements a real-time communication backend using NestJS, MongoDB, Twilio, AirCall, and Firebase Cloud Messaging (FCM), structured according to the provided sequence diagram.
```
link to seguence diagram: https://www.canva.com/design/DAGr_5bZuG8/MasP0pGPB8lDLazMdVaeww/edit
```
## Features

- Modular NestJS backend (Guests, Operators, Rooms, Twilio/AirCall/FCM integrations)
- MongoDB for persistent storage
- Dockerized for local development and production
- Environment-based configuration (.env.dev, .env.prod)
- Ready for CI/CD

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/yourusername/yourrepo.git
cd yourrepo
```

### 2. Set up Environment Variables

Create `.env.dev` for development and `.env.prod` for production. Example:

```dotenv
# .env.dev
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://mongo:27017/yourapp-dev
JWT_SECRET=dev-secret-key
TWILIO_ACCOUNT_SID=your_dev_twilio_sid
TWILIO_AUTH_TOKEN=your_dev_twilio_token
AIRCALL_API_KEY=your_dev_aircall_key
AIRCALL_API_SECRET=your_dev_aircall_secret
FCM_SERVER_KEY=your_dev_fcm_key
```

```dotenv
# .env.prod
NODE_ENV=production
PORT=3000
MONGODB_URI=mongodb://mongo:27017/yourapp-prod
JWT_SECRET=prod-secret-key
TWILIO_ACCOUNT_SID=your_prod_twilio_sid
TWILIO_AUTH_TOKEN=your_prod_twilio_token
AIRCALL_API_KEY=your_prod_aircall_key
AIRCALL_API_SECRET=your_prod_aircall_secret
FCM_SERVER_KEY=your_prod_fcm_key
```

### 3. Running the Application

#### For Local Development (with hot reload):

```bash
docker-compose up --build
or docker compose build
```
- Uses `docker-compose.yml`
- Loads `.env.dev`
- Mounts your code for live updates

#### For Production:

```bash
docker-compose -f docker-compose.prod.yml up --build -d
```
- Uses `docker-compose.prod.yml`
- Loads `.env.prod`
- Runs the built app image (no code mounting)

### 4. Stopping the Application

```bash
docker-compose down
# or, for production
docker-compose -f docker-compose.prod.yml down
```

---

## Project Structure

```
src/
  app.module.ts
  main.ts
  guest/
  operators/
  rooms/
  twilio/
  aircall/
  fcm/
  common/
  config/
```

---

## Environment Files

- `.env.dev`: For development, used by `docker-compose.yml`.
- `.env.prod`: For production, used by `docker-compose.prod.yml`.
- Add secrets or API keys for services as needed (see above).

---

## License

MIT

## Auth and Role Notes

- Controllers split by concern in `src/auth/controllers` (operator, guest, session, profile).
- Guards (`AuthGuard`, `RolesGuard`) provided by `AuthModule`; decorate handlers with `@Roles` and `UserRole`.
- Token refresh endpoint: `POST /auth/refresh` with `{ "refresh_token": "<token>" }`.
- Guest registration payload: `{ name, email?, password?, language? }`.
- Operator FCM updates require operator role at `POST /auth/fcm-token`.

## Quick Migration Checklist

- Point frontend refresh flow to `/auth/refresh`.
- Align guest signup to use `name`/`language` instead of `full_name`/`preferred_language`.
- Use role guards on protected routes; attach JWT `role` claim via `TokenService`.
- Run backend auth tests: `npm test -- --runInBand --testPathPattern=src/auth`.