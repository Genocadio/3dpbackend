import { InputType, Field } from '@nestjs/graphql';
import { IsString, IsBoolean, IsInt, Min, IsOptional } from 'class-validator';

@InputType()
export class QuestionOptionInput {
  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  id?: string;

  @Field()
  @IsString()
  text: string;

  @Field(() => Boolean, { nullable: true })
  @IsOptional()
  @IsBoolean()
  isCorrect?: boolean | null;

  @Field({ nullable: true })
  @IsOptional()
  @IsInt()
  @Min(0)
  order?: number;
}






