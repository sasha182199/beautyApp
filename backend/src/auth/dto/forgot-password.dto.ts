import { IsEmail } from 'class-validator';

export class ForgotPasswordDto {
  @IsEmail({}, { message: 'Введіть коректну електронну пошту.' })
  email: string;
}
