import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @IsString({ message: 'Заповніть це поле.' })
  @IsNotEmpty({ message: 'Заповніть це поле.' })
  salonName: string;

  @IsEmail({}, { message: 'Введіть коректну електронну пошту.' })
  email: string;

  @IsString({ message: 'Заповніть це поле.' })
  @MinLength(8, {
    message: 'Пароль має містити щонайменше 8 символів.',
  })
  password: string;

  @IsString({ message: 'Заповніть це поле.' })
  @IsNotEmpty({ message: 'Заповніть це поле.' })
  firstName: string;

  @IsOptional()
  @IsString({ message: 'Введіть коректний номер телефону.' })
  @Matches(/^[+()\d\s-]{7,20}$/, {
    message: 'Введіть коректний номер телефону.',
  })
  phone?: string;
}
