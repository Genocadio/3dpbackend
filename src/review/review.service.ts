import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Review, ReviewStatus } from './entities/review.entity';
import {
  QuestionReview,
  ReviewType,
  ManualReviewResult,
} from './entities/question-review.entity';
import { Answer } from '../answer/entities/answer.entity';
import { QuestionAnswer } from '../answer/entities/question-answer.entity';
import { Question, QuestionType } from '../evaluation/entities/question.entity';
import { QuestionOption } from '../evaluation/entities/question-option.entity';
import { QuestionDependency, DependencyType } from '../evaluation/entities/question-dependency.entity';
import { EvaluationForm } from '../evaluation/entities/evaluation-form.entity';

@Injectable()
export class ReviewService {
  constructor(
    @InjectRepository(Review)
    private reviewRepository: Repository<Review>,
    @InjectRepository(QuestionReview)
    private questionReviewRepository: Repository<QuestionReview>,
    @InjectRepository(Answer)
    private answerRepository: Repository<Answer>,
    @InjectRepository(QuestionAnswer)
    private questionAnswerRepository: Repository<QuestionAnswer>,
    @InjectRepository(Question)
    private questionRepository: Repository<Question>,
    @InjectRepository(QuestionOption)
    private questionOptionRepository: Repository<QuestionOption>,
    @InjectRepository(QuestionDependency)
    private questionDependencyRepository: Repository<QuestionDependency>,
    @InjectRepository(EvaluationForm)
    private evaluationFormRepository: Repository<EvaluationForm>,
  ) {}

  async autoReview(answerId: string): Promise<Review> {
    const answer = await this.answerRepository.findOne({
      where: { id: answerId },
      relations: ['evaluationForm', 'questionAnswers', 'questionAnswers.question'],
    });

    if (!answer) {
      throw new NotFoundException(`Answer with ID ${answerId} not found`);
    }

    // Get all questions from the evaluation form
    const evaluationForm = await this.evaluationFormRepository.findOne({
      where: { id: answer.evaluationFormId },
      relations: [
        'sections',
        'sections.questions',
        'sections.questions.options',
        'sections.questions.dependencies',
      ],
    });

    if (!evaluationForm) {
      throw new NotFoundException('Evaluation form not found');
    }

    // Collect all questions
    const allQuestions: Question[] = [];
    for (const section of evaluationForm.sections || []) {
      for (const question of section.questions || []) {
        allQuestions.push(question);
      }
    }

    // Create review
    const review = this.reviewRepository.create({
      answerId: answer.id,
      status: ReviewStatus.AUTO,
      totalScore: 0,
      maxPossibleScore: 0,
    });

    const savedReview = await this.reviewRepository.save(review);

    // Map question answers by question ID
    const questionAnswerMap = new Map<string, QuestionAnswer>();
    for (const qa of answer.questionAnswers || []) {
      questionAnswerMap.set(qa.questionId, qa);
    }

    let totalScore = 0;
    let maxPossibleScore = 0;

    // Review each question
    for (const question of allQuestions) {
      const questionAnswer = questionAnswerMap.get(question.id);
      maxPossibleScore += question.maxScore;

      let userScore = 0;
      let reviewType = ReviewType.MANUAL;

      if (questionAnswer) {
        // Question was answered
        if (
          question.type === QuestionType.MCQ_SINGLE ||
          question.type === QuestionType.MCQ_MULTIPLE
        ) {
          // Auto-review MCQ questions
          reviewType = ReviewType.AUTO;
          userScore = await this.reviewMCQ(question, questionAnswer);
        } else {
          // Text and file upload questions need manual review
          userScore = 0;
          reviewType = ReviewType.MANUAL;
        }
      } else {
        // Question was not answered
        userScore = 0;
        reviewType = ReviewType.MANUAL;
      }

      totalScore += userScore;

      // Create question review
      const questionReview = this.questionReviewRepository.create({
        reviewId: savedReview.id,
        questionAnswerId: questionAnswer ? questionAnswer.id : null,
        questionId: question.id,
        userScore,
        maxScore: question.maxScore,
        reviewType,
      });

      await this.questionReviewRepository.save(questionReview);
    }

    // Detect unanswered questions
    const unansweredQuestionIds = await this.detectUnansweredQuestions(
      answerId,
      allQuestions,
      questionAnswerMap,
    );

    // Check if all answered questions are MCQ types (no text or file uploads)
    let allAnsweredQuestionsAreMCQ = true;
    let hasAnsweredQuestions = false;

    for (const question of allQuestions) {
      const questionAnswer = questionAnswerMap.get(question.id);
      
      if (questionAnswer) {
        hasAnsweredQuestions = true;
        // Check if this answered question is NOT MCQ
        if (
          question.type !== QuestionType.MCQ_SINGLE &&
          question.type !== QuestionType.MCQ_MULTIPLE
        ) {
          // Check if it has text or file content
          if (questionAnswer.textAnswer || questionAnswer.fileUploadUrl) {
            allAnsweredQuestionsAreMCQ = false;
            break;
          }
        }
      }
    }

    // Determine review status
    let reviewStatus = ReviewStatus.AUTO;
    
    if (unansweredQuestionIds.length > 0) {
      // There are unanswered required questions
      reviewStatus = ReviewStatus.REJECTED;
    } else if (allAnsweredQuestionsAreMCQ && hasAnsweredQuestions) {
      // All answered questions are MCQ and there are answered questions
      // No manual review needed, mark as complete
      reviewStatus = ReviewStatus.COMPLETE;
    }
    // Otherwise, keep AUTO status (requires manual review)

    // Update review with scores, unanswered questions, and status
    review.totalScore = totalScore;
    review.maxPossibleScore = maxPossibleScore;
    review.unansweredQuestionIds = unansweredQuestionIds.length > 0 ? unansweredQuestionIds : null;
    review.status = reviewStatus;
    await this.reviewRepository.save(review);

    return this.findOne(savedReview.id);
  }

