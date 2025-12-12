import { ObjectType, Field } from '@nestjs/graphql';

@ObjectType()
export class DeleteEvaluationFormResponse {
  @Field()
  success: boolean;

  @Field()
  message: string;

  @Field(() => [String], { nullable: true })
  answerIds?: string[] | null;
}


