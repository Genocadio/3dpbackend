import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EvaluationForm } from '../evaluation/entities/evaluation-form.entity';
import { Review, ReviewStatus } from '../review/entities/review.entity';
import { Answer } from '../answer/entities/answer.entity';
import { DashboardStats } from './dto/dashboard-stats.dto';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(EvaluationForm)
    private evaluationFormRepository: Repository<EvaluationForm>,
    @InjectRepository(Review)
    private reviewRepository: Repository<Review>,
    @InjectRepository(Answer)
    private answerRepository: Repository<Answer>,
  ) {}

  async getDashboardStats(): Promise<DashboardStats> {
    // Get total evaluation count
    const totalEvaluationCount = await this.evaluationFormRepository.count();

    // Get total reviews count
    const totalReviewsCount = await this.reviewRepository.count();

    // Get incomplete reviews (status AUTO)
    const incompleteReviews = await this.reviewRepository.find({
      where: {
        status: ReviewStatus.AUTO,
      },
      relations: [
        'answer',
        'answer.user',
        'answer.evaluationForm',
        'questionReviews',
        'questionReviews.question',
      ],
      order: {
        createdAt: 'DESC',
      },
    });

    // Get total submissions count
    const totalSubmissionsCount = await this.answerRepository.count();

    // Get unreviewed submissions (answers with review status AUTO or no review)
    // Get all answers with their reviews
    const allAnswers = await this.answerRepository.find({
      relations: [
        'user',
        'evaluationForm',
        'evaluationForm.sections',
        'evaluationForm.sections.questions',
        'review',
        'review.questionReviews',
        'questionAnswers',
        'questionAnswers.question',
      ],
      order: {
        createdAt: 'DESC',
      },
    });

    // Filter for unreviewed submissions (no review or review with AUTO status)
    const unreviewedSubmissions = allAnswers.filter(
      (answer) => !answer.review || answer.review.status === ReviewStatus.AUTO,
    );

    return {
      totalEvaluationCount,
      totalReviewsCount,
      incompleteReviews,
      totalSubmissionsCount,
      unreviewedSubmissions,
    };
  }
}