  private async reviewMCQ(
    question: Question,
    questionAnswer: QuestionAnswer,
  ): Promise<number> {
    if (!question.options || question.options.length === 0) {
      return 0;
    }

    // Get correct options
    const correctOptions = question.options.filter((opt) => opt.isCorrect === true);
    if (correctOptions.length === 0) {
      return 0;
    }

    if (question.type === QuestionType.MCQ_SINGLE) {
      // Single choice: full score if correct option selected, 0 otherwise
      if (questionAnswer.selectedOptionId) {
        const selectedOption = correctOptions.find(
          (opt) => opt.id === questionAnswer.selectedOptionId,
        );
        return selectedOption ? question.maxScore : 0;
      }
      return 0;
    } else if (question.type === QuestionType.MCQ_MULTIPLE) {
      // Multiple choice: proportional score
      if (!questionAnswer.selectedOptionIds || questionAnswer.selectedOptionIds.length === 0) {
        return 0;
      }

      const correctOptionIds = correctOptions.map((opt) => opt.id);
      const selectedCorrectCount = questionAnswer.selectedOptionIds.filter((id) =>
        correctOptionIds.includes(id),
      ).length;

      // Score = (correct selected / total correct) * maxScore
      const score = (selectedCorrectCount / correctOptions.length) * question.maxScore;
      return Math.round(score * 100) / 100; // Round to 2 decimal places
    }

    return 0;
  }

  private async detectUnansweredQuestions(
    answerId: string,
    allQuestions: Question[],
    questionAnswerMap: Map<string, QuestionAnswer>,
  ): Promise<string[]> {
    const unansweredQuestionIds: string[] = [];

    for (const question of allQuestions) {
      const questionAnswer = questionAnswerMap.get(question.id);

      // If question has an answer, skip
      if (questionAnswer) {
        continue;
      }

      // Check if question has dependencies
      const dependencies = await this.questionDependencyRepository.find({
        where: { questionId: question.id },
      });

      if (dependencies.length === 0) {
        // No dependencies - mark as unanswered
        unansweredQuestionIds.push(question.id);
        continue;
      }

      // Check if any dependency is fulfilled
      let dependencyFulfilled = false;
      for (const dependency of dependencies) {
        const dependsOnAnswer = questionAnswerMap.get(dependency.dependsOnQuestionId);

        if (!dependsOnAnswer) {
          // Dependency question not answered - dependency not fulfilled
          continue;
        }

        if (dependency.type === DependencyType.OPTION_SELECTED) {
          // Check if user selected any of the required options
          if (dependency.value && dependency.value.length > 0) {
            const selectedOptions = dependsOnAnswer.selectedOptionIds || [];
            const selectedOption = dependsOnAnswer.selectedOptionId;
            const requiredOptions = dependency.value;

            const hasRequiredOption =
              (selectedOption && requiredOptions.includes(selectedOption)) ||
              selectedOptions.some((id) => requiredOptions.includes(id));

            if (hasRequiredOption) {
              dependencyFulfilled = true;
              break;
            }
          }
        } else if (dependency.type === DependencyType.ANSWERED) {
          // Check if dependency question was answered (has text or file)
          if (
            dependsOnAnswer.textAnswer ||
            dependsOnAnswer.fileUploadUrl ||
            dependsOnAnswer.selectedOptionId ||
            (dependsOnAnswer.selectedOptionIds && dependsOnAnswer.selectedOptionIds.length > 0)
          ) {
            dependencyFulfilled = true;
            break;
          }
        } else if (dependency.type === DependencyType.FILE_UPLOADED) {
          // Check if file was uploaded
          if (dependsOnAnswer.fileUploadUrl) {
            dependencyFulfilled = true;
            break;
          }
        }
      }

      // Only mark as unanswered if dependency is fulfilled
      if (dependencyFulfilled) {
        unansweredQuestionIds.push(question.id);
      }
    }

    return unansweredQuestionIds;
  }

