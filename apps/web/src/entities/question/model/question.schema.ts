import { z } from "zod";

export const questionSchema = z.object({
    id: z.uuid(),
    productId: z.uuid(),
    question: z.string(),
    answer: z.string().nullable(),
    answeredAt: z.iso.datetime().nullable(),
    createdAt: z.iso.datetime(),
});
export const questionListSchema = z.array(questionSchema);
export type Question = z.infer<typeof questionSchema>;

// Mirrors the API limits so the form explains them before sending.
export const askQuestionSchema = z.object({
    question: z
        .string()
        .trim()
        .min(3, "Write at least 3 characters.")
        .max(1000, "Keep the question under 1,000 characters."),
});
export const answerQuestionSchema = z.object({
    answer: z
        .string()
        .trim()
        .min(1, "Write an answer.")
        .max(2000, "Keep the answer under 2,000 characters."),
});
