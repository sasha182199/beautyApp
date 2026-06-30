import { ConfigService } from '@nestjs/config';

export function getJwtSecret(configService: ConfigService): string {
  return configService.get<string>('JWT_SECRET') || 'dev_secret';
}
