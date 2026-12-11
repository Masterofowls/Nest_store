import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { and, desc, eq } from 'drizzle-orm';
import { isPostgresConstraint } from '../common/postgres-constraint';
import { DatabaseService } from '../db/database/database.service';
import { productQuestions, products } from '../db/schema';
import type {
  AnswerQuestionInput,
  CreateQuestionInput,
  QuestionQuery,
} from './question.schema';

// The asker's account is never exposed.
const publicFields = {
  id: productQuestions.id,
  productId: productQuestions.productId,
  question: productQuestions.question,
  answer: productQuestions.answer,
  answeredAt: productQuestions.answeredAt,
  createdAt: productQuestions.createdAt,
};

@Injectable()
export class QuestionsService {
  constructor(private readonly database: DatabaseService) {}

  async findForProduct(productId: string, query: QuestionQuery) {
    await this.requireProduct(productId);
    return this.database.db
      .select(publicFields)
      .from(productQuestions)
      .where(eq(productQuestions.productId, productId))
      .orderBy(desc(productQuestions.createdAt), desc(productQuestions.id))
      .limit(query.limit)
      .offset((query.page - 1) * query.limit);
  }

  async ask(userId: string, productId: string, input: CreateQuestionInput) {
    await this.requireProduct(productId);
    try {
      const [question] = await this.database.db
        .insert(productQuestions)
        .values({ productId, userId, question: input.question })
        .returning(publicFields);
      if (!question) throw new Error('Question insert did not return a row');
      return question;
    } catch (error) {
      if (
        isPostgresConstraint(
          error,
          '23503',
          'product_questions_product_id_products_id_fk',
        )
      )
        throw new NotFoundException('Product not found');
      if (
        isPostgresConstraint(
          error,
          '23503',
          'product_questions_user_id_user_id_fk',
        )
      )
        throw new UnauthorizedException('User account no longer exists');
      throw error;
    }
  }

  // Only the product's seller answers; a new answer replaces the old one.
  async answer(
    sellerId: string,
    productId: string,
    questionId: string,
    input: AnswerQuestionInput,
  ) {
    const product = await this.requireProduct(productId);
    if (product.sellerId !== sellerId)
      throw new ForbiddenException('Product belongs to another seller');
    const [question] = await this.database.db
      .update(productQuestions)
      .set({ answer: input.answer, answeredAt: new Date() })
      .where(
        and(
          eq(productQuestions.id, questionId),
          eq(productQuestions.productId, productId),
        ),
      )
      .returning(publicFields);
    if (!question) throw new NotFoundException('Question not found');
    return question;
  }

  async remove(userId: string, productId: string, questionId: string) {
    const [deleted] = await this.database.db
      .delete(productQuestions)
      .where(
        and(
          eq(productQuestions.id, questionId),
          eq(productQuestions.productId, productId),
          eq(productQuestions.userId, userId),
        ),
      )
      .returning({ id: productQuestions.id });
    if (!deleted) throw new NotFoundException('Question not found');
  }

  private async requireProduct(productId: string) {
    const [product] = await this.database.db
      .select({ id: products.id, sellerId: products.sellerId })
      .from(products)
      .where(eq(products.id, productId));
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }
}
