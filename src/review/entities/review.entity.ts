import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { ObjectType, Field, ID, registerEnumType } from '@nestjs/graphql';
import { Answer } from '../../answer/entities/answer.entity';
import { QuestionReview } from './question-review.entity';

export enum ReviewStatus {
  AUTO = 'AUTO',
  COMPLETE = 'COMPLETE',
  REJECTED = 'REJECTED',
}

registerEnumType(ReviewStatus, {
  name: 'ReviewStatus',
});

@ObjectType()
@Entity('reviews')
export class Review {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field(() => ID)
  @Column({ name: 'answer_id', unique: true })
  answerId: string;

  @OneToOne(() => Answer, (answer) => answer.review, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'answer_id' })
  answer: Answer;

  @Field(() => ReviewStatus)
  @Column({
    type: 'enum',
    enum: ReviewStatus,
    default: ReviewStatus.AUTO,
  })
  status: ReviewStatus;

  @Field(() => String, { nullable: true })
  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Field(() => [String], { nullable: true })
  @Column({ type: 'jsonb', nullable: true, name: 'unanswered_question_ids' })
  unansweredQuestionIds: string[] | null;

  @Field()
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  totalScore: number;

  @Field()
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0, name: 'max_possible_score' })
  maxPossibleScore: number;

  @Field(() => [QuestionReview], { nullable: true })
  @OneToMany(() => QuestionReview, (questionReview) => questionReview.review, {
    cascade: true,
    eager: false,
  })
  questionReviews?: QuestionReview[];

  @Field()
  @CreateDateColumn()
  createdAt: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt: Date;
}

