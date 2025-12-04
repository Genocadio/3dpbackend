import { Resolver, Query, Mutation, Args, ID } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { EvaluationService } from './evaluation.service';
import { EvaluationForm } from './entities/evaluation-form.entity';
import { CreateEvaluationFormInput } from './dto/create-evaluation-form.input';
import { UpdateEvaluationFormInput } from './dto/update-evaluation-form.input';
import { DeleteEvaluationFormResponse } from './dto/delete-evaluation-form.response';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole, User } from '../user/entities/user.entity';

@Resolver(() => EvaluationForm)
export class EvaluationResolver {
  constructor(private readonly evaluationService: EvaluationService) {}

  @Mutation(() => EvaluationForm)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async createEvaluationForm(
    @Args('input') input: CreateEvaluationFormInput,
    @CurrentUser() user: User,
  ): Promise<EvaluationForm> {
    return this.evaluationService.create(input, user);
  }

  @Mutation(() => EvaluationForm)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async updateEvaluationForm(
    @Args('id', { type: () => ID }) id: string,
    @Args('input') input: UpdateEvaluationFormInput,
  ): Promise<EvaluationForm> {
    return this.evaluationService.update(id, input);
  }

  @Mutation(() => DeleteEvaluationFormResponse)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async deleteEvaluationForm(
    @Args('id', { type: () => ID }) id: string,
  ): Promise<DeleteEvaluationFormResponse> {
    return this.evaluationService.remove(id);
  }

  @Query(() => [EvaluationForm])
  @UseGuards(JwtAuthGuard)
  async evaluationForms(): Promise<EvaluationForm[]> {
    return this.evaluationService.findAll();
  }

  @Query(() => EvaluationForm)
  @UseGuards(JwtAuthGuard)
  async evaluationForm(
    @Args('id', { type: () => ID }) id: string,
  ): Promise<EvaluationForm> {
    return this.evaluationService.findOne(id);
  }
}






