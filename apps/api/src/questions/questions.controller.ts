import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { SessionGuard } from '../auth/guards/session/session.guard';
import { WriteOriginGuard } from '../auth/guards/write-origin.guard';
import type { SessionRequest } from '../auth/session-request';
import { sessionUserId } from '../auth/session-user-id';
import { ZodValidationPipe } from '../common/pipes/zod-validation/zod-validation.pipe';
import { SellerGuard } from '../sellers/seller.guard';
import type { SellerRequest } from '../sellers/seller-request';
import { requestSellerId } from '../sellers/seller-request';
import {
  answerQuestionSchema,
  createQuestionSchema,
  emptyQuestionBodySchema,
  questionQuerySchema,
} from './question.schema';
import type {
  AnswerQuestionInput,
  CreateQuestionInput,
  QuestionQuery,
} from './question.schema';
import { QuestionsService } from './questions.service';

@Controller('products/:productId/questions')
export class QuestionsController {
  constructor(private readonly questions: QuestionsService) {}

  @Get()
  findAll(
    @Param('productId', new ParseUUIDPipe()) productId: string,
    @Query(new ZodValidationPipe(questionQuerySchema)) query: QuestionQuery,
  ) {
    return this.questions.findForProduct(productId, query);
  }

  @Post()
  @UseGuards(SessionGuard, WriteOriginGuard)
  async ask(
    @Param('productId', new ParseUUIDPipe()) productId: string,
    @Req() request: SessionRequest,
    @Body(new ZodValidationPipe(createQuestionSchema))
    input: CreateQuestionInput,
    @Res({ passthrough: true }) response: Response,
  ) {
    const question = await this.questions.ask(
      sessionUserId(request),
      productId,
      input,
    );
    response.location(`/products/${productId}/questions/${question.id}`);
    return question;
  }

  @Patch(':questionId')
  @UseGuards(SessionGuard, WriteOriginGuard, SellerGuard)
  answer(
    @Param('productId', new ParseUUIDPipe()) productId: string,
    @Param('questionId', new ParseUUIDPipe()) questionId: string,
    @Req() request: SellerRequest,
    @Body(new ZodValidationPipe(answerQuestionSchema))
    input: AnswerQuestionInput,
  ) {
    return this.questions.answer(
      requestSellerId(request),
      productId,
      questionId,
      input,
    );
  }

  @Delete(':questionId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(SessionGuard, WriteOriginGuard)
  remove(
    @Param('productId', new ParseUUIDPipe()) productId: string,
    @Param('questionId', new ParseUUIDPipe()) questionId: string,
    @Req() request: SessionRequest,
    @Body(new ZodValidationPipe(emptyQuestionBodySchema)) _body: unknown,
  ) {
    void _body;
    return this.questions.remove(sessionUserId(request), productId, questionId);
  }
}
