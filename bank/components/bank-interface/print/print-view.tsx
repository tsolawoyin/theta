"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ChevronLeft, Printer } from "lucide-react";

import { useBank } from "@/bank/provider/bank-provider";
import Folder from "@/bank/schema/folder";
import type { Root } from "@/bank/schema/constant";
import { findFolder, isFolder, isQuestion } from "@/bank/helpers/container";
import {
  answerLabel,
  choiceInstruction,
  htmlToText,
  questionsIn,
} from "@/bank/helpers/exports";
import { Choice, Question, TrueFalse } from "@/bank/schema/question";
import MathContent from "@/editor/render-math";

const letters = ["A", "B", "C", "D", "E", "F", "G", "H"];

type Section = {
  folder: Folder | null;
  path: string[];
  questions: Question[];
};

function collectSections(root: Root): Section[] {
  const sections: Section[] = [];

  const walk = (container: Root, folder: Folder | null, path: string[]) => {
    const directQuestions: Question[] = [];
    const subfolders: Folder[] = [];
    for (const child of container.values()) {
      if (isQuestion(child)) directQuestions.push(child);
      else if (isFolder(child)) subfolders.push(child);
    }
    directQuestions.sort((a, b) => a.rank.localeCompare(b.rank));
    subfolders.sort((a, b) => a.rank.localeCompare(b.rank));
    if (directQuestions.length > 0) {
      sections.push({ folder, path, questions: directQuestions });
    }
    for (const sub of subfolders) {
      walk(sub.nodes, sub, folder ? [...path, folder.title] : path);
    }
  };

  walk(root, null, []);
  return sections;
}

function optionsFor(question: Question): string[] {
  if (question instanceof Choice) {
    return question.options;
  }
  if (question instanceof TrueFalse) return ["True", "False"];
  return [];
}

function isAnswerOption(question: Question, index: number): boolean {
  if (question instanceof Choice) return question.correctIndices.includes(index);
  if (question instanceof TrueFalse) return index === (question.isTrue ? 0 : 1);
  return false;
}

