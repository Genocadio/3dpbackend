import { Resolver, Query, Mutation, Args, Context, ObjectType, Field, ID } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { UserService } from './user.service';
import { User } from './entities/user.entity';
import { RegisterInput } from './dto/register.input';
import { LoginInput } from './dto/login.input';
import { ChangePasswordInput } from './dto/change-password.input';
import { UpdateUserProfileInput } from './dto/update-user-profile.input';
import { RequestPasswordResetInput } from './dto/request-password-reset.input';
import { ResetPasswordInput } from './dto/reset-password.input';
import { UserResponse } from './dto/user-response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from './entities/user.entity';

@Resolver(() => User)
export class UserResolver {
  constructor(private readonly userService: UserService) {}

  @Mutation(() => RegisterResponse)
  @UseGuards(OptionalJwtAuthGuard)
  async register(
    @Args('input') input: RegisterInput,
    @CurrentUser() currentUser: User | null,
  ): Promise<RegisterResponse> {
    const result = await this.userService.register(input, currentUser || undefined);
    return {
      user: result.user as UserResponse,
      token: result.token,
    };
  }

  @Mutation(() => LoginResponse)
  async login(@Args('input') input: LoginInput): Promise<LoginResponse> {
    const result = await this.userService.login(input);
    return {
      user: result.user as UserResponse,
      token: result.token,
    };
  }

  @Query(() => [User])
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async users(): Promise<User[]> {
    return this.userService.findAll();
  }

  @Query(() => User)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async user(@Args('id') id: string): Promise<User> {
    return this.userService.findOne(id);
  }

  @Query(() => User)
  @UseGuards(JwtAuthGuard)
  async me(@CurrentUser() user: User): Promise<User> {
    const { password, ...result } = user;
    return result as User;
  }

  @Mutation(() => User)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async activateUser(@Args('userId') userId: string): Promise<User> {
    return this.userService.activateUser(userId);
  }

  @Mutation(() => User)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async deactivateUser(@Args('userId') userId: string): Promise<User> {
    return this.userService.deactivateUser(userId);
  }

  @Mutation(() => Boolean)
  @UseGuards(JwtAuthGuard)
  async changePassword(
    @Args('input') input: ChangePasswordInput,
    @CurrentUser() user: User,
  ): Promise<boolean> {
    return this.userService.changePassword(user.id, input);
  }

  @Mutation(() => User)
  @UseGuards(JwtAuthGuard)
  async updateProfile(
    @Args('input') input: UpdateUserProfileInput,
    @CurrentUser() user: User,
  ): Promise<User> {
    return this.userService.updateProfile(user.id, input);
  }

  @Mutation(() => Boolean)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async deleteUser(
    @Args('userId', { type: () => ID }) userId: string,
    @CurrentUser() user: User,
  ): Promise<boolean> {
    return this.userService.deleteUser(userId, user);
  }

  @Mutation(() => Boolean)
  async requestPasswordReset(
    @Args('input') input: RequestPasswordResetInput,
  ): Promise<boolean> {
    return this.userService.requestPasswordReset(input.email);
  }

  @Mutation(() => Boolean)
  async resetPassword(
    @Args('input') input: ResetPasswordInput,
  ): Promise<boolean> {
    return this.userService.resetPassword(input);
  }
}

// GraphQL Response Types
@ObjectType()
export class RegisterResponse {
  @Field(() => UserResponse)
  user: UserResponse;

  @Field()
  token: string;
}

@ObjectType()
export class LoginResponse {
  @Field(() => UserResponse)
  user: UserResponse;

  @Field()
  token: string;
}

