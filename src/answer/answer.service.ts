import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Answer, AnswerStatus } from './entities/answer.entity';
import { QuestionAnswer } from './entities/question-answer.entity';
import { CreateAnswerInput } from './dto/create-answer.input';
import { UpdateAnswerInput } from './dto/update-answer.input';
import { User, UserRole } from '../user/entities/user.entity';
import { EvaluationForm } from '../evaluation/entities/evaluation-form.entity';
import { Question, QuestionType } from '../evaluation/entities/question.entity';
import { QuestionOption } from '../evaluation/entities/question-option.entity';
import { ReviewService } from '../review/review.service';
import { Review } from '../review/entities/review.entity';

@Injectable()
export class AnswerService {
  constructor(
    @InjectRepository(Answer)
    private answerRepository: Repository<Answer>,
    @InjectRepository(QuestionAnswer)
    private questionAnswerRepository: Repository<QuestionAnswer>,
    @InjectRepository(EvaluationForm)
    private evaluationFormRepository: Repository<EvaluationForm>,
    @InjectRepository(Question)
    private questionRepository: Repository<Question>,
    @InjectRepository(QuestionOption)
    private questionOptionRepository: Repository<QuestionOption>,
    @InjectRepository(Review)
    private reviewRepository: Repository<Review>,
    private reviewService: ReviewService,
  ) {}

  private ensureUserIsNotAdmin(user: User): void {
    if (user.role === UserRole.ADMIN) {
      throw new ForbiddenException('Admins cannot create, update, or delete answers');
    }
  }

  private async validateQuestionAnswer(
    questionId: string,
    questionAnswerInput: any,
    evaluationFormId: string,
  ): Promise<void> {
    const question = await this.questionRepository.findOne({
      where: { id: questionId },
      relations: ['section', 'options'],
    });

    if (!question) {
      throw new NotFoundException(`Question with ID ${questionId} not found`);
    }

    // Verify question belongs to the evaluation form
    if (question.section.evaluationFormId !== evaluationFormId) {
      throw new BadRequestException(
        `Question ${questionId} does not belong to the evaluation form`,
      );
    }

    // Validate answer type matches question type
    switch (question.type) {
      case QuestionType.MCQ_SINGLE:
        if (!questionAnswerInput.selectedOptionId) {
          throw new BadRequestException(
            `Question ${questionId} requires a selectedOptionId`,
          );
        }
        // Validate option belongs to question
        if (!question.options || question.options.length === 0) {
          throw new BadRequestException(
            `Question ${questionId} has no options`,
          );
        }
        const option = question.options.find(
          (o) => o.id === questionAnswerInput.selectedOptionId,
        );
        if (!option) {
          throw new BadRequestException(
            `Selected option ${questionAnswerInput.selectedOptionId} does not belong to question ${questionId}`,
          );
        }
        break;

      case QuestionType.MCQ_MULTIPLE:
        if (
          !questionAnswerInput.selectedOptionIds ||
          questionAnswerInput.selectedOptionIds.length === 0
        ) {
          throw new BadRequestException(
            `Question ${questionId} requires at least one selectedOptionId`,
          );
        }
        // Validate all options belong to question
        if (!question.options || question.options.length === 0) {
          throw new BadRequestException(
            `Question ${questionId} has no options`,
          );
        }
        const questionOptionIds = question.options.map((o) => o.id);
        const invalidOptions = questionAnswerInput.selectedOptionIds.filter(
          (id) => !questionOptionIds.includes(id),
        );
        if (invalidOptions.length > 0) {
          throw new BadRequestException(
            `Selected options ${invalidOptions.join(', ')} do not belong to question ${questionId}`,
          );
        }
        break;

      case QuestionType.SINGLE_LINE:
      case QuestionType.PARAGRAPH:
        if (!questionAnswerInput.textAnswer) {
          throw new BadRequestException(
            `Question ${questionId} requires a textAnswer`,
          );
        }
        break;

      case QuestionType.FILE_UPLOAD:
        if (!questionAnswerInput.fileUploadUrl) {
          throw new BadRequestException(
            `Question ${questionId} requires a fileUploadUrl`,
          );
        }
        break;
    }
  }

