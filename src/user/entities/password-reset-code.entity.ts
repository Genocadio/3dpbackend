import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';
import { ObjectType, Field, ID } from '@nestjs/graphql';

@ObjectType()
@Entity('password_reset_codes')
@Index(['email'])
export class PasswordResetCode {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field()
  @Column()
  email: string;

  @Field()
  @Column({ length: 5 })
  code: string;

  @Field()
  @Column({ name: 'expires_at', type: 'timestamp' })
  expiresAt: Date;

  @Field()
  @CreateDateColumn()
  createdAt: Date;
}


