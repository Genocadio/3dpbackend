import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserService } from './user.service';
import { UserResolver } from './user.resolver';
import { User } from './entities/user.entity';
import { PasswordResetCode } from './entities/password-reset-code.entity';
import { AuthModule } from '../auth/auth.module';
import { EmailService } from './services/email.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, PasswordResetCode]),
    AuthModule,
  ],
  providers: [UserService, UserResolver, EmailService],
  exports: [UserService],
})
export class UserModule {}

