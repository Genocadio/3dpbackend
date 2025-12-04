import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ObjectType, Field, ID, registerEnumType } from '@nestjs/graphql';
import { Question } from './question.entity';

export enum DependencyType {
  ANSWERED = 'answered',
  OPTION_SELECTED = 'option_selected',
  FILE_UPLOADED = 'file_uploaded',
}

registerEnumType(DependencyType, {
  name: 'DependencyType',
});

@ObjectType()
@Entity('question_dependencies')
export class QuestionDependency {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field(() => DependencyType)
  @Column({
    type: 'enum',
    enum: DependencyType,
  })
  type: DependencyType;

  @Field(() => [String], { nullable: true })
  @Column({ type: 'jsonb', nullable: true })
  value: string[] | null;

  @Field(() => ID)
  @Column({ name: 'question_id' })
  questionId: string;

  @ManyToOne(() => Question, (question) => question.dependencies, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'question_id' })
  question: Question;

  @Field(() => ID)
  @Column({ name: 'depends_on_question_id' })
  dependsOnQuestionId: string;

  @ManyToOne(() => Question, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'depends_on_question_id' })
  dependsOnQuestion: Question;
}