  async create(input: CreateAnswerInput, user: User): Promise<Answer> {
    this.ensureUserIsNotAdmin(user);

    // Verify evaluation form exists
    const evaluationForm = await this.evaluationFormRepository.findOne({
      where: { id: input.evaluationFormId },
    });

    if (!evaluationForm) {
      throw new NotFoundException(
        `Evaluation form with ID ${input.evaluationFormId} not found`,
      );
    }

    // Check if user already has an answer for this form
    const existingAnswer = await this.answerRepository.findOne({
      where: {
        evaluationFormId: input.evaluationFormId,
        userId: user.id,
      },
    });

    if (existingAnswer) {
      throw new BadRequestException(
        'You already have an answer for this evaluation form. Use update instead.',
      );
    }

    // Validate all question answers
    for (const questionAnswerInput of input.questionAnswers) {
      await this.validateQuestionAnswer(
        questionAnswerInput.questionId,
        questionAnswerInput,
        input.evaluationFormId,
      );
    }

    // Create answer (status always defaults to PENDING)
    const answer = this.answerRepository.create({
      evaluationFormId: input.evaluationFormId,
      userId: user.id,
      status: AnswerStatus.PENDING,
    });

    const savedAnswer = await this.answerRepository.save(answer);

    // Create question answers
    for (const questionAnswerInput of input.questionAnswers) {
      const questionAnswer = this.questionAnswerRepository.create({
        answerId: savedAnswer.id,
        questionId: questionAnswerInput.questionId,
        selectedOptionId: questionAnswerInput.selectedOptionId || null,
        selectedOptionIds: questionAnswerInput.selectedOptionIds || null,
        textAnswer: questionAnswerInput.textAnswer || null,
        fileUploadUrl: questionAnswerInput.fileUploadUrl || null,
      });
      await this.questionAnswerRepository.save(questionAnswer);
    }

    // Run auto-review
    await this.reviewService.autoReview(savedAnswer.id);

    return this.findOne(savedAnswer.id, user);
  }

  async update(
    id: string,
    input: UpdateAnswerInput,
    user: User,
  ): Promise<Answer> {
    this.ensureUserIsNotAdmin(user);

    const answer = await this.answerRepository.findOne({
      where: { id },
      relations: ['evaluationForm'],
    });

    if (!answer) {
      throw new NotFoundException(`Answer with ID ${id} not found`);
    }

    // Verify ownership
    if (answer.userId !== user.id) {
      throw new ForbiddenException('You can only update your own answers');
    }

    // Update status if provided
    if (input.status !== undefined) {
      answer.status = input.status;
      await this.answerRepository.save(answer);
    }

    // Update question answers if provided
    if (input.questionAnswers && input.questionAnswers.length > 0) {
      // Validate all question answers
      for (const questionAnswerInput of input.questionAnswers) {
        await this.validateQuestionAnswer(
          questionAnswerInput.questionId,
          questionAnswerInput,
          answer.evaluationFormId,
        );
      }

      // Get existing question answer IDs
      const existingQuestionAnswerIds = (
        await this.questionAnswerRepository.find({
          where: { answerId: answer.id },
          select: ['id', 'questionId'],
        })
      ).map((qa) => qa.questionId);

      const inputQuestionIds = input.questionAnswers.map(
        (qa) => qa.questionId,
      );

      // Delete question answers not in input
      const questionAnswersToDelete = existingQuestionAnswerIds.filter(
        (qid) => !inputQuestionIds.includes(qid),
      );
      if (questionAnswersToDelete.length > 0) {
        const questionAnswers = await this.questionAnswerRepository.find({
          where: {
            answerId: answer.id,
            questionId: In(questionAnswersToDelete),
          },
        });
        await this.questionAnswerRepository.remove(questionAnswers);
      }

      // Update or create question answers
      for (const questionAnswerInput of input.questionAnswers) {
        const existingQuestionAnswer =
          await this.questionAnswerRepository.findOne({
            where: {
              answerId: answer.id,
              questionId: questionAnswerInput.questionId,
            },
          });

        if (existingQuestionAnswer) {
          // Update existing
          existingQuestionAnswer.selectedOptionId =
            questionAnswerInput.selectedOptionId || null;
          existingQuestionAnswer.selectedOptionIds =
            questionAnswerInput.selectedOptionIds || null;
          existingQuestionAnswer.textAnswer =
            questionAnswerInput.textAnswer || null;
          existingQuestionAnswer.fileUploadUrl =
            questionAnswerInput.fileUploadUrl || null;
          await this.questionAnswerRepository.save(existingQuestionAnswer);
        } else {
          // Create new
          const questionAnswer = this.questionAnswerRepository.create({
            answerId: answer.id,
            questionId: questionAnswerInput.questionId,
            selectedOptionId: questionAnswerInput.selectedOptionId || null,
            selectedOptionIds: questionAnswerInput.selectedOptionIds || null,
            textAnswer: questionAnswerInput.textAnswer || null,
            fileUploadUrl: questionAnswerInput.fileUploadUrl || null,
          });
          await this.questionAnswerRepository.save(questionAnswer);
        }
      }
    }

    return this.findOne(id, user);
  }

