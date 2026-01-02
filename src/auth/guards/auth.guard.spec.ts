import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ExecutionContext } from '@nestjs/common';
import { AuthGuard } from './auth.guard';

const createExecutionContext = (headers: Record<string, string>) =>
  ({
    switchToHttp: () => ({
      getRequest: () => ({ headers }),
    }),
  }) as unknown as ExecutionContext;

describe('AuthGuard', () => {
  const jwtService = {
    verifyAsync: jest.fn(),
  } as unknown as JwtService;
  const configService = {
    get: jest.fn().mockReturnValue('secret'),
  } as unknown as ConfigService;

  afterEach(() => {
    jest.resetAllMocks();
  });

  it('throws when token missing', async () => {
    const guard = new AuthGuard(jwtService, configService);
    await expect(guard.canActivate(createExecutionContext({}))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('attaches user when token valid', async () => {
    const payload = { sub: '123', role: 'operator' };
    (jwtService.verifyAsync as jest.Mock).mockResolvedValue(payload);
    const guard = new AuthGuard(jwtService, configService);
    const req: any = { headers: { authorization: 'Bearer token' } };
    const ctx = {
      switchToHttp: () => ({ getRequest: () => req }),
    } as unknown as ExecutionContext;

    const result = await guard.canActivate(ctx);
    expect(result).toBe(true);
    expect(req.user).toMatchObject({ sub: '123', role: 'operator' });
  });
});

