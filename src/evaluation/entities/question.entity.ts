import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { ObjectType, Field, ID, registerEnumType } from '@nestjs/graphql';
import { Section } from './section.entity';
import { QuestionOption } from './question-option.entity';
import { QuestionDependency } from './question-dependency.entity';
import { QuestionMedia } from './question-media.entity';

export enum QuestionType {
  SINGLE_LINE = 'single_line',
  PARAGRAPH = 'paragraph',
  MCQ_SINGLE = 'mcq_single',
  MCQ_MULTIPLE = 'mcq_multiple',
  FILE_UPLOAD = 'file_upload',
}

export enum FileType {
  DOC = 'doc',
  IMAGE = 'image',
  ZIP = 'zip',
  ALL = 'all',
}

registerEnumType(QuestionType, {
  name: 'QuestionType',
});

registerEnumType(FileType, {
  name: 'FileType',
});

@ObjectType()
@Entity('questions')
export class Question {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field()
  @Column({ type: 'text' })
  text: string;

  @Field(() => String, { nullable: true })
  @Column({ type: 'varchar', nullable: true })
  description: string | null;

  @Field(() => QuestionType)
  @Column({
    type: 'enum',
    enum: QuestionType,
  })
  type: QuestionType;

  @Field()
  @Column({ type: 'int' })
  maxScore: number;

  @Field(() => FileType, { nullable: true })
  @Column({
    type: 'enum',
    enum: FileType,
    nullable: true,
  })
  fileType: FileType | null;

  @Field(() => String, { nullable: true })
  @Column({ type: 'varchar', nullable: true })
  instructions: string | null;

  @Field()
  @Column({ type: 'int', default: 0 })
  order: number;

  @Field(() => ID)
  @Column({ name: 'section_id' })
  sectionId: string;

  @ManyToOne(() => Section, (section) => section.questions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'section_id' })
  section: Section;

  @Field(() => [QuestionOption], { nullable: true })
  @OneToMany(() => QuestionOption, (option) => option.question, {
    cascade: true,
    eager: false,
  })
  options?: QuestionOption[];

  @Field(() => [QuestionDependency], { nullable: true })
  @OneToMany(() => QuestionDependency, (dependency) => dependency.question, {
    cascade: true,
    eager: false,
  })
  dependencies?: QuestionDependency[];

  @Field(() => [QuestionMedia], { nullable: true })
  @OneToMany(() => QuestionMedia, (media) => media.question, {
    cascade: true,
    eager: false,
  })
  media?: QuestionMedia[];

  @Field()
  @CreateDateColumn()
  createdAt: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt: Date;
}

