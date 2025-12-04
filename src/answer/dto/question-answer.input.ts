import { InputType, Field } from '@nestjs/graphql';
import { IsString, IsArray, IsOptional, ValidateIf } from 'class-validator';

@InputType()
export class QuestionAnswerInput {
  @Field()
  @IsString()
  questionId: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @ValidateIf((o) => o.selectedOptionIds === undefined && o.textAnswer === undefined && o.fileUploadUrl === undefined)
  selectedOptionId?: string;

  @Field(() => [String], { nullable: true })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ValidateIf((o) => o.selectedOptionId === undefined && o.textAnswer === undefined && o.fileUploadUrl === undefined)
  selectedOptionIds?: string[];

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @ValidateIf((o) => o.selectedOptionId === undefined && o.selectedOptionIds === undefined && o.fileUploadUrl === undefined)
  textAnswer?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @ValidateIf((o) => o.selectedOptionId === undefined && o.selectedOptionIds === undefined && o.textAnswer === undefined)
  fileUploadUrl?: string;
}






