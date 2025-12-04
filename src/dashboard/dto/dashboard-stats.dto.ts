import { ObjectType, Field, Int } from '@nestjs/graphql';
import { Review } from '../../review/entities/review.entity';
import { Answer } from '../../answer/entities/answer.entity';

@ObjectType()
export class DashboardStats {
  @Field(() => Int)
  totalEvaluationCount: number;

  @Field(() => Int)
  totalReviewsCount: number;

  @Field(() => [Review])
  incompleteReviews: Review[];

  @Field(() => Int)
  totalSubmissionsCount: number;

  @Field(() => [Answer])
  unreviewedSubmissions: Answer[];
}




