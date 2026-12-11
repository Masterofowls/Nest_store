import { z } from 'zod';
import { paginationSchema } from '../common/pagination.schema';

export const createQuestionSchema = z.strictObject({
  question: z.string().trim().min(3).max(1000),
});
export const answerQuestionSchema = z.strictObject({
  answer: z.string().trim().min(1).max(2000),
});
export const questionQuerySchema = paginationSchema;
export const emptyQuestionBodySchema = z.strictObject({}).optional();
export type CreateQuestionInput = z.infer<typeof createQuestionSchema>;
export type AnswerQuestionInput = z.infer<typeof answerQuestionSchema>;
export type QuestionQuery = z.infer<typeof questionQuerySchema>;
