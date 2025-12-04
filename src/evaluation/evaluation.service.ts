import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { EvaluationForm } from './entities/evaluation-form.entity';
import { Section } from './entities/section.entity';
import { Question } from './entities/question.entity';
import { QuestionOption } from './entities/question-option.entity';
import { QuestionDependency } from './entities/question-dependency.entity';
import { QuestionMedia } from './entities/question-media.entity';
import { CreateEvaluationFormInput } from './dto/create-evaluation-form.input';
import { UpdateEvaluationFormInput } from './dto/update-evaluation-form.input';
import { User } from '../user/entities/user.entity';
import { QuestionType, FileType } from './entities/question.entity';
import { Answer } from '../answer/entities/answer.entity';
import { DeleteEvaluationFormResponse } from './dto/delete-evaluation-form.response';

@Injectable()
export class EvaluationService {
  constructor(
    @InjectRepository(EvaluationForm)
    private evaluationFormRepository: Repository<EvaluationForm>,
    @InjectRepository(Section)
    private sectionRepository: Repository<Section>,
    @InjectRepository(Question)
    private questionRepository: Repository<Question>,
    @InjectRepository(QuestionOption)
    private questionOptionRepository: Repository<QuestionOption>,
    @InjectRepository(QuestionDependency)
    private questionDependencyRepository: Repository<QuestionDependency>,
    @InjectRepository(QuestionMedia)
    private questionMediaRepository: Repository<QuestionMedia>,
    @InjectRepository(Answer)
    private answerRepository: Repository<Answer>,
  ) {}

  async create(
    input: CreateEvaluationFormInput,
    createdBy: User,
  ): Promise<EvaluationForm> {
    // Validate sections have at least one question
    for (const section of input.sections) {
      if (!section.questions || section.questions.length === 0) {
        throw new BadRequestException(
          `Section "${section.title}" must have at least one question`,
        );
      }
    }

    // Create the evaluation form
    const evaluationForm = this.evaluationFormRepository.create({
      title: input.title,
      description: input.description || null,
      createdById: createdBy.id,
    });

    const savedForm = await this.evaluationFormRepository.save(evaluationForm);

    // Create sections and nested entities
    for (let sectionIndex = 0; sectionIndex < input.sections.length; sectionIndex++) {
      const sectionInput = input.sections[sectionIndex];
      const section = this.sectionRepository.create({
        title: sectionInput.title,
        description: sectionInput.description || null,
        order: sectionInput.order ?? sectionIndex,
        evaluationFormId: savedForm.id,
      });

      const savedSection = await this.sectionRepository.save(section);

      // Create questions
      for (
        let questionIndex = 0;
        questionIndex < sectionInput.questions.length;
        questionIndex++
      ) {
        const questionInput = sectionInput.questions[questionIndex];
        await this.createQuestion(questionInput, savedSection, savedForm);
      }
    }

    return this.findOne(savedForm.id);
  }

