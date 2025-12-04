import { InputType, Field, PartialType } from '@nestjs/graphql';
import { IsString, IsArray, ValidateNested, IsOptional, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';
import { CreateAnswerInput } from './create-answer.input';
import { QuestionAnswerInput } from './question-answer.input';
import { AnswerStatus } from '../entities/answer.entity';

@InputType()
export class UpdateAnswerInput {
  @Field(() => AnswerStatus, { nullable: true })
  @IsOptional()
  @IsEnum(AnswerStatus)
  status?: AnswerStatus;

  @Field(() => [QuestionAnswerInput], { nullable: true })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuestionAnswerInput)
  questionAnswers?: QuestionAnswerInput[];
}






