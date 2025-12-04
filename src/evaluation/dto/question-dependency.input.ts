import { InputType, Field } from '@nestjs/graphql';
import { IsEnum, IsString, IsArray, IsOptional } from 'class-validator';
import { DependencyType } from '../entities/question-dependency.entity';

@InputType()
export class QuestionDependencyInput {
  @Field(() => DependencyType)
  @IsEnum(DependencyType)
  type: DependencyType;

  @Field(() => [String], { nullable: true })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  value?: string[];

  @Field()
  @IsString()
  dependsOnQuestionId: string;
}






