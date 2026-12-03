import type { QuestionType } from "@/bank/question-types";

/**
 * Per-type pieces of the AI prompt. The builder owns every section header
 * (OUTPUT SHAPE:, FIELD RULES:, ...), so these fields hold bodies only.
 *
 * Examples must stay free of backslashes: the builder shows them in both
 * file mode and text mode, and the correct LaTeX escaping differs between
 * the two. The escaping section carries the LaTeX guidance instead.
 */
export interface AiPromptSpec {
  /** Name used in the closing line, e.g. "choice" -> "Generate choice questions on ...". */
  label: string;
  outputShape: string;
  fieldRules: string;
  formats: string;
  qualityRules: (topic: string) => string;
  /** Where math may appear, e.g. `in "body" or "explanation"`. */
  mathFields: string;
  /** Optional extra math rule for this type. Omitted entirely when absent. */
  mathAnswerRule?: string;
  /** What the model must verify after reloading the output. */
  deliveryValidation: string;
  example: string;
}

export const AI_PROMPT_SPECS: Partial<Record<QuestionType, AiPromptSpec>> = {
  choice: {
    label: "choice",
    outputShape: `Return an array. Each object must have this exact shape:

{
  "type": "choice",
  "body": string,
  "explanation": string | null,
  "selectionMode": "one" | "any",
  "options": string[],
  "correctIndices": number[]
}`,
    fieldRules: `- "type" must always be exactly "choice".
- "body" is the stem: either a full question or a short lead-in (a term or fragment) that the options complete into statements.
- "selectionMode": "one" means the student picks exactly one and exactly one option is correct. "any" means the student may select any subset, including one, none (all false) or all (all true); it is not decided by how many options are correct.
- Keep "any" for select-all questions even when only one option is correct; do not switch to "one" based on the answer count.
- Do not write "Select all that apply" in "body"; the app shows that instruction automatically for "any" questions.
- "options" must contain 2-6 strings (4 is the usual choice).
- "correctIndices" is an array of zero-based integers that index into "options". For "one" it must have exactly 1 element. For "any" it may have 0..n elements.
- "explanation" is a short string, or null if the answer is self-evident.`,
    formats: `Use selectionMode "one" for single-choice questions and "any" for multiple-response / select-all-that-apply questions, including the all-false case. "any" with exactly one correct option is valid. Default to "one" unless the person asks for select-all questions.`,
    qualityRules: (topic) => `- Write clear, unambiguous stems about ${topic}. For "one", make the stem a self-contained question. For "any", a short lead-in is also fine when each option completes it into a statement (e.g. body "The mitochondrion", options "is found in animal and plant cells", "is the site of protein synthesis").
- In "any" questions, keep the options parallel in grammar so each reads as a true-or-false claim about the stem. Vary the stem style across the set: do not start most stems with "Which of..." or "Which...".
- Make distractors plausible: base them on common misconceptions, not on obviously absurd answers. Keep the options similar in length and style, and do not let the correct option be the longest.
- Never use "all of the above", "none of the above" or "both A and B".
- Option strings contain only the option text: no "A.", "1)" or similar prefixes, because the app adds its own labels.
- No duplicate options within a question.
- Vary the position of the correct option across the set. Do not put it at the same index most of the time.
- Give most questions a one- or two-sentence explanation that says why the correct answer is right and, where useful, why the tempting wrong one is not.`,
    mathFields: `in "body", any "options" entry, or "explanation"`,
    mathAnswerRule: `Use $...$ for math in "body", "options" and "explanation" (not $$).`,
    deliveryValidation: `every correctIndices value is an integer inside the range of "options"; "one" questions have exactly one index; no question has duplicate options.`,
    example: `[
  {
    "type": "choice",
    "selectionMode": "one",
    "body": "What is 2+2?",
    "options": ["3", "4", "5"],
    "correctIndices": [1],
    "explanation": null
  },
  {
    "type": "choice",
    "selectionMode": "any",
    "body": "The mitochondrion",
    "options": ["is found in animal and plant cells", "produces most of the cell's ATP", "is the site of protein synthesis"],
    "correctIndices": [0, 1],
    "explanation": "Protein synthesis happens on ribosomes, not in the mitochondrion."
  }
]`,
  },

  true_false: {
    label: "true/false",
    outputShape: `Return an array. Each object must have this exact shape:

{
  "type": "true_false",
  "body": string,
  "explanation": string | null,
  "isTrue": boolean
}`,
    fieldRules: `- "type" must always be exactly "true_false".
- "body" is a single declarative statement, not a question.
- "isTrue" is a JSON boolean (true or false), never a string.
- "explanation": for false statements it must state what is actually true. For true statements it may be a short reason or null.`,
    formats: `True/false statements. Each statement tests exactly one idea.`,
    qualityRules: (topic) => `- Write statements about ${topic} that are unambiguously true or false to someone who knows the material.
- Aim for roughly half true and half false across the set, in no predictable order.
- Do not give the answer away with absolute words like "always", "never", "only" or "all" unless the statement really is that absolute.
- Do not make false statements by simply adding "not" to a true one. Change a fact, a relationship or a condition instead.
- Avoid double negatives and statements that depend on opinion.`,
    mathFields: `in "body" or "explanation"`,
    mathAnswerRule: `Use $...$ for math in "body" and "explanation" (not $$).`,
    deliveryValidation: `every object has an explicit boolean "isTrue", and every false statement has an explanation.`,
    example: `[
  {
    "type": "true_false",
    "body": "Water boils at 100 degrees Celsius at sea level.",
    "isTrue": true,
    "explanation": null
  },
  {
    "type": "true_false",
    "body": "The derivative of $x^2$ is $x$.",
    "isTrue": false,
    "explanation": "The derivative of $x^2$ is $2x$."
  }
]`,
  },

  short_answer: {
    label: "short answer",
    outputShape: `Return an array. Each object must have this exact shape:

{
  "type": "short_answer",
  "body": string,
  "explanation": string | null,
  "acceptableAnswers": string[]
}`,
    fieldRules: `- "type" must always be exactly "short_answer".
- "body" is the prompt.
- "acceptableAnswers" must be non-empty. Each entry is one complete answer a student might type.
- Answers are graded by comparing typed text. Assume the comparison ignores upper/lower case and leading/trailing spaces, but not spelling or spaces inside the answer.
- List every legitimate variant: standard abbreviations, alternative spellings, singular/plural forms, and accepted synonyms. Keep the list to about 6 entries or fewer.
- "explanation" is a short string, or null.`,
    formats: `Short answer: the expected response is one word, a short phrase, a symbol or a number.`,
    qualityRules: (topic) => `- Write prompts about ${topic} that have one short, objectively correct answer. Avoid prompts with open-ended or multi-sentence answers, because those cannot be auto-graded.
- Make the prompt specific enough that variants are limited (for example, say "Give the chemical symbol" rather than "Name sodium").
- If the answer needs units, state the expected unit in the prompt and keep the unit out of acceptableAnswers unless a student could reasonably include it.
- Do not ask questions whose answer is a list of several items.`,
    mathFields: `in "body" or "explanation"`,
    mathAnswerRule: `"acceptableAnswers" entries are matched against typed text, so write them as plain text with no $...$ and no LaTeX (for example "x^2", not "$x^2$").`,
    deliveryValidation: `every "acceptableAnswers" array is non-empty, contains only strings, and has no LaTeX delimiters.`,
    example: `[
  {
    "type": "short_answer",
    "body": "Give the chemical symbol for sodium.",
    "acceptableAnswers": ["Na"],
    "explanation": null
  },
  {
    "type": "short_answer",
    "body": "Which organelle is the main site of aerobic respiration in a cell?",
    "acceptableAnswers": ["mitochondria", "mitochondrion"],
    "explanation": "Mitochondria produce most of the cell's ATP."
  }
]`,
  },

  numeric: {
    label: "numeric",
    outputShape: `Return an array. Each object must have this exact shape:

{
  "type": "numeric",
  "body": string,
  "explanation": string | null,
  "correctValue": number,
  "tolerance": number
}`,
    fieldRules: `- "type" must always be exactly "numeric".
- "body" is the problem text.
- "correctValue" is a bare JSON number: no units, no quotes, no LaTeX, no percent sign.
- "tolerance" is an absolute amount in the same units as "correctValue": an answer counts as correct if it lies within correctValue plus or minus tolerance. It must be 0 or greater.
- Use tolerance 0 when the answer is an exact integer or an exact value. When the problem asks for rounding (for example "to 2 decimal places"), set tolerance to half of the last place asked for, or a little more.
- State the expected unit and any required rounding in "body", for example "Give your answer in m/s, to 2 decimal places."
- "explanation" is a short worked solution that shows the key steps and ends in the answer.`,
    formats: `Numeric: the answer is a single number the student types.`,
    qualityRules: (topic) => `- Write calculation problems about ${topic} that have exactly one numeric answer. Provide every value the student needs, including constants such as g or atomic masses.
- Compute correctValue carefully and make sure it matches your own worked explanation.
- Pick values that produce reasonable answers, and avoid problems whose result depends on how the student rounds in intermediate steps.
- Do not ask for answers in scientific notation unless the topic requires it. If you do, give correctValue as a plain JSON number (for example 0.00032, not "3.2e-4").`,
    mathFields: `in "body" or "explanation"`,
    mathAnswerRule: `"correctValue" and "tolerance" are JSON numbers and never contain LaTeX or units.`,
    deliveryValidation: `"correctValue" is a finite number (not a string), "tolerance" is a number that is 0 or greater, and the explanation's final result matches correctValue.`,
    example: `[
  {
    "type": "numeric",
    "body": "Calculate the molar mass of carbon dioxide in g/mol (C = 12, O = 16).",
    "correctValue": 44,
    "tolerance": 0,
    "explanation": "12 + 2 x 16 = 44 g/mol."
  },
  {
    "type": "numeric",
    "body": "A ball is dropped from a height of 20 m. Taking g = 9.8 m/s^2, how long does it take to reach the ground? Give your answer in seconds, to 2 decimal places.",
    "correctValue": 2.02,
    "tolerance": 0.01,
    "explanation": "t = sqrt(2h/g) = sqrt(40/9.8), which is about 2.02 s."
  }
]`,
  },
};

export function aiSpecFor(type: QuestionType): AiPromptSpec | undefined {
  return AI_PROMPT_SPECS[type];
}