import { InputType, Field } from '@nestjs/graphql';
import {
  IsString,
  IsEnum,
  IsInt,
  IsArray,
  ValidateNested,
  IsOptional,
  Min,
  ValidateIf,
} from 'class-validator';
import { Type } from 'class-transformer';
import { QuestionType, FileType } from '../entities/question.entity';
import { QuestionOptionInput } from './question-option.input';
import { QuestionDependencyInput } from './question-dependency.input';
import { QuestionMediaInput } from './question-media.input';

@InputType()
export class QuestionInput {
  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  id?: string;

  @Field()
  @IsString()
  text: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  description?: string;

  @Field(() => QuestionType)
  @IsEnum(QuestionType)
  type: QuestionType;

  @Field()
  @IsInt()
  @Min(0)
  maxScore: number;

  @Field(() => FileType, { nullable: true })
  @ValidateIf((o) => o.type === QuestionType.FILE_UPLOAD)
  @IsOptional()
  @IsEnum(FileType)
  fileType?: FileType;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  instructions?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsInt()
  @Min(0)
  order?: number;

  @Field(() => [QuestionOptionInput], { nullable: true })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuestionOptionInput)
  options?: QuestionOptionInput[];

  @Field(() => [QuestionDependencyInput], { nullable: true })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuestionDependencyInput)
  dependencies?: QuestionDependencyInput[];

  @Field(() => [QuestionMediaInput], { nullable: true })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuestionMediaInput)
  media?: QuestionMediaInput[];
}