  private async createQuestion(
    questionInput: any,
    section: Section,
    form: EvaluationForm,
  ): Promise<Question> {
    // Validate MCQ questions have options
    if (
      (questionInput.type === QuestionType.MCQ_SINGLE ||
        questionInput.type === QuestionType.MCQ_MULTIPLE) &&
      (!questionInput.options || questionInput.options.length === 0)
    ) {
      throw new BadRequestException(
        `MCQ question "${questionInput.text}" must have at least one option`,
      );
    }

    // Validate file upload questions have fileType
    if (
      questionInput.type === QuestionType.FILE_UPLOAD &&
      !questionInput.fileType
    ) {
      throw new BadRequestException(
        `File upload question "${questionInput.text}" must have a fileType`,
      );
    }

    const question = this.questionRepository.create({
      text: questionInput.text,
      description: questionInput.description || null,
      type: questionInput.type,
      maxScore: questionInput.maxScore,
      fileType: questionInput.fileType || null,
      instructions: questionInput.instructions || null,
      order: questionInput.order ?? 0,
      sectionId: section.id,
    });

    const savedQuestion = await this.questionRepository.save(question);

    // Create options for MCQ questions
    if (questionInput.options && questionInput.options.length > 0) {
      for (
        let optionIndex = 0;
        optionIndex < questionInput.options.length;
        optionIndex++
      ) {
        const optionInput = questionInput.options[optionIndex];
        const option = this.questionOptionRepository.create({
          text: optionInput.text,
          isCorrect: optionInput.isCorrect ?? null,
          order: optionInput.order ?? optionIndex,
          questionId: savedQuestion.id,
        });
        await this.questionOptionRepository.save(option);
      }
    }

    // Create media
    if (questionInput.media && questionInput.media.length > 0) {
      for (
        let mediaIndex = 0;
        mediaIndex < questionInput.media.length;
        mediaIndex++
      ) {
        const mediaInput = questionInput.media[mediaIndex];
        if (mediaInput.url) {
          const media = this.questionMediaRepository.create({
            url: mediaInput.url,
            order: mediaInput.order ?? mediaIndex,
            questionId: savedQuestion.id,
          });
          await this.questionMediaRepository.save(media);
        }
      }
    }

    // Create dependencies
    if (questionInput.dependencies && questionInput.dependencies.length > 0) {
      for (const dependencyInput of questionInput.dependencies) {
        // Validate dependency references a question in the same form
        const dependsOnQuestion = await this.questionRepository.findOne({
          where: { id: dependencyInput.dependsOnQuestionId },
          relations: ['section'],
        });

        if (!dependsOnQuestion) {
          throw new BadRequestException(
            `Dependency references non-existent question: ${dependencyInput.dependsOnQuestionId}`,
          );
        }

        if (dependsOnQuestion.section.evaluationFormId !== form.id) {
          throw new BadRequestException(
            `Dependency must reference a question within the same evaluation form`,
          );
        }

        const dependency = this.questionDependencyRepository.create({
          type: dependencyInput.type,
          value: dependencyInput.value || null,
          questionId: savedQuestion.id,
          dependsOnQuestionId: dependencyInput.dependsOnQuestionId,
        });
        await this.questionDependencyRepository.save(dependency);
      }
    }

    return savedQuestion;
  }

  async findAll(): Promise<EvaluationForm[]> {
    return this.evaluationFormRepository.find({
      relations: [
        'sections',
        'sections.questions',
        'sections.questions.options',
        'sections.questions.dependencies',
        'sections.questions.media',
      ],
      order: {
        createdAt: 'DESC',
        sections: {
          order: 'ASC',
          questions: {
            order: 'ASC',
            options: {
              order: 'ASC',
            },
            media: {
              order: 'ASC',
            },
          },
        },
      },
    });
  }

  async findOne(id: string): Promise<EvaluationForm> {
    const form = await this.evaluationFormRepository.findOne({
      where: { id },
      relations: [
        'sections',
        'sections.questions',
        'sections.questions.options',
        'sections.questions.dependencies',
        'sections.questions.dependencies.dependsOnQuestion',
        'sections.questions.media',
        'createdBy',
      ],
      order: {
        sections: {
          order: 'ASC',
          questions: {
            order: 'ASC',
            options: {
              order: 'ASC',
            },
            media: {
              order: 'ASC',
            },
          },
        },
      },
    });

    if (!form) {
      throw new NotFoundException(`Evaluation form with ID ${id} not found`);
    }

    return form;
  }

