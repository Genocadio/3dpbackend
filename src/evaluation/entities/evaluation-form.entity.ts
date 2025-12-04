import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ObjectType, Field, ID } from '@nestjs/graphql';
import { Section } from './section.entity';
import { User } from '../../user/entities/user.entity';

@ObjectType()
@Entity('evaluation_forms')
export class EvaluationForm {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field()
  @Column()
  title: string;

  @Field(() => String, { nullable: true })
  @Column({ type: 'varchar', nullable: true })
  description: string | null;

  @Field(() => [Section], { nullable: true })
  @OneToMany(() => Section, (section) => section.evaluationForm, {
    cascade: true,
    eager: false,
  })
  sections?: Section[];

  @Field(() => ID)
  @Column({ name: 'created_by_id' })
  createdById: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'created_by_id' })
  createdBy: User;

  @Field()
  @CreateDateColumn()
  createdAt: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt: Date;
}

