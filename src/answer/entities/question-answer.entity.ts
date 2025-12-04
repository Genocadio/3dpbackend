import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ObjectType, Field, ID } from '@nestjs/graphql';
import { Answer } from './answer.entity';
import { Question } from '../../evaluation/entities/question.entity';

@ObjectType()
@Entity('question_answers')
export class QuestionAnswer {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field(() => ID)
  @Column({ name: 'answer_id' })
  answerId: string;

  @ManyToOne(() => Answer, (answer) => answer.questionAnswers, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'answer_id' })
  answer: Answer;

  @Field(() => ID)
  @Column({ name: 'question_id' })
  questionId: string;

  @ManyToOne(() => Question, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'question_id' })
  question: Question;

  @Field(() => String, { nullable: true })
  @Column({ type: 'varchar', nullable: true, name: 'selected_option_id' })
  selectedOptionId: string | null;

  @Field(() => [String], { nullable: true })
  @Column({ type: 'jsonb', nullable: true, name: 'selected_option_ids' })
  selectedOptionIds: string[] | null;

  @Field(() => String, { nullable: true })
  @Column({ type: 'text', nullable: true, name: 'text_answer' })
  textAnswer: string | null;

  @Field(() => String, { nullable: true })
  @Column({ type: 'varchar', nullable: true, name: 'file_upload_url' })
  fileUploadUrl: string | null;

  @Field()
  @CreateDateColumn()
  createdAt: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt: Date;
}






