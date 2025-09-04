import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';


async function bootstrap() {
  // const app = await NestFactory.create(AppModule, {
  //   cors: {
  //     origin: process.env.NEXT_PUBLIC_APP_URL?.split(',') || ['http://localhost:3001'],
  //     methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  //     allowedHeaders: ['Content-Type', 'Accept', 'Authorization', 'User-Agent'],
  //     credentials: true,
      
  //   },
  //   crossOrigin: 'anonymous',
  // });
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.enableCors({
    origin: process.env.NEXT_PUBLIC_APP_URL?.split(',') || ['https://app.kimtry.blog', 'https://testing.loca.lt', 'http://localhost:3001'],
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Accept', 'Authorization', 'User-Agent', 'X-API-KEY'],
    credentials: true,
    // exposedHeaders: ['x-api-key']
  });
  // Enable CORS
//   app.enableCors({
//     origin: process.env.NEXT_PUBLIC_APP_URL?.split(',') || [
//       // 'app.kimtry.blog', // Ensure this matches your frontend URL
//       // 'https://testing.loca.lt', // Ensure this matches your frontend URL
//       'http://localhost:3001', // Explicitly allow localhost
//   ],
//   methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
//   allowedHeaders: ['Content-Type', 'Accept', 'Authorization', 'User-Agent'],
//   credentials: true,
// });

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
