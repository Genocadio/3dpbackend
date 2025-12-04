import { InputType, Field } from '@nestjs/graphql';
import {
  IsString,
  IsArray,
  ValidateNested,
  IsOptional,
} from 'class-validator';
import { Type } from 'class-transformer';
import { SectionInput } from './section.input';

@InputType()
export class CreateEvaluationFormInput {
  @Field()
  @IsString()
  title: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  description?: string;

  @Field(() => [SectionInput])
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SectionInput)
  sections: SectionInput[];
}






