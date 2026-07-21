import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class ResetPasswordDto {
  @IsString({
    message: 'Посилання для відновлення пароля недійсне або застаріле.',
  })
  @IsNotEmpty({
    message: 'Посилання для відновлення пароля недійсне або застаріле.',
  })
  token: string;

  @IsString({ message: 'Заповніть це поле.' })
  @MinLength(8, {
    message: 'Пароль має містити щонайменше 8 символів.',
  })
  password: string;
}
