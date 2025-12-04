import { Resolver, Query, Mutation, Args, ID } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { ReviewService } from './review.service';
import { Review } from './entities/review.entity';
import { ReviewAnswerInput } from './dto/review-answer.input';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../user/entities/user.entity';

@Resolver(() => Review)
export class ReviewResolver {
  constructor(private readonly reviewService: ReviewService) {}

  @Mutation(() => Review)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async reviewAnswer(
    @Args('answerId', { type: () => ID, nullable: false }) answerId: string,
    @Args('input') input: ReviewAnswerInput,
  ): Promise<Review> {
    return this.reviewService.manualReview(
      answerId,
      input.questionReviews,
      input.notes,
    );
  }

  @Query(() => Review, { nullable: true })
  @UseGuards(JwtAuthGuard)
  async review(
    @Args('id', { type: () => ID }) id: string,
  ): Promise<Review> {
    return this.reviewService.findOne(id);
  }

  @Query(() => Review, { nullable: true })
  @UseGuards(JwtAuthGuard)
  async answerReview(
    @Args('answerId', { type: () => ID }) answerId: string,
  ): Promise<Review | null> {
    return this.reviewService.findByAnswerId(answerId);
  }
}
