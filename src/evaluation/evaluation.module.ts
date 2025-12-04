import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EvaluationService } from './evaluation.service';
import { EvaluationResolver } from './evaluation.resolver';
import { EvaluationForm } from './entities/evaluation-form.entity';
import { Section } from './entities/section.entity';
import { Question } from './entities/question.entity';
import { QuestionOption } from './entities/question-option.entity';
import { QuestionDependency } from './entities/question-dependency.entity';
import { QuestionMedia } from './entities/question-media.entity';
import { AuthModule } from '../auth/auth.module';
import { Answer } from '../answer/entities/answer.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      EvaluationForm,
      Section,
      Question,
      QuestionOption,
      QuestionDependency,
      QuestionMedia,
      Answer,
    ]),
    AuthModule,
  ],
  providers: [EvaluationService, EvaluationResolver],
  exports: [EvaluationService],
})
export class EvaluationModule {}






