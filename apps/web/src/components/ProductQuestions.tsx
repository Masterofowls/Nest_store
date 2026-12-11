"use client";

import Link from "next/link";
import { type FormEvent, useId, useState } from "react";
import {
    answerQuestionSchema,
    askQuestionSchema,
    type Question,
} from "@/entities/question/model/question.schema";
import { useOwnSellerQuery } from "@/features/management/api/management-api";
import {
    useAnswerQuestionMutation,
    useAskQuestionMutation,
    useGetCurrentUserQuery,
    useGetProductQuestionsQuery,
} from "@/shared/api/baseApi";

type ProductQuestionsProps = {
    productId: string;
    productName: string;
    sellerId: string;
};

const dateFormat = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
});

function AnswerForm({
    productId,
    question,
}: {
    productId: string;
    question: Question;
}) {
    const fieldId = useId();
    const [answer, setAnswer] = useState(question.answer ?? "");
    const [error, setError] = useState("");
    const [isOpen, setIsOpen] = useState(false);
    const [answerQuestion, state] = useAnswerQuestionMutation();

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const parsed = answerQuestionSchema.safeParse({ answer });
        if (!parsed.success) {
            setError(parsed.error.issues[0]?.message ?? "Check the answer.");
            return;
        }
        setError("");
        try {
            await answerQuestion({
                productId,
                questionId: question.id,
                answer: parsed.data.answer,
            }).unwrap();
            setIsOpen(false);
        } catch {
            setError("Couldn't save the answer. Try again.");
        }
    }

    if (!isOpen)
        return (
            <button
                className="mt-2 min-h-9 px-3 text-sm"
                type="button"
                onClick={() => setIsOpen(true)}
            >
                {question.answer ? "Edit answer" : "Answer"}
            </button>
        );

    return (
        <form
            className="mt-2 flex flex-col gap-2"
            onSubmit={(event) => void handleSubmit(event)}
            noValidate
        >
            <label className="text-sm font-medium" htmlFor={fieldId}>
                Your answer as the seller
            </label>
            <textarea
                id={fieldId}
                rows={3}
                maxLength={2000}
                value={answer}
                aria-describedby={error ? `${fieldId}-error` : undefined}
                onChange={(event) => setAnswer(event.currentTarget.value)}
            />
            {error && (
                <p
                    id={`${fieldId}-error`}
                    className="text-sm text-store-danger"
                    role="alert"
                >
                    {error}
                </p>
            )}
            <div className="flex gap-2">
                <button
                    className="bg-store-primary text-white hover:bg-store-primary-hover"
                    type="submit"
                    disabled={state.isLoading}
                >
                    {state.isLoading ? "Saving…" : "Save answer"}
                </button>
                <button type="button" onClick={() => setIsOpen(false)}>
                    Cancel
                </button>
            </div>
        </form>
    );
}

export default function ProductQuestions({
    productId,
    productName,
    sellerId,
}: ProductQuestionsProps) {
    const headingId = useId();
    const fieldId = useId();
    const { data: user } = useGetCurrentUserQuery();
    const { data: ownSeller } = useOwnSellerQuery(undefined, { skip: !user });
    const isOwner = ownSeller?.id === sellerId;
    const {
        data: questions,
        isLoading,
        isError,
        refetch,
    } = useGetProductQuestionsQuery(productId);
    const [askQuestion, askState] = useAskQuestionMutation();
    const [draft, setDraft] = useState("");
    const [error, setError] = useState("");
    const [sent, setSent] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setSent(false);
        const parsed = askQuestionSchema.safeParse({ question: draft });
        if (!parsed.success) {
            setError(parsed.error.issues[0]?.message ?? "Check the question.");
            return;
        }
        setError("");
        try {
            await askQuestion({
                productId,
                question: parsed.data.question,
            }).unwrap();
            setDraft("");
            setSent(true);
        } catch {
            setError("Couldn't send your question. Try again.");
        }
    }

    return (
        <section
            id="questions"
            aria-labelledby={headingId}
            className="mt-10 scroll-mt-28"
        >
            <h2 id={headingId} className="mb-4">
                Questions about this product
                {questions && questions.length > 0 && (
                    <span className="ml-2 text-base font-normal text-store-muted">
                        {questions.length}
                    </span>
                )}
            </h2>

            {user && !isOwner ? (
                <form
                    className="mb-6 flex flex-col gap-2 rounded-panel bg-store-tile p-4"
                    onSubmit={(event) => void handleSubmit(event)}
                    noValidate
                >
                    <label className="font-medium" htmlFor={fieldId}>
                        Ask the seller about {productName}
                    </label>
                    <textarea
                        id={fieldId}
                        rows={2}
                        maxLength={1000}
                        value={draft}
                        aria-describedby={
                            error ? `${fieldId}-error` : undefined
                        }
                        onChange={(event) =>
                            setDraft(event.currentTarget.value)
                        }
                    />
                    {error && (
                        <p
                            id={`${fieldId}-error`}
                            className="text-sm text-store-danger"
                            role="alert"
                        >
                            {error}
                        </p>
                    )}
                    <div className="flex flex-wrap items-center gap-3">
                        <button
                            className="bg-store-primary text-white hover:bg-store-primary-hover"
                            type="submit"
                            disabled={askState.isLoading}
                        >
                            {askState.isLoading ? "Sending…" : "Ask question"}
                        </button>
                        <output className="text-sm text-store-success">
                            {sent
                                ? "Question sent. The seller's answer will appear here."
                                : ""}
                        </output>
                    </div>
                </form>
            ) : (
                !user && (
                    <p className="mb-6 text-sm">
                        <Link href="/login">Sign in</Link> to ask the seller a
                        question.
                    </p>
                )
            )}

            {isLoading ? (
                <output>Loading questions…</output>
            ) : isError ? (
                <p role="alert">
                    Couldn't load questions.{" "}
                    <button type="button" onClick={() => void refetch()}>
                        Retry
                    </button>
                </p>
            ) : !questions || questions.length === 0 ? (
                <p className="text-store-muted">
                    No questions yet. Ask the seller about delivery, sizes or
                    what is in the box.
                </p>
            ) : (
                <ul className="flex flex-col divide-y divide-store-border">
                    {questions.map((question) => (
                        <li key={question.id} className="py-4 first:pt-0">
                            <p className="font-medium">{question.question}</p>
                            <p className="mt-0.5 text-xs text-store-muted">
                                Asked on{" "}
                                <time dateTime={question.createdAt}>
                                    {dateFormat.format(
                                        new Date(question.createdAt),
                                    )}
                                </time>
                            </p>
                            {question.answer ? (
                                <div className="mt-2 rounded-field border-l-4 border-store-primary bg-store-primary-soft px-3 py-2 text-sm">
                                    <p className="font-semibold text-store-primary">
                                        Seller's answer
                                    </p>
                                    <p className="mt-0.5 whitespace-pre-line">
                                        {question.answer}
                                    </p>
                                </div>
                            ) : (
                                <p className="mt-2 text-sm text-store-muted">
                                    Waiting for the seller's answer.
                                </p>
                            )}
                            {isOwner && (
                                <AnswerForm
                                    productId={productId}
                                    question={question}
                                />
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
