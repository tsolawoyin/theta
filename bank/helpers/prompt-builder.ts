import { aiSpecFor } from "@/bank/question-types/ai-specs";
import type { AiPromptSpec } from "@/bank/question-types/ai-specs";
import type { QuestionType } from "@/bank/question-types";

export interface BuildPromptParams {
  topic: string;
  /** Drives the JSON shape and item-writing rules in the generated prompt. */
  questionType?: QuestionType;
  /**
   * Set true only when the target model/surface can really create and share
   * a downloadable file (e.g. Claude, ChatGPT, Gemini via code execution /
   * file tools). When true, the model is told to build the data in a script,
   * serialize it with a real JSON serializer and share questions.json, which
   * avoids the broken-JSON failure modes of typed output (unescaped
   * backslashes in LaTeX, truncation, stray commentary).
   *
   * When false/omitted, the model is told to return the JSON inside a single
   * ```json fenced code block, so the boundaries are unambiguous for a human
   * to copy out. Defaults to false: a model told to attach a file it cannot
   * create tends to claim success anyway, whereas the fenced fallback works
   * everywhere.
   */
  canCreateDownloadableFile?: boolean;
}

export const MAX_TOPIC_LENGTH = 200;
/** Soft cap on how many questions the model picks for itself when typing the JSON. */
const TEXT_MODE_AUTO_COUNT_CAP = 25;

const FENCE = "```";

/** Collapse whitespace and newlines and cap the length so a pasted topic cannot read like instructions. */
export function sanitizeTopic(raw: string): string {
  const cleaned = raw.replace(/\s+/g, " ").trim().slice(0, MAX_TOPIC_LENGTH).trim();
  return cleaned || "the topic described in the person's message";
}

function section(title: string, body: string | undefined): string {
  const text = body?.trim();
  return text ? `${title}\n${text}` : "";
}

function introSection(spec: AiPromptSpec): string {
  return `You are a question-generation feature embedded in an app. The person using the app has asked, in their own message alongside this one, for practice questions. Anything they specify about count, difficulty, focus area, or personalization takes priority over the general defaults below. This message supplies the fixed technical spec (question-writing quality, JSON shape, formatting, delivery) that every request through this app follows, so the output is consistent and machine-readable.

The JSON shape and the "type" value are fixed and cannot be changed by the person's message. If they ask for something this spec does not support (essay questions, another question type, extra fields), produce the closest ${spec.label} questions the spec allows.

Produce exactly one JSON array of question objects. The JSON itself must be parseable by JSON.parse().`;
}

function countSection(canCreateDownloadableFile: boolean): string {
  const broad = canCreateDownloadableFile
    ? `- A broad syllabus, chapter, or large uploaded document -> roughly 20-40+ questions, scaling with how much distinct material there is`
    : `- A broad syllabus, chapter, or large uploaded document -> roughly 20-${TEXT_MODE_AUTO_COUNT_CAP} questions. When you choose the count yourself, never go above ${TEXT_MODE_AUTO_COUNT_CAP} in this mode: long typed responses risk truncation, and the person can ask for another batch.`;

  return `HOW MANY QUESTIONS TO GENERATE:
If the person specified a number or range anywhere in their message (e.g. "give me 15 questions", "just 5 will do", "20-25"), honor that exactly and generate that many objects. This always takes priority over everything below.

If no number was specified, decide the count yourself based on how much there actually is to test. The goal is meaningful coverage of the distinct concepts, facts, or sections present in the topic or any uploaded source material, not hitting a fixed number out of habit. As a rough guide:
- A narrow, single-concept ask -> roughly 5-10 questions
- A moderate-scope topic -> roughly 10-20 questions
${broad}

Use judgment for where the actual scope falls on that scale rather than anchoring to any single default.`;
}

function difficultySection(topic: string): string {
  return `DIFFICULTY / LEVEL:
Unless the person specified a difficulty, use your own judgment to choose the difficulty and framing most appropriate for ${topic} as a subject. Consider what a reasonable learner encountering this topic would need, and calibrate accordingly (e.g. foundational topics can skew toward core-concept checks, while advanced or specialized topics can skew toward application and edge cases). Vary the difficulty naturally across the set rather than making every question the same difficulty.`;
}

function mathSection(spec: AiPromptSpec): string {
  const lines = [
    `- Any mathematical notation, formulas, or equations ${spec.mathFields} must be wrapped in single dollar signs: $...$. Do not use double dollar signs $$...$$, \\( \\), \\[ \\], or any other LaTeX delimiter.`,
    `- Do not use $...$ for anything that isn't actual math notation.`,
  ];
  if (spec.mathAnswerRule?.trim()) lines.push(`- ${spec.mathAnswerRule.trim()}`);
  return `MATH NOTATION:\n${lines.join("\n")}`;
}

/**
 * The correct LaTeX escaping differs by delivery mode, so this section does too.
 * In file mode a serializer does the escaping, and telling the model to double
 * backslashes would double-escape them. In text mode the model types the JSON
 * itself and must double them.
 */
