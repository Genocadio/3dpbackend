import { InputType, Field } from '@nestjs/graphql';
import { IsString, IsInt, Min } from 'class-validator';

@InputType()
export class QuestionMediaInput {
  @Field({ nullable: true })
  @IsString()
  url?: string;

  @Field({ nullable: true })
  @IsInt()
  @Min(0)
  order?: number;
}