export default function PrintView({
  id,
  folderId,
  answers,
  autoPrint,
}: {
  id: string;
  folderId?: string;
  answers: boolean;
  autoPrint: boolean;
}) {
  const { bank, loading, error, isOwner } = useBank();
  const printed = useRef(false);

  useEffect(() => {
    if (!bank || !autoPrint || printed.current) return;
    const timer = setTimeout(() => {
      printed.current = true;
      window.print();
    }, 500);
    return () => clearTimeout(timer);
  }, [bank, autoPrint]);

  if (loading) {
    return (
      <main className="mx-auto max-w-[820px] px-6 py-16">
        <p className="text-[14px] text-muted-foreground">Preparing document…</p>
      </main>
    );
  }

  if (!bank) {
    return (
      <main className="mx-auto max-w-[820px] px-6 py-16 text-center">
        <p className="text-[15px] text-muted-foreground">
          {error ?? "This bank isn't available. It may be private or deleted."}
        </p>
      </main>
    );
  }

  if (!isOwner) {
    return (
      <main className="mx-auto max-w-[820px] px-6 py-16 text-center">
        <p className="text-[15px] text-muted-foreground">
          Export/print is available to the bank owner for now.
        </p>
        <Link href={`/bank/${id}`} className="mt-4 inline-block text-[14px] text-primary underline">
          Back to bank
        </Link>
      </main>
    );
  }

  const folder = folderId ? findFolder(bank.nodes, folderId) : null;
  const isFullBank = !folderId || !folder;
  const container = folder ?? bank;
  const questions = questionsIn(container);
  const title = folder ? `${bank.title} — ${folder.title}` : bank.title;
  const description = htmlToText(bank.description);
  const authorName = bank.author.username;
  const sections = isFullBank ? collectSections(bank.nodes) : [];
  const allQuestionsFlat = isFullBank
    ? sections.flatMap((section) => section.questions)
    : questions;

  const sectionOffsets: number[] = [];
  let runningOffset = 0;
  for (const section of sections) {
    sectionOffsets.push(runningOffset);
    runningOffset += section.questions.length;
  }

  const answerHref = `/bank/${id}/print?${new URLSearchParams({
    print: "1",
    answers: answers ? "0" : "1",
    ...(folderId ? { folder: folderId } : {}),
  })}`;

  let globalIndex = 0;

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <div className="print-hide sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border bg-card px-5 py-3">
        <Link
          href={`/bank/${id}`}
          className="flex min-h-[40px] items-center gap-1 text-[14px] text-foreground"
        >
          <ChevronLeft className="size-4" />
          Back to bank
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href={answerHref}
            className="flex min-h-[40px] items-center border border-border px-3 font-mono text-[12px] text-muted-foreground"
          >
            {answers ? "Hide answers" : "Show answers"}
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex min-h-[40px] items-center gap-2 bg-primary px-4 text-[14px] font-semibold text-primary-foreground"
          >
            <Printer className="size-4" />
            Print / Save as PDF
          </button>
        </div>
      </div>

      <main className="mx-auto max-w-[820px] bg-white px-6 py-10 text-black print:max-w-none print:px-0 print:py-0">
        {isFullBank && (
          <>
            <section className="flex min-h-[70vh] flex-col justify-center border-b-2 border-black pb-10 print:break-after-page">
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#5b6470]">
                Question Bank
              </p>
              <h1 className="mt-4 text-[38px] font-semibold leading-[1.12] md:text-[44px]">
                {bank.title}
              </h1>
              {description && (
                <MathContent
                  html={bank.description}
                  className="mt-4 max-w-[680px] flex-none whitespace-pre-line text-[15px] leading-relaxed text-[#333b44]"
                />
              )}
              <div className="mt-10 flex flex-col gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-[#5b6470]">
                {authorName && <p>Author: {authorName}</p>}
                <p>
                  {allQuestionsFlat.length} questions · {sections.length}{" "}
                  {sections.length === 1 ? "section" : "sections"} · v{bank.revision}
                </p>
                <p>
                  Printed from theta ·{" "}
                  {new Date().toLocaleDateString(undefined, {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
              </div>
            </section>

            <section className="mt-10 print:break-after-page">
              <h2 className="text-[22px] font-semibold">Table of Contents</h2>
              <ol className="mt-4 flex flex-col divide-y divide-[#d5dae0]">
                {sections.map((section, sIndex) => {
                  const sectionStart = sectionOffsets[sIndex] + 1;
                  const sectionEnd = sectionOffsets[sIndex] + section.questions.length;
                  const sectionTitle =
                    section.path.length > 0
                      ? section.path.join(" / ")
                      : section.folder?.title || "General";
                  return (
                    <li key={sIndex} className="flex items-baseline justify-between gap-4 py-2">
                      <a
                        href={`#section-${sIndex + 1}`}
                        className="min-w-0 flex-1 text-[14px] leading-snug text-black"
                      >
                        <span className="font-semibold">
                          {sIndex + 1}. {sectionTitle}
                        </span>
                      </a>
                      <span className="shrink-0 font-mono text-[11px] text-[#5b6470]">
                        Questions {sectionStart}–{sectionEnd}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </section>
          </>
        )}

        {!isFullBank && (
          <header className="border-b-2 border-black pb-4">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#5b6470]">
              Question bank
            </p>
            <h1 className="mt-1 text-[30px] font-semibold leading-[1.15]">{title}</h1>
            {description && (
              <MathContent
                html={bank.description}
                className="mt-2 flex-none whitespace-pre-line text-[14px] leading-relaxed text-[#333b44]"
              />
            )}
            <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.08em] text-[#5b6470]">
              {questions.length} questions · v{bank.revision} ·{" "}
              {new Date().toLocaleDateString(undefined, {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </p>
          </header>
        )}

        {isFullBank ? (
          sections.map((section, sIndex) => {
            const sectionTitle =
              section.path.length > 0
                ? section.path.join(" / ")
                : section.folder?.title || "General";
            return (
              <section
                key={sIndex}
                id={`section-${sIndex + 1}`}
                className="mt-10 print:break-before-page"
              >
                <header className="mb-5 border-b border-[#d5dae0] pb-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#5b6470]">
                    Section {sIndex + 1}
                  </p>
                  <h2 className="mt-1 text-[20px] font-semibold">{sectionTitle}</h2>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[#5b6470]">
                    {section.questions.length} question
                    {section.questions.length === 1 ? "" : "s"}
                  </p>
                </header>
                <ol className="flex flex-col gap-6">
                  {section.questions.map((question) => {
                    globalIndex += 1;
                    return (
                      <li key={question.id} className="break-inside-avoid">
                        <div className="flex gap-3">
                          <span className="mt-0.5 w-8 shrink-0 text-right font-mono text-[12px] text-[#5b6470]">
                            {globalIndex}.
                          </span>
                          <div className="min-w-0 flex-1">
                            <MathContent
                              html={question.body}
                              className="flex-none text-[15px] leading-[1.7] [&_p]:mb-1"
                            />
                            {choiceInstruction(question) && (
                              <p className="mt-1 text-[12.5px] font-semibold italic">
                                {choiceInstruction(question)}
                              </p>
                            )}
                            <ol className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2 print:grid-cols-2">
                              {optionsFor(question).map((option, optionIndex) => {
                                const isAnswer = answers && isAnswerOption(question, optionIndex);
                                return (
                                  <li
                                    key={optionIndex}
                                    className={
                                      isAnswer
                                        ? "flex items-start gap-2 border-[1.5px] border-black bg-[#f7f7f7] px-2.5 py-1.5 text-[13.5px] font-semibold leading-[1.6]"
                                        : "flex items-start gap-2 border border-[#d5dae0] px-2.5 py-1.5 text-[13.5px] leading-[1.6]"
                                    }
                                  >
                                    <span className="mt-0.5 font-mono text-[11px] text-[#5b6470]">
                                      {letters[optionIndex]}.
                                    </span>
                                    <MathContent html={option} className="min-w-0 flex-1" />
                                  </li>
                                );
                              })}
                            </ol>
                            {answers && (
                              <div className="mt-3 border-l-2 border-[#0f7b3f] pl-3 text-[13px] leading-[1.6]">
                                <p className="font-semibold text-[#0b5a2e]">
                                  Answer: {answerLabel(question)}
                                </p>
                                {question.explanation && (
                                  <MathContent
                                    html={question.explanation}
                                    className="mt-1 flex-none whitespace-pre-line text-[#333b44]"
                                  />
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </section>
            );
          })
        ) : (
          <ol className="mt-6 flex flex-col gap-6">
            {questions.map((question, index) => (
              <li key={question.id} className="break-inside-avoid">
                <div className="flex gap-3">
                  <span className="mt-0.5 w-7 shrink-0 text-right font-mono text-[12px] text-[#5b6470]">
                    {index + 1}.
                  </span>
                  <div className="min-w-0 flex-1">
                    <MathContent
                      html={question.body}
                      className="flex-none text-[15px] leading-[1.7] [&_p]:mb-1"
                    />
                    {choiceInstruction(question) && (
                      <p className="mt-1 text-[12.5px] font-semibold italic">
                        {choiceInstruction(question)}
                      </p>
                    )}
                    <ol className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2 print:grid-cols-2">
                      {optionsFor(question).map((option, optionIndex) => {
                        const isAnswer = answers && isAnswerOption(question, optionIndex);
                        return (
                          <li
                            key={optionIndex}
                            className={
                              isAnswer
                                ? "flex items-start gap-2 border-[1.5px] border-black bg-[#f7f7f7] px-2.5 py-1.5 text-[13.5px] font-semibold leading-[1.6]"
                                : "flex items-start gap-2 border border-[#d5dae0] px-2.5 py-1.5 text-[13.5px] leading-[1.6]"
                            }
                          >
                            <span className="mt-0.5 font-mono text-[11px] text-[#5b6470]">
                              {letters[optionIndex]}.
                            </span>
                            <MathContent html={option} className="min-w-0 flex-1" />
                          </li>
                        );
                      })}
                    </ol>
                    {answers && (
                      <div className="mt-3 border-l-2 border-[#0f7b3f] pl-3 text-[13px] leading-[1.6]">
                        <p className="font-semibold text-[#0b5a2e]">
                          Answer: {answerLabel(question)}
                        </p>
                        {question.explanation && (
                          <MathContent
                            html={question.explanation}
                            className="mt-1 flex-none whitespace-pre-line text-[#333b44]"
                          />
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        )}

        {answers && allQuestionsFlat.length > 0 && (
          <section className="mt-12 break-before-page border-t-2 border-black pt-6">
            <h2 className="text-[22px] font-semibold">Answer Key</h2>
            {isFullBank ? (
              <div className="mt-4 flex flex-col gap-6">
                {sections.map((section, sIndex) => {
                  const sectionTitle =
                    section.path.length > 0
                      ? section.path.join(" / ")
                      : section.folder?.title || "General";
                  const sectionOffset = sectionOffsets[sIndex];
                  return (
                    <div key={sIndex}>
                      <p className="mb-2 font-semibold text-[14px]">
                        {sIndex + 1}. {sectionTitle}
                      </p>
                      <ol className="grid grid-cols-4 gap-x-6 gap-y-1.5 font-mono text-[12px] sm:grid-cols-6 print:grid-cols-6">
                        {section.questions.map((question, qIndex) => (
                          <li key={question.id} className="flex justify-between gap-2">
                            <span className="text-[#5b6470]">{sectionOffset + qIndex + 1}.</span>
                            <span className="font-semibold">{answerLabel(question)}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  );
                })}
              </div>
            ) : (
              <ol className="mt-3 grid grid-cols-4 gap-x-6 gap-y-1.5 font-mono text-[12px] sm:grid-cols-6 print:grid-cols-6">
                {questions.map((question, index) => (
                  <li key={question.id} className="flex justify-between gap-2">
                    <span className="text-[#5b6470]">{index + 1}.</span>
                    <span className="font-semibold">{answerLabel(question)}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
