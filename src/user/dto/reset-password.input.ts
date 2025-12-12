import { InputType, Field } from '@nestjs/graphql';
import { IsEmail, IsString, MinLength, Length } from 'class-validator';

@InputType()
export class ResetPasswordInput {
  @Field()
  @IsEmail()
  @IsString()
  email: string;

  @Field()
  @IsString()
  @Length(5, 5, { message: 'Code must be exactly 5 digits' })
  code: string;

  @Field()
  @IsString()
  @MinLength(8)
  newPassword: string;
}


