import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DashboardService } from './dashboard.service';
import { DashboardResolver } from './dashboard.resolver';
import { EvaluationForm } from '../evaluation/entities/evaluation-form.entity';
import { Review } from '../review/entities/review.entity';
import { Answer } from '../answer/entities/answer.entity';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([EvaluationForm, Review, Answer]),
    AuthModule,
  ],
  providers: [DashboardService, DashboardResolver],
  exports: [DashboardService],
})
export class DashboardModule {}




