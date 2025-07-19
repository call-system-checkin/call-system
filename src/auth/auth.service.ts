import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { GuestService } from '../guest/guest.service';
import { OperatorsService } from '../operators/operators.service';
import { FcmService } from '../service/fcm/fcm.service';
import { RegisterGuestDto, RegisterOperatorDto } from './dtos/register.dto';
import { LoginGuestDto, LoginOperatorDto, UpdateFcmTokenDto } from './dtos/login.dto';
import { UserRole } from '../common/decorators/roles.decorator';
import { Operator } from '../operators/schema/operators.schema';
import { Guest } from '../guest/schema/guest.schema';
import * as bcrypt from 'bcrypt';
import { OperatorsBrowserService } from '../operators-broswer/operators-broswer.service';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class AuthService {
    constructor(
        private readonly guestService: GuestService,
        private readonly operatorsService: OperatorsService,
        private readonly jwtService: JwtService,
        private readonly configService: ConfigService,
        private readonly fcmService: FcmService,
        private readonly operatorsBrowserService: OperatorsBrowserService,
    ) {}

    async registerOperator(registerOperatorDto: RegisterOperatorDto) {
        const existingOperator = await this.operatorsService.findByEmail(registerOperatorDto.email);
        if (existingOperator) {
            throw new ConflictException('Operator with this email already exists');
        }
        const hashedPassword = await this.hashPassword(registerOperatorDto.password);
        const operator = await this.operatorsService.create({
            ...registerOperatorDto,
            login_password: hashedPassword,
        });

        const tokens = await this.generateTokens((operator._id as string).toString(), UserRole.OPERATOR, {
            email: operator.email,
            full_name: operator.full_name,
            fcm_token: null,
        });

        return {
            success: true,
            code: 201,
            message: 'Operator registered successfully',
            data: {
                tokens: {
                    access_token: tokens.access_token,
                    refresh_token: tokens.refresh_token,
                },
                user: tokens.user
            }
        };
    }

    async registerGuest(registerGuestDto: RegisterGuestDto) {
        const guest = await this.guestService.create(registerGuestDto);

        const tokens = await this.generateTokens((guest._id as string).toString(), UserRole.USER, {
            name: guest.name,
            language: guest.language,
        });

        return {
            success: true,
            code: 201,
            message: 'Guest registered successfully',
            data: {
                tokens: {
                    access_token: tokens.access_token,
                    refresh_token: tokens.refresh_token,
                },
                user: tokens.user
            }
        };
    }

    async loginOperator(loginOperatorDto: LoginOperatorDto, fcmToken?: string, userAgent?: string) {
        const operator = await this.operatorsService.findByEmail(loginOperatorDto.email);
        if (!operator) {
            throw new UnauthorizedException('Invalid credentials');
        }

        const isPasswordValid = await bcrypt.compare(loginOperatorDto.password, operator.login_password);
        if (!isPasswordValid) {
            throw new UnauthorizedException('Invalid credentials');
        }

        // Extract browser name from User-Agent
        let browserName = 'Unknown Browser';
        if (userAgent) {
            if (userAgent.includes('Chrome') && !userAgent.includes('Edg')) {
                browserName = 'Chrome';
            } else if (userAgent.includes('Firefox')) {
                browserName = 'Firefox';
            } else if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) {
                browserName = 'Safari';
            } else if (userAgent.includes('Edg')) {
                browserName = 'Edge';
            } else if (userAgent.includes('Opera')) {
                browserName = 'Opera';
            }
        }

        // Generate a unique identifier for the browser session
        const uniqueId = `${operator._id}-${uuidv4()}`;

        // Update FCM token and browser information
        let browserInfo: any = null;
        console.log(`🔄 FCM Token: ${fcmToken}`);
        if (fcmToken) {
            browserInfo = await this.operatorsBrowserService.saveOrUpdateOperatorBrowser(
                (operator._id as string).toString(),
                browserName,
                uniqueId,
                fcmToken,
            );

            // Add the FCM token to the operator's fcmTokens array
            await this.operatorsService.updateFcmToken(operator._id as string, fcmToken);
        }

        const tokens = await this.generateTokens((operator._id as string).toString(), UserRole.OPERATOR, {
            email: operator.email,
            full_name: operator.full_name,
            fcm_token: operator.fcmTokens || [],
        });

        return {
            success: true,
            code: 200,
            message: 'Login successful',
            data: {
                tokens: {
                    access_token: tokens.access_token,
                    refresh_token: tokens.refresh_token,
                },
                user: tokens.user,
                browser_info: browserInfo,
            },
        };
    }

    async loginGuest(email: string, password: string, loginGuestDto: LoginGuestDto) {
        const { name = '', language } = loginGuestDto;
        const guest = await this.guestService.findOrCreate({ name, language });

        const tokens = await this.generateTokens((guest._id as string).toString(), UserRole.USER, {
            name: guest.name,
            language: guest.language,
        });

        return {
            success: true,
            code: 200,
            message: 'Login successful',
            data: {
                tokens: {
                    access_token: tokens.access_token,
                    refresh_token: tokens.refresh_token,
                },
                user: tokens.user
            }
        };
    }


    async refreshToken(refreshToken: string) {
        try {
            const payload = this.jwtService.verify(refreshToken, {
                secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
            });
            if (payload.type !== 'refresh') {
                throw new UnauthorizedException('Invalid token type');
            }

            const user = await this.validateUser(payload);
            if (!user) {
                throw new UnauthorizedException('User not found');
            }

            const tokens = await this.generateTokens(payload.sub, payload.role, payload.userData);
            
            return {
                success: true,
                code: 200,
                message: 'Token refreshed successfully',
                data: {
                    tokens: {
                        access_token: tokens.access_token,
                        refresh_token: tokens.refresh_token,
                    },
                    user: tokens.user
                }
            };
        } catch (error) {
            throw new UnauthorizedException('Invalid refresh token');
        }
    }

    async validateUser(payload: any) {
        if (payload.role === UserRole.USER) {
            const guest = await this.guestService.findOne(payload.sub);
            if (!guest) return null;
            return {
                id: guest._id,
                role: UserRole.USER,
                name: guest.name,
                language: guest.language,
            };
        }
        if (payload.role === UserRole.OPERATOR) {
            const operator = await this.operatorsService.findOne(payload.sub);
            if (!operator) return null;
            return {
                id: operator._id,
                role: UserRole.OPERATOR,
                email: operator.email,
                full_name: operator.full_name,
            };
        }
        return null;
    }

    private async generateTokens(userId: string, role: UserRole, userData: any) {
        const payload = { sub: userId, role, userData };
        const accessToken = this.jwtService.sign(payload, {
            secret: this.configService.get<string>('JWT_SECRET'),
            expiresIn: '1h', // Changed from '15m' to '1h' for easier testing
        });

        const refreshToken = this.jwtService.sign(
            { ...payload, type: 'refresh' },
            {
                secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
                expiresIn: '7d',
            }
        );

        return {
            access_token: accessToken,
            refresh_token: refreshToken,
            user: {
                id: userId,
                role,
                ...userData,
            },
        };
    }

    private async hashPassword(password: string): Promise<string> {
        const saltRounds = 12;
        return bcrypt.hash(password, saltRounds);
    }

    async validateGuest(guestId: string): Promise<Guest | null> {
        return this.guestService.findOne(guestId);
    }

    async validateOperator(operatorId: string): Promise<Operator | null> {
        return this.operatorsService.findOne(operatorId);
    }

    async generateToken(payload: any) {
        return this.jwtService.sign(payload);
    }

    async sendNotificationToUser(userId: string, title: string, body: string, data?: any) {
        try {
            // Only try to find operator for FCM notifications
            const operator = await this.operatorsService.findOne(userId);
            if (operator && (operator as any).fcmToken) {
                return await this.fcmService.sendNotification((operator as any).fcmToken, title, body, data);
            }

            throw new Error('Operator not found or no FCM token available');
        } catch (error) {
            console.error('Failed to send notification:', error);
            throw error;
        }
    }

    async sendNotificationToOperator(operatorId: string, title: string, body: string, data?: any) {
        const fcmTokens = await this.operatorsBrowserService.getFcmTokensForOperator(operatorId);
        if (fcmTokens.length === 0) {
            throw new Error('No active FCM tokens found for the operator');
        }

        for (const token of fcmTokens) {
            await this.fcmService.sendNotification(token, title, body, data);
        }

        return {
            success: true,
            message: 'Notification sent to all active browser sessions',
        };
    }

    async updateFcmToken(userId: string, fcmToken: string, userRole: UserRole) {
        try {
            if (userRole === UserRole.OPERATOR) {
                await this.operatorsService.updateFcmToken(userId, fcmToken);
                return {
                    success: true,
                    code: 200,
                    message: 'FCM token updated successfully',
                    data: null,
                };
            } else {
                throw new Error('FCM tokens are only supported for operators');
            }
        } catch (error) {
            console.error('Failed to update FCM token:', error);
            throw new Error('Failed to update FCM token');
        }
    }

    async updateOperatorFcmToken(operatorId: string, updateFcmTokenDto: UpdateFcmTokenDto) {
        try {
            await this.operatorsService.updateFcmToken(operatorId, updateFcmTokenDto.fcm_token);
            
            // Get updated operator data
            const operator = await this.operatorsService.findOne(operatorId);
            if (!operator) {
                throw new UnauthorizedException('Operator not found');
            }

            return {
                success: true,
                code: 200,
                message: 'FCM token updated successfully',
                data: {
                    user: {
                        id: operatorId,
                        role: UserRole.OPERATOR,
                        email: operator.email,
                        full_name: operator.full_name,
                        fcm_token: updateFcmTokenDto.fcm_token,
                    }
                }
            };
        } catch (error) {
            console.error('Failed to update FCM token:', error);
            throw new Error('Failed to update FCM token');
        }
    }

    async updateFcmTokenByEmail(email: string, fcmToken: string) {
        try {
            const operator = await this.operatorsService.findByEmail(email);
            if (!operator) {
                throw new UnauthorizedException('Operator not found');
            }
            
            await this.operatorsService.updateFcmToken((operator._id as string).toString(), fcmToken);
            
            return {
                success: true,
                code: 200,
                message: 'FCM token updated successfully',
                data: null
            };
        } catch (error) {
            console.error('Failed to update FCM token by email:', error);
            throw new Error('Failed to update FCM token');
        }
    }
}