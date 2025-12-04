import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ObjectType, Field, ID, registerEnumType } from '@nestjs/graphql';
import { Review } from './review.entity';
import { QuestionAnswer } from '../../answer/entities/question-answer.entity';
import { Question } from '../../evaluation/entities/question.entity';

export enum ReviewType {
  AUTO = 'AUTO',
  MANUAL = 'MANUAL',
}

export enum ManualReviewResult {
  CORRECT = 'correct',
  PARTIALLY_CORRECT = 'partially_correct',
  INCORRECT = 'incorrect',
  VALID = 'valid',
  INVALID = 'invalid',
}

registerEnumType(ReviewType, {
  name: 'ReviewType',
});

registerEnumType(ManualReviewResult, {
  name: 'ManualReviewResult',
});

@ObjectType()
@Entity('question_reviews')
export class QuestionReview {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field(() => ID)
  @Column({ name: 'review_id' })
  reviewId: string;

  @ManyToOne(() => Review, (review) => review.questionReviews, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'review_id' })
  review: Review;

  @Field(() => ID, { nullable: true })
  @Column({ name: 'question_answer_id', nullable: true })
  questionAnswerId: string | null;

  @ManyToOne(() => QuestionAnswer, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'question_answer_id' })
  questionAnswer: QuestionAnswer | null;

  @Field(() => ID)
  @Column({ name: 'question_id' })
  questionId: string;

  @ManyToOne(() => Question, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'question_id' })
  question: Question;

  @Field()
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0, name: 'user_score' })
  userScore: number;

  @Field()
  @Column({ type: 'decimal', precision: 10, scale: 2, name: 'max_score' })
  maxScore: number;

  @Field(() => ReviewType)
  @Column({
    type: 'enum',
    enum: ReviewType,
    default: ReviewType.AUTO,
  })
  reviewType: ReviewType;

  @Field(() => ManualReviewResult, { nullable: true })
  @Column({
    type: 'enum',
    enum: ManualReviewResult,
    nullable: true,
    name: 'manual_review_result',
  })
  manualReviewResult: ManualReviewResult | null;

  @Field(() => String, { nullable: true })
  @Column({ type: 'text', nullable: true, name: 'manual_notes' })
  manualNotes: string | null;

  @Field()
  @CreateDateColumn()
  createdAt: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt: Date;
}






