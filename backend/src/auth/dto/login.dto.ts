import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @IsEmail({}, { message: 'Введіть коректну електронну пошту.' })
  email: string;

  @IsString({ message: 'Заповніть це поле.' })
  @IsNotEmpty({ message: 'Заповніть це поле.' })
  password: string;
}
