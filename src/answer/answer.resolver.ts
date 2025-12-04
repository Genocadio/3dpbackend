import { Resolver, Query, Mutation, Args, ID } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { AnswerService } from './answer.service';
import { Answer } from './entities/answer.entity';
import { CreateAnswerInput } from './dto/create-answer.input';
import { UpdateAnswerInput } from './dto/update-answer.input';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole, User } from '../user/entities/user.entity';
import { NonAdminGuard } from './guards/non-admin.guard';

@Resolver(() => Answer)
export class AnswerResolver {
  constructor(private readonly answerService: AnswerService) {}

  @Mutation(() => Answer)
  @UseGuards(JwtAuthGuard, NonAdminGuard)
  async createAnswer(
    @Args('input') input: CreateAnswerInput,
    @CurrentUser() user: User,
  ): Promise<Answer> {
    return this.answerService.create(input, user);
  }

  @Mutation(() => Answer)
  @UseGuards(JwtAuthGuard, NonAdminGuard)
  async updateAnswer(
    @Args('id', { type: () => ID }) id: string,
    @Args('input') input: UpdateAnswerInput,
    @CurrentUser() user: User,
  ): Promise<Answer> {
    return this.answerService.update(id, input, user);
  }

  @Mutation(() => Boolean)
  @UseGuards(JwtAuthGuard)
  async deleteAnswer(
    @Args('id', { type: () => ID }) id: string,
    @CurrentUser() user: User,
  ): Promise<boolean> {
    return this.answerService.remove(id, user);
  }

  @Query(() => [Answer])
  @UseGuards(JwtAuthGuard)
  async myAnswers(@CurrentUser() user: User): Promise<Answer[]> {
    return this.answerService.findAll(user);
  }

  @Query(() => Answer, { nullable: true })
  @UseGuards(JwtAuthGuard)
  async answerByEvaluationForm(
    @Args('evaluationFormId', { type: () => ID }) evaluationFormId: string,
    @CurrentUser() user: User,
  ): Promise<Answer | null> {
    return this.answerService.findByEvaluationForm(evaluationFormId, user);
  }

  @Query(() => Answer)
  @UseGuards(JwtAuthGuard)
  async answer(
    @Args('id', { type: () => ID }) id: string,
    @CurrentUser() user: User,
  ): Promise<Answer> {
    return this.answerService.findOne(id, user);
  }

  @Query(() => [Answer])
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async allAnswers(@CurrentUser() user: User): Promise<Answer[]> {
    return this.answerService.findAllForAdmin();
  }
}

