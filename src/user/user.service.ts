import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User, UserRole } from './entities/user.entity';
import { RegisterInput } from './dto/register.input';
import { LoginInput } from './dto/login.input';
import { ChangePasswordInput } from './dto/change-password.input';
import { UpdateUserProfileInput } from './dto/update-user-profile.input';
import { RequestPasswordResetInput } from './dto/request-password-reset.input';
import { ResetPasswordInput } from './dto/reset-password.input';
import { PasswordResetCode } from './entities/password-reset-code.entity';
import { EmailService } from './services/email.service';

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(PasswordResetCode)
    private passwordResetCodeRepository: Repository<PasswordResetCode>,
    private jwtService: JwtService,
    private emailService: EmailService,
  ) {}

  async register(input: RegisterInput, currentUser?: User) {
    // Check if email already exists
    const existingUser = await this.userRepository.findOne({
      where: { email: input.email },
    });

    if (existingUser) {
      throw new ConflictException('Email already exists');
    }

    // Check if this is the first user (auto-admin)
    const userCount = await this.userRepository.count();
    const isFirstUser = userCount === 0;

    // Determine role
    let role = UserRole.USER;
    if (isFirstUser) {
      role = UserRole.ADMIN;
    } else if (input.role === 'ADMIN') {
      // Only admins can register other admins
      if (!currentUser || currentUser.role !== UserRole.ADMIN) {
        throw new UnauthorizedException(
          'Only admins can register new admin users',
        );
      }
      role = UserRole.ADMIN;
    }

    // Validate organization fields for normal users
    if (role === UserRole.USER) {
      if (!input.organizationName || !input.roleInOrganization) {
        throw new BadRequestException(
          'Organization name and role in organization are required for normal users',
        );
      }
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(input.password, 10);

    // Create user
    const user = this.userRepository.create({
      name: input.name,
      email: input.email,
      phone: input.phone || null,
      password: hashedPassword,
      role,
      organizationName:
        role === UserRole.USER ? input.organizationName : null,
      roleInOrganization:
        role === UserRole.USER ? input.roleInOrganization : null,
      isActive: true,
    });

    const savedUser = await this.userRepository.save(user);

    // Generate JWT token
    const payload = { email: savedUser.email, sub: savedUser.id };
    const token = this.jwtService.sign(payload);

    // Remove password from response
    const { password, ...result } = savedUser;

    return {
      user: result as Omit<User, 'password'>,
      token,
    };
  }

  async login(loginInput: LoginInput) {
    const user = await this.userRepository.findOne({
      where: { email: loginInput.email },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('User account is deactivated');
    }

    const isPasswordValid = await bcrypt.compare(
      loginInput.password,
      user.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = { email: user.email, sub: user.id };
    const token = this.jwtService.sign(payload);

    const { password, ...result } = user;

    return {
      user: result as Omit<User, 'password'>,
      token,
    };
  }

  async findAll(): Promise<User[]> {
    return this.userRepository.find({
      select: ['id', 'name', 'email', 'phone', 'role', 'isActive', 'organizationName', 'roleInOrganization', 'createdAt', 'updatedAt'],
    });
  }

  async findOne(id: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id },
      select: ['id', 'name', 'email', 'phone', 'role', 'isActive', 'organizationName', 'roleInOrganization', 'createdAt', 'updatedAt'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async activateUser(userId: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    user.isActive = true;
    const updatedUser = await this.userRepository.save(user);

    const { password, ...result } = updatedUser;
    return result as User;
  }

  async deactivateUser(userId: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    user.isActive = false;
    const updatedUser = await this.userRepository.save(user);

    const { password, ...result } = updatedUser;
    return result as User;
  }

  async validateUser(email: string, password: string): Promise<User | null> {
    const user = await this.userRepository.findOne({
      where: { email },
    });

    if (!user) {
      return null;
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid || !user.isActive) {
      return null;
    }

    return user;
  }

  async changePassword(
    userId: string,
    input: ChangePasswordInput,
  ): Promise<boolean> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(
      input.currentPassword,
      user.password,
    );

    if (!isCurrentPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    // Hash new password
    const hashedNewPassword = await bcrypt.hash(input.newPassword, 10);

    // Update password
    user.password = hashedNewPassword;
    await this.userRepository.save(user);

    return true;
  }

  async deleteUser(userIdToDelete: string, currentUser: User): Promise<boolean> {
    // Only admins can delete users
    if (currentUser.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only admins can delete users');
    }

    // Admins cannot delete themselves
    if (currentUser.id === userIdToDelete) {
      throw new BadRequestException('Admins cannot delete themselves');
    }

    const userToDelete = await this.userRepository.findOne({
      where: { id: userIdToDelete },
    });

    if (!userToDelete) {
      throw new NotFoundException('User not found');
    }

    await this.userRepository.remove(userToDelete);
    return true;
  }

  async updateProfile(
    userId: string,
    input: UpdateUserProfileInput,
  ): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Update allowed fields
    if (input.name !== undefined) {
      user.name = input.name;
    }
    if (input.phone !== undefined) {
      user.phone = input.phone || null;
    }
    if (input.organizationName !== undefined) {
      user.organizationName = input.organizationName || null;
    }
    if (input.roleInOrganization !== undefined) {
      user.roleInOrganization = input.roleInOrganization || null;
    }

    const updatedUser = await this.userRepository.save(user);

    const { password, ...result } = updatedUser;
    return result as User;
  }

  async requestPasswordReset(email: string): Promise<boolean> {
    // Check if email exists in database
    const user = await this.userRepository.findOne({
      where: { email },
    });

    // Always return success for security (don't reveal if email exists)
    if (!user) {
      return true;
    }

    // Delete any existing reset codes for this email
    await this.passwordResetCodeRepository.delete({ email });

    // Generate 5-digit code (00000-99999)
    const code = Math.floor(10000 + Math.random() * 90000).toString();

    // Set expiration to 15 minutes from now
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 15);

    // Save new reset code
    const resetCode = this.passwordResetCodeRepository.create({
      email,
      code,
      expiresAt,
    });
    await this.passwordResetCodeRepository.save(resetCode);

    // Send email via email service
    try {
      await this.emailService.sendPasswordResetEmail(email, code);
      this.logger.log(
        `Password reset email request processed successfully for ${email}`,
      );
    } catch (error) {
      // If email sending fails, still return success for security
      // But log the error
      this.logger.error(
        `Password reset email request failed for ${email}. Error: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }

    return true;
  }

  async resetPassword(input: ResetPasswordInput): Promise<boolean> {
    // Find reset code by email and code
    const resetCode = await this.passwordResetCodeRepository.findOne({
      where: {
        email: input.email,
        code: input.code,
      },
    });

    if (!resetCode) {
      throw new BadRequestException('Invalid or expired reset code');
    }

    // Check if code has expired
    if (new Date() > resetCode.expiresAt) {
      // Delete expired code
      await this.passwordResetCodeRepository.remove(resetCode);
      throw new BadRequestException('Reset code has expired');
    }

    // Find user by email
    const user = await this.userRepository.findOne({
      where: { email: input.email },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(input.newPassword, 10);

    // Update user password
    user.password = hashedPassword;
    await this.userRepository.save(user);

    // Delete used reset code
    await this.passwordResetCodeRepository.remove(resetCode);

    return true;
  }
}