  async findOne(id: string): Promise<Review> {
    const review = await this.reviewRepository.findOne({
      where: { id },
      relations: [
        'answer',
        'questionReviews',
        'questionReviews.question',
        'questionReviews.questionAnswer',
      ],
    });

    if (!review) {
      throw new NotFoundException(`Review with ID ${id} not found`);
    }

    return review;
  }

  async findByAnswerId(answerId: string): Promise<Review | null> {
    return this.reviewRepository.findOne({
      where: { answerId },
      relations: [
        'answer',
        'questionReviews',
        'questionReviews.question',
        'questionReviews.questionAnswer',
      ],
    });
  }

  async manualReview(
    answerId: string,
    questionReviews: Array<{
      questionReviewId: string;
      result: ManualReviewResult;
      notes?: string;
    }>,
    overallNotes?: string,
  ): Promise<Review> {
    let review = await this.findByAnswerId(answerId);

    // If no review exists, create a new one
    if (!review) {
      // Verify answer exists
      const answer = await this.answerRepository.findOne({
        where: { id: answerId },
      });

      if (!answer) {
        throw new NotFoundException(`Answer with ID ${answerId} not found`);
      }

      // Get all questions from the evaluation form to calculate maxPossibleScore
      const evaluationForm = await this.evaluationFormRepository.findOne({
        where: { id: answer.evaluationFormId },
        relations: [
          'sections',
          'sections.questions',
          'sections.questions.options',
        ],
      });

      if (!evaluationForm) {
        throw new NotFoundException('Evaluation form not found');
      }

      // Collect all questions and calculate maxPossibleScore
      const allQuestions: Question[] = [];
      let maxPossibleScore = 0;
      for (const section of evaluationForm.sections || []) {
        for (const question of section.questions || []) {
          allQuestions.push(question);
          maxPossibleScore += question.maxScore;
        }
      }

      // Create new review with AUTO status initially
      review = this.reviewRepository.create({
        answerId: answer.id,
        status: ReviewStatus.AUTO,
        totalScore: 0,
        maxPossibleScore,
      });

      review = await this.reviewRepository.save(review);

      // Create question reviews for all questions
      for (const question of allQuestions) {
        const questionReview = this.questionReviewRepository.create({
          reviewId: review.id,
          questionAnswerId: null,
          questionId: question.id,
          userScore: 0,
          maxScore: question.maxScore,
          reviewType: ReviewType.MANUAL,
        });

        await this.questionReviewRepository.save(questionReview);
      }
    }

    // Update each question review
    for (const qrInput of questionReviews) {
      const questionReview = await this.questionReviewRepository.findOne({
        where: { id: qrInput.questionReviewId, reviewId: review.id },
        relations: ['question'],
      });

      if (!questionReview) {
        // Question review doesn't exist or doesn't belong to this review
        continue;
      }

      // Calculate score based on result
      let userScore = 0;
      if (qrInput.result === ManualReviewResult.CORRECT || qrInput.result === ManualReviewResult.VALID) {
        userScore = Number(questionReview.maxScore); // 100%
      } else if (qrInput.result === ManualReviewResult.PARTIALLY_CORRECT) {
        userScore = Number(questionReview.maxScore) * 0.5; // 50%
      } else if (qrInput.result === ManualReviewResult.INCORRECT || qrInput.result === ManualReviewResult.INVALID) {
        userScore = 0; // 0%
      }

      // Update existing question review (whether it was AUTO or MANUAL before)
      questionReview.userScore = Math.round(userScore * 100) / 100;
      questionReview.reviewType = ReviewType.MANUAL;
      questionReview.manualReviewResult = qrInput.result;
      questionReview.manualNotes = qrInput.notes || null;

      await this.questionReviewRepository.save(questionReview);
    }

    // Recalculate total score from all question reviews
    const allQuestionReviews = await this.questionReviewRepository.find({
      where: { reviewId: review.id },
    });

    let totalScore = 0;
    for (const qr of allQuestionReviews) {
      totalScore += Number(qr.userScore);
    }

    // Update review
    review.totalScore = Math.round(totalScore * 100) / 100;
    review.status = ReviewStatus.COMPLETE;
    review.notes = overallNotes || review.notes;

    await this.reviewRepository.save(review);

    return this.findOne(review.id);
  }
}
