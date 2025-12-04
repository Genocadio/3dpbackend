import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly emailBackendUrl: string | undefined;

  constructor(private configService: ConfigService) {
    this.emailBackendUrl = this.configService.get<string>('EMAIL_BACKEND_URL');
    if (!this.emailBackendUrl) {
      this.logger.warn(
        'EMAIL_BACKEND_URL is not set. Email sending will fail.',
      );
    }
  }

  async sendPasswordResetEmail(email: string, code: string): Promise<void> {
    if (!this.emailBackendUrl) {
      throw new Error('EMAIL_BACKEND_URL is not configured');
    }

    const subject = 'Password Reset Code';
    const body = this.formatPasswordResetEmail(code);

    this.logger.log(
      `Attempting to send password reset email to ${email} via email backend: ${this.emailBackendUrl}`,
    );

    try {
      const response = await axios.post(
        this.emailBackendUrl,
        {
          email,
          subject,
          body,
        },
        {
          timeout: 10000, // 10 second timeout
        },
      );

      this.logger.log(
        `✓ Password reset email successfully sent to email backend for ${email}. ` +
          `Response status: ${response.status} ${response.statusText}. ` +
          `Response data: ${JSON.stringify(response.data)}`,
      );
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const statusText = error.response?.statusText;
        const responseData = error.response?.data;
        const message = error.message;

        this.logger.error(
          `✗ Failed to send password reset email to email backend for ${email}. ` +
            `Email backend URL: ${this.emailBackendUrl}. ` +
            `Status: ${status || 'N/A'} ${statusText || ''}. ` +
            `Error message: ${message}. ` +
            `Response data: ${JSON.stringify(responseData || {})}`,
        );
      } else {
        this.logger.error(
          `✗ Failed to send password reset email to email backend for ${email}. ` +
            `Email backend URL: ${this.emailBackendUrl}. ` +
            `Error: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
      throw new Error('Failed to send password reset email');
    }
  }

  private formatPasswordResetEmail(code: string): string {
    return `
Dear User,

You have requested to reset your password. Please use the following code to complete the password reset process:

Your password reset code is: ${code}

This code will expire in 15 minutes. If you did not request this password reset, please ignore this email.

Best regards,
The Team
    `.trim();
  }
}

