import { InputType, Field, PartialType } from '@nestjs/graphql';
import { CreateEvaluationFormInput } from './create-evaluation-form.input';

@InputType()
export class UpdateEvaluationFormInput extends PartialType(
  CreateEvaluationFormInput,
) {}






