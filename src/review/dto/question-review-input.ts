import { InputType, Field } from '@nestjs/graphql';
import { IsString, IsEnum, IsOptional } from 'class-validator';
import { ManualReviewResult } from '../entities/question-review.entity';

@InputType()
export class QuestionReviewInput {
  @Field()
  @IsString()
  questionReviewId: string;

  @Field(() => ManualReviewResult)
  @IsEnum(ManualReviewResult)
  result: ManualReviewResult;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  notes?: string;
}






