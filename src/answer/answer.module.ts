import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AnswerService } from './answer.service';
import { AnswerResolver } from './answer.resolver';
import { Answer } from './entities/answer.entity';
import { QuestionAnswer } from './entities/question-answer.entity';
import { EvaluationForm } from '../evaluation/entities/evaluation-form.entity';
import { Question } from '../evaluation/entities/question.entity';
import { QuestionOption } from '../evaluation/entities/question-option.entity';
import { AuthModule } from '../auth/auth.module';
import { ReviewModule } from '../review/review.module';
import { Review } from '../review/entities/review.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Answer,
      QuestionAnswer,
      EvaluationForm,
      Question,
      QuestionOption,
      Review,
    ]),
    AuthModule,
    ReviewModule,
  ],
  providers: [AnswerService, AnswerResolver],
  exports: [AnswerService],
})
export class AnswerModule {}

