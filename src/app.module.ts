import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { join } from 'path';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UserModule } from './user/user.module';
import { AuthModule } from './auth/auth.module';
import { EvaluationModule } from './evaluation/evaluation.module';
import { AnswerModule } from './answer/answer.module';
import { ReviewModule } from './review/review.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { User } from './user/entities/user.entity';
import { EvaluationForm } from './evaluation/entities/evaluation-form.entity';
import { Section } from './evaluation/entities/section.entity';
import { Question } from './evaluation/entities/question.entity';
import { QuestionOption } from './evaluation/entities/question-option.entity';
import { QuestionDependency } from './evaluation/entities/question-dependency.entity';
import { QuestionMedia } from './evaluation/entities/question-media.entity';
import { Answer } from './answer/entities/answer.entity';
import { QuestionAnswer } from './answer/entities/question-answer.entity';
import { Review } from './review/entities/review.entity';
import { QuestionReview } from './review/entities/question-review.entity';
import { PasswordResetCode } from './user/entities/password-reset-code.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('DATABASE_HOST'),
        port: configService.get<number>('DATABASE_PORT'),
        username: configService.get<string>('DATABASE_USERNAME'),
        password: configService.get<string>('DATABASE_PASSWORD'),
        database: configService.get<string>('DATABASE_NAME'),
        entities: [
          User,
          PasswordResetCode,
          EvaluationForm,
          Section,
          Question,
          QuestionOption,
          QuestionDependency,
          QuestionMedia,
          Answer,
          QuestionAnswer,
          Review,
          QuestionReview,
        ],
        synchronize: true, // Set to false in production and use migrations
      }),
      inject: [ConfigService],
    }),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: join(process.cwd(), 'src/schema.gql'),
      sortSchema: true,
      context: ({ req }) => ({ req }),
    }),
    UserModule,
    AuthModule,
    EvaluationModule,
    AnswerModule,
    ReviewModule,
    DashboardModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
