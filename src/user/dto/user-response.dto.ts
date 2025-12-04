import { ObjectType, Field, ID } from '@nestjs/graphql';
import { UserRole } from '../entities/user.entity';

@ObjectType()
export class UserResponse {
  @Field(() => ID)
  id: string;

  @Field()
  name: string;

  @Field()
  email: string;

  @Field(() => String, { nullable: true })
  phone: string | null;

  @Field(() => UserRole)
  role: UserRole;

  @Field()
  isActive: boolean;

  @Field(() => String, { nullable: true })
  organizationName: string | null;

  @Field(() => String, { nullable: true })
  roleInOrganization: string | null;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}

