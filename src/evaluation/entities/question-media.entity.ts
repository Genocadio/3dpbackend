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
@Entity('question_media')
export class QuestionMedia {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field()
  @Column()
  url: string;

  @Field()
  @Column({ type: 'int', default: 0 })
  order: number;

  @Field(() => ID)
  @Column({ name: 'question_id' })
  questionId: string;

  @ManyToOne(() => Question, (question) => question.media, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'question_id' })
  question: Question;
}