  async remove(id: string, user: User): Promise<boolean> {
    const answer = await this.answerRepository.findOne({
      where: { id },
    });

    if (!answer) {
      throw new NotFoundException(`Answer with ID ${id} not found`);
    }

    // Admins can delete any answer, other users can only delete their own
    if (user.role !== UserRole.ADMIN && answer.userId !== user.id) {
      throw new ForbiddenException('You can only delete your own answers');
    }

    // Delete associated review if it exists
    const review = await this.reviewRepository.findOne({
      where: { answerId: id },
    });

    if (review) {
      await this.reviewRepository.remove(review);
    }

    await this.answerRepository.remove(answer);
    return true;
  }

  async findAll(user: User): Promise<Answer[]> {
    // Admins can see all answers, normal users see only their own
    const where: any = {};
    if (user.role === UserRole.USER) {
      where.userId = user.id;
    }

    return this.answerRepository.find({
      where,
      relations: [
        'evaluationForm',
        'evaluationForm.sections',
        'evaluationForm.sections.questions',
        'evaluationForm.sections.questions.options',
        'evaluationForm.sections.questions.dependencies',
        'evaluationForm.sections.questions.media',
        'user',
        'questionAnswers',
        'questionAnswers.question',
        'questionAnswers.question.section',
        'review',
        'review.questionReviews',
        'review.questionReviews.question',
      ],
      order: {
        createdAt: 'DESC',
      },
    });
  }

  async findOne(id: string, user: User): Promise<Answer> {
    const answer = await this.answerRepository.findOne({
      where: { id },
      relations: [
        'evaluationForm',
        'evaluationForm.sections',
        'evaluationForm.sections.questions',
        'evaluationForm.sections.questions.options',
        'evaluationForm.sections.questions.dependencies',
        'evaluationForm.sections.questions.media',
        'user',
        'questionAnswers',
        'questionAnswers.question',
        'questionAnswers.question.section',
        'questionAnswers.question.options',
        'review',
        'review.questionReviews',
        'review.questionReviews.question',
        'review.questionReviews.questionAnswer',
      ],
    });

    if (!answer) {
      throw new NotFoundException(`Answer with ID ${id} not found`);
    }

    // Normal users can only see their own answers
    if (user.role === UserRole.USER && answer.userId !== user.id) {
      throw new ForbiddenException('You can only view your own answers');
    }

    return answer;
  }

  async findByEvaluationForm(
    evaluationFormId: string,
    user: User,
  ): Promise<Answer | null> {
    const answer = await this.answerRepository.findOne({
      where: {
        evaluationFormId,
        userId: user.id,
      },
      relations: [
        'evaluationForm',
        'evaluationForm.sections',
        'evaluationForm.sections.questions',
        'questionAnswers',
        'questionAnswers.question',
        'questionAnswers.question.section',
        'questionAnswers.question.options',
        'review',
        'review.questionReviews',
        'review.questionReviews.question',
        'review.questionReviews.questionAnswer',
      ],
    });

    return answer;
  }

  async findAllForAdmin(): Promise<Answer[]> {
    return this.answerRepository.find({
      relations: [
        'evaluationForm',
        'evaluationForm.sections',
        'evaluationForm.sections.questions',
        'evaluationForm.sections.questions.options',
        'evaluationForm.sections.questions.dependencies',
        'evaluationForm.sections.questions.media',
        'user',
        'questionAnswers',
        'questionAnswers.question',
        'questionAnswers.question.section',
        'review',
        'review.questionReviews',
        'review.questionReviews.question',
      ],
      order: {
        createdAt: 'DESC',
      },
    });
  }
}

