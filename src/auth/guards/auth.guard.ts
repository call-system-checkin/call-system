import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    console.log('AuthGuard: Processing request to:', request.url);
    console.log('AuthGuard: Authorization header:', request.headers.authorization);

    const token = this.extractTokenFromHeader(request);
    if (!token) {
      console.log('AuthGuard: No token found in header');
      throw new UnauthorizedException('Token is missing');
    }

    try {
      const payload = await this.jwtService.verifyAsync(token, {
        secret: this.configService.get<string>('JWT_SECRET'),
      });

      console.log('AuthGuard: Token payload:', payload);

      // Add both 'sub' and 'id' to the user object for compatibility
      request.user = {
        ...payload,
        id: payload.sub,
        sub: payload.sub,
      };

      console.log('AuthGuard: User object set:', request.user);
    } catch (error) {
      console.log('AuthGuard: Token verification failed:', error.message);
      throw new UnauthorizedException('Invalid token');
    }

    return true;
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}