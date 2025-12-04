import { InputType, Field } from '@nestjs/graphql';
import { IsArray, ValidateNested, IsString, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';
import { QuestionReviewInput } from './question-review-input';

@InputType()
export class ReviewAnswerInput {
  @Field(() => [QuestionReviewInput])
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuestionReviewInput)
  questionReviews: QuestionReviewInput[];

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  notes?: string;
}