  async update(
    id: string,
    input: UpdateEvaluationFormInput,
  ): Promise<EvaluationForm> {
    const form = await this.findOne(id);

    // Update form fields
    if (input.title !== undefined) {
      form.title = input.title;
    }
    if (input.description !== undefined) {
      form.description = input.description || null;
    }
    await this.evaluationFormRepository.save(form);

    // If sections are provided, update them
    if (input.sections) {
      // Validate sections
      for (const section of input.sections) {
        if (!section.questions || section.questions.length === 0) {
          throw new BadRequestException(
            `Section "${section.title}" must have at least one question`,
          );
        }
      }

      // Get existing section IDs
      const existingSectionIds = (form.sections || []).map((s) => s.id);
      const inputSectionIds = input.sections
        .map((s) => s.id)
        .filter((id) => id !== undefined);

      // Delete sections that are not in the input
      const sectionsToDelete = existingSectionIds.filter(
        (id) => !inputSectionIds.includes(id),
      );
      if (sectionsToDelete.length > 0) {
        await this.sectionRepository.delete({ id: In(sectionsToDelete) });
      }

      // Update or create sections
      for (let sectionIndex = 0; sectionIndex < input.sections.length; sectionIndex++) {
        const sectionInput = input.sections[sectionIndex];
        let section: Section;

        if (sectionInput.id) {
          // Update existing section
          const existingSection = await this.sectionRepository.findOne({
            where: { id: sectionInput.id },
          });
          if (existingSection) {
            existingSection.title = sectionInput.title;
            existingSection.description = sectionInput.description || null;
            existingSection.order = sectionInput.order ?? sectionIndex;
            section = await this.sectionRepository.save(existingSection);
          } else {
            // Create new section if ID doesn't exist
            const newSection = this.sectionRepository.create({
              title: sectionInput.title,
              description: sectionInput.description || null,
              order: sectionInput.order ?? sectionIndex,
              evaluationFormId: form.id,
            });
            section = await this.sectionRepository.save(newSection);
          }
        } else {
          // Create new section
          const newSection = this.sectionRepository.create({
            title: sectionInput.title,
            description: sectionInput.description || null,
            order: sectionInput.order ?? sectionIndex,
            evaluationFormId: form.id,
          });
          section = await this.sectionRepository.save(newSection);
        }

        // Update or create questions
        if (sectionInput.questions) {
          const existingQuestionIds = (
            await this.questionRepository.find({
              where: { sectionId: section.id },
              select: ['id'],
            })
          ).map((q) => q.id);

          const inputQuestionIds = sectionInput.questions
            .map((q) => q.id)
            .filter((id) => id !== undefined);

          // Delete questions not in input
          const questionsToDelete = existingQuestionIds.filter(
            (id) => !inputQuestionIds.includes(id),
          );
          if (questionsToDelete.length > 0) {
            await this.questionRepository.delete({ id: In(questionsToDelete) });
          }

          for (
            let questionIndex = 0;
            questionIndex < sectionInput.questions.length;
            questionIndex++
          ) {
            const questionInput = sectionInput.questions[questionIndex];
            await this.updateOrCreateQuestion(questionInput, section, form);
          }
        }
      }
    }

    return this.findOne(id);
  }

