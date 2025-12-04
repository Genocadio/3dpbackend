import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { ObjectType, Field, ID, registerEnumType } from '@nestjs/graphql';
import { EvaluationForm } from '../../evaluation/entities/evaluation-form.entity';
import { User } from '../../user/entities/user.entity';
import { QuestionAnswer } from './question-answer.entity';
import { Review } from '../../review/entities/review.entity';

export enum AnswerStatus {
  PENDING = 'pending',
  INPROGRESS = 'inprogress',
  EVALUATED = 'evaluated',
}

registerEnumType(AnswerStatus, {
  name: 'AnswerStatus',
});

@ObjectType()
@Entity('answers')
export class Answer {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field(() => ID)
  @Column({ name: 'evaluation_form_id' })
  evaluationFormId: string;

  @Field(() => EvaluationForm, { nullable: true })
  @ManyToOne(() => EvaluationForm, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'evaluation_form_id' })
  evaluationForm: EvaluationForm;

  @Field(() => ID)
  @Column({ name: 'user_id' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Field(() => AnswerStatus)
  @Column({
    type: 'enum',
    enum: AnswerStatus,
    default: AnswerStatus.PENDING,
  })
  status: AnswerStatus;

  @Field(() => [QuestionAnswer], { nullable: true })
  @OneToMany(() => QuestionAnswer, (questionAnswer) => questionAnswer.answer, {
    cascade: true,
    eager: false,
  })
  questionAnswers?: QuestionAnswer[];

  @Field(() => Review, { nullable: true })
  @OneToOne(() => Review, (review) => review.answer, {
    cascade: false,
    eager: false,
  })
  review?: Review | null;

  @Field()
  @CreateDateColumn()
  createdAt: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt: Date;
}

