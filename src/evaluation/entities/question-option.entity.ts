import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ObjectType, Field, ID } from '@nestjs/graphql';
import { Question } from './question.entity';

@ObjectType()
@Entity('question_options')
export class QuestionOption {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field()
  @Column()
  text: string;

  @Field(() => Boolean, { nullable: true })
  @Column({ type: 'boolean', nullable: true })
  isCorrect: boolean | null;

  @Field()
  @Column({ type: 'int', default: 0 })
  order: number;

  @Field(() => ID)
  @Column({ name: 'question_id' })
  questionId: string;

  @ManyToOne(() => Question, (question) => question.options, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'question_id' })
  question: Question;
}