  private async updateOrCreateQuestion(
    questionInput: any,
    section: Section,
    form: EvaluationForm,
  ): Promise<Question> {
    let question: Question;

    if (questionInput.id) {
      const existingQuestion = await this.questionRepository.findOne({
        where: { id: questionInput.id },
      });
      if (existingQuestion) {
        // Update existing question
        existingQuestion.text = questionInput.text;
        existingQuestion.description = questionInput.description || null;
        existingQuestion.type = questionInput.type;
        existingQuestion.maxScore = questionInput.maxScore;
        existingQuestion.fileType = questionInput.fileType || null;
        existingQuestion.instructions = questionInput.instructions || null;
        existingQuestion.order = questionInput.order ?? existingQuestion.order;
        question = await this.questionRepository.save(existingQuestion);
      } else {
        // Create new if ID doesn't exist
        question = await this.createQuestion(questionInput, section, form);
      }
    } else {
      // Create new question
      question = await this.createQuestion(questionInput, section, form);
    }

    // Update options
    if (questionInput.options !== undefined) {
      const existingOptionIds = (
        await this.questionOptionRepository.find({
          where: { questionId: question.id },
          select: ['id'],
        })
      ).map((o) => o.id);

      const inputOptionIds = questionInput.options
        .map((o) => o.id)
        .filter((id) => id !== undefined);

      // Delete options not in input
      const optionsToDelete = existingOptionIds.filter(
        (id) => !inputOptionIds.includes(id),
      );
      if (optionsToDelete.length > 0) {
        await this.questionOptionRepository.delete({ id: In(optionsToDelete) });
      }

      // Update or create options
      for (
        let optionIndex = 0;
        optionIndex < questionInput.options.length;
        optionIndex++
      ) {
        const optionInput = questionInput.options[optionIndex];
        if (optionInput.id) {
          const option = await this.questionOptionRepository.findOne({
            where: { id: optionInput.id },
          });
          if (option) {
            option.text = optionInput.text;
            option.isCorrect = optionInput.isCorrect ?? null;
            option.order = optionInput.order ?? optionIndex;
            await this.questionOptionRepository.save(option);
          }
        } else {
          const option = this.questionOptionRepository.create({
            text: optionInput.text,
            isCorrect: optionInput.isCorrect ?? null,
            order: optionInput.order ?? optionIndex,
            questionId: question.id,
          });
          await this.questionOptionRepository.save(option);
        }
      }
    }

    // Update media
    if (questionInput.media !== undefined) {
      // Delete all existing media
      await this.questionMediaRepository.delete({ questionId: question.id });

      // Create new media
      if (questionInput.media.length > 0) {
        for (
          let mediaIndex = 0;
          mediaIndex < questionInput.media.length;
          mediaIndex++
        ) {
          const mediaInput = questionInput.media[mediaIndex];
          if (mediaInput.url) {
            const media = this.questionMediaRepository.create({
              url: mediaInput.url,
              order: mediaInput.order ?? mediaIndex,
              questionId: question.id,
            });
            await this.questionMediaRepository.save(media);
          }
        }
      }
    }

    // Update dependencies
    if (questionInput.dependencies !== undefined) {
      // Delete all existing dependencies
      await this.questionDependencyRepository.delete({ questionId: question.id });

      // Create new dependencies
      if (questionInput.dependencies.length > 0) {
        for (const dependencyInput of questionInput.dependencies) {
          const dependsOnQuestion = await this.questionRepository.findOne({
            where: { id: dependencyInput.dependsOnQuestionId },
            relations: ['section'],
          });

          if (!dependsOnQuestion) {
            throw new BadRequestException(
              `Dependency references non-existent question: ${dependencyInput.dependsOnQuestionId}`,
            );
          }

          if (dependsOnQuestion.section.evaluationFormId !== form.id) {
            throw new BadRequestException(
              `Dependency must reference a question within the same evaluation form`,
            );
          }

          const dependency = this.questionDependencyRepository.create({
            type: dependencyInput.type,
            value: dependencyInput.value || null,
            questionId: question.id,
            dependsOnQuestionId: dependencyInput.dependsOnQuestionId,
          });
          await this.questionDependencyRepository.save(dependency);
        }
      }
    }

    return question;
  }

  async remove(id: string): Promise<DeleteEvaluationFormResponse> {
    const form = await this.findOne(id);

    // Check if form has any answers
    const answers = await this.answerRepository.find({
      where: { evaluationFormId: id },
      select: ['id'],
    });

    if (answers.length > 0) {
      // Form has answers, cannot delete
      const answerIds = answers.map((answer) => answer.id);
      return {
        success: false,
        message: `Cannot delete evaluation form. It has ${answers.length} answer(s). Please delete the answers first.`,
        answerIds,
      };
    }

    // No answers, safe to delete
    await this.evaluationFormRepository.remove(form);
    return {
      success: true,
      message: 'Evaluation form deleted successfully',
      answerIds: null,
    };
  }
}

