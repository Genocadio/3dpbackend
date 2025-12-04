import { InputType, Field } from '@nestjs/graphql';
import { IsString, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { QuestionAnswerInput } from './question-answer.input';

@InputType()
export class CreateAnswerInput {
  @Field()
  @IsString()
  evaluationFormId: string;

  @Field(() => [QuestionAnswerInput])
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuestionAnswerInput)
  questionAnswers: QuestionAnswerInput[];
}

