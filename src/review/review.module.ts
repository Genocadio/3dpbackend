import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReviewService } from './review.service';
import { ReviewResolver } from './review.resolver';
import { Review } from './entities/review.entity';
import { QuestionReview } from './entities/question-review.entity';
import { Answer } from '../answer/entities/answer.entity';
import { QuestionAnswer } from '../answer/entities/question-answer.entity';
import { Question } from '../evaluation/entities/question.entity';
import { QuestionOption } from '../evaluation/entities/question-option.entity';
import { QuestionDependency } from '../evaluation/entities/question-dependency.entity';
import { EvaluationForm } from '../evaluation/entities/evaluation-form.entity';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Review,
      QuestionReview,
      Answer,
      QuestionAnswer,
      Question,
      QuestionOption,
      QuestionDependency,
      EvaluationForm,
    ]),
    AuthModule,
  ],
  providers: [ReviewService, ReviewResolver],
  exports: [ReviewService],
})
export class ReviewModule {}