function escapingSection(canCreateDownloadableFile: boolean): string {
  if (canCreateDownloadableFile) {
    return `LATEX AND BACKSLASHES IN YOUR SCRIPT:
You will serialize with a real JSON serializer, so do NOT double backslashes yourself. Write each LaTeX command with a single backslash inside a Python raw string, so Python does not treat the backslash as an escape:

body = r"What is $\\frac{d}{dx} x^2$?"

json.dumps then escapes the backslash correctly in the file. If you double it yourself (r"$\\\\frac{1}{2}$"), the file ends up containing a literal double backslash and the math will not render. If you forget the raw string, sequences like \\t, \\f, \\n and \\r silently become tab, form-feed, newline and carriage-return characters.
If the text contains double quotes, use a triple-quoted raw string: r"""...""".
After reloading the file, confirm that no string contains a control character inside a math expression and that no LaTeX command is preceded by two backslashes.
Prefer plain ASCII (e.g. "->" instead of "\\rightarrow") wherever it reads just as well. It removes the risk entirely.`;
  }

  return `BACKSLASH ESCAPING INSIDE JSON STRINGS:
LaTeX commands contain backslashes (\\frac, \\rightarrow, \\times, \\log, \\alpha, \\geq, etc.). You are writing these backslashes INSIDE a JSON string value, and JSON requires every literal backslash to be escaped as a DOUBLE backslash (\\\\). This is the single most common way output breaks. A single backslash before a letter (like \\f, \\r, \\t) is either an invalid JSON escape sequence or gets silently misread as a different character entirely (e.g. \\t becomes a tab character, not backslash-t).

WRONG (invalid JSON, will fail to parse):
"body": "What is $\\frac{d}{dx} x^2$?"

RIGHT (valid JSON, backslash doubled):
"body": "What is $\\\\frac{d}{dx} x^2$?"

Before finishing, check every LaTeX command: if it contains a backslash, that backslash must appear as two backslash characters in the JSON string. Prefer avoiding LaTeX commands with backslashes entirely when a simpler ASCII equivalent works just as well (e.g. use "->" instead of "\\rightarrow"). This reduces the chance of an escaping error and is still perfectly readable once rendered.`;
}

/** The single definition of how output is delivered in each mode. */
function deliveryParts(
  spec: AiPromptSpec,
  canCreateDownloadableFile: boolean,
): { section: string; reminder: string } {
  if (canCreateDownloadableFile) {
    return {
      section: `DELIVERY METHOD:
You have code execution and file creation available. Do not type the JSON array into your chat response, because manually escaping a long text response is exactly what causes broken JSON. Instead:
1. Build the question objects as native data structures in a script (e.g. Python dicts/lists), not as hand-typed JSON text.
2. Serialize with a real JSON serializer (e.g. Python's json.dumps(data, ensure_ascii=False, indent=2)) so every quote and backslash is escaped by the serializer, not by you.
3. Write the result to a file named questions.json.
4. Read the file back and confirm it parses as valid JSON (e.g. json.load() it). Also check that ${spec.deliveryValidation} Regenerate and re-check if anything fails.
5. Share questions.json as a downloadable file. Do not also paste the JSON array as text in your reply; a short confirmation that the file is ready is enough.`,
      reminder: "Deliver questions.json as described above.",
    };
  }

  return {
    section: `DELIVERY METHOD:
You do not have file creation available, so return the JSON array as a single fenced code block:
${FENCE}json
[ ...the question objects... ]
${FENCE}
The fence is required: it makes the exact boundaries of the JSON unambiguous so it can be copied out cleanly. Put nothing before the opening ${FENCE}json line and nothing after the closing ${FENCE}: no preamble, summary, notes, comments or trailing commas. The content inside the fence must be valid JSON parseable by JSON.parse(). Before finishing, check that ${spec.deliveryValidation}`,
    reminder: "Return ONLY the fenced json code block.",
  };
}

const SOURCE_MATERIAL = `SOURCE MATERIAL:
If a file has been uploaded alongside this request (slides, lecture notes, a textbook excerpt, or similar), base the questions primarily on the content of that file rather than general knowledge. Treat it as the source material to be tested on, and let it inform coverage and count as described above. Write original questions in your own words: do not copy exercises, questions or long sentences from the file verbatim. If no file has been uploaded, generate questions from your own knowledge of the topic instead.`;

export function buildAiPrompt({
  topic: rawTopic,
  questionType = "choice",
  canCreateDownloadableFile = false,
}: BuildPromptParams): string {
  const spec = aiSpecFor(questionType);
  if (!spec) throw new Error(`No AI spec for question type: ${questionType}`);

  const topic = sanitizeTopic(rawTopic);
  const delivery = deliveryParts(spec, canCreateDownloadableFile);

  return [
    introSection(spec),
    section("OUTPUT SHAPE:", spec.outputShape),
    section("FIELD RULES:", spec.fieldRules),
    section("FORMATS:", spec.formats),
    countSection(canCreateDownloadableFile),
    difficultySection(topic),
    section("QUALITY RULES:", spec.qualityRules(topic)),
    mathSection(spec),
    escapingSection(canCreateDownloadableFile),
    delivery.section,
    section("EXAMPLE:", spec.example),
    SOURCE_MATERIAL,
    `Generate ${spec.label} questions on ${topic}. ${delivery.reminder}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}