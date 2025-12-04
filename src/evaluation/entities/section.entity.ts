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
import { ObjectType, Field, ID } from '@nestjs/graphql';
import { EvaluationForm } from './evaluation-form.entity';
import { Question } from './question.entity';

@ObjectType()
@Entity('sections')
export class Section {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field()
  @Column()
  title: string;

  @Field(() => String, { nullable: true })
  @Column({ type: 'varchar', nullable: true })
  description: string | null;

  @Field()
  @Column({ type: 'int', default: 0 })
  order: number;

  @Field(() => ID)
  @Column({ name: 'evaluation_form_id' })
  evaluationFormId: string;

  @ManyToOne(() => EvaluationForm, (form) => form.sections, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'evaluation_form_id' })
  evaluationForm: EvaluationForm;

  @Field(() => [Question], { nullable: true })
  @OneToMany(() => Question, (question) => question.section, {
    cascade: true,
    eager: false,
  })
  questions?: Question[];

  @Field()
  @CreateDateColumn()
  createdAt: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt: Date;
}

