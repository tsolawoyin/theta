"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import type { Editor } from "@tiptap/react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Globe2,
  Link2,
  Loader2,
  LockKeyhole,
  Plus,
  X,
  type LucideIcon,
} from "lucide-react";
import AppShell from "@/components/shared/app-shell";
import AppHeader from "@/components/shared/app-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import InputBox from "@/editor/advanced-input";
import MinimalToolbar from "@/editor/add-ons/minimal-toolbar";
import Bank from "@/bank/schema/bank";
import { htmlToText } from "@/bank/helpers/exports";
import { createBankRepository } from "@/bank/repository/bank-repository";
import type { Visibility } from "@/bank/schema/constant";
import { tagRefFromName, type TagRef } from "@/tag/schema/tag";
import { useTags } from "@/tag/hooks/use-tags";
import { useApp } from "@/app/provider/app-provider";
import { useAuth } from "@/user/provider/user-provider";
import { cn } from "@/lib/utils";

type BankForm = {
  title: string;
  description: string;
  tags: string[];
  visibility: Visibility;
};

type BankFormErrors = Partial<Record<keyof BankForm, string>>;

const VISIBILITY_OPTIONS: {
  value: Visibility;
  label: string;
  hint: string;
  description: string;
  icon: LucideIcon;
}[] = [
  {
    value: "private",
    label: "Private",
    hint: "Only you",
    description: "Keep this bank to yourself while you build it out.",
    icon: LockKeyhole,
  },
  {
    value: "public",
    label: "Public",
    hint: "Discoverable",
    description: "Anyone can find this bank and study from it.",
    icon: Globe2,
  },
  {
    value: "unlisted",
    label: "Unlisted",
    hint: "Link only",
    description: "Only people with the direct link can open the bank.",
    icon: Link2,
  },
];

function saveErrorMessage(error: unknown): string {
  if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    error.code === "40001"
  ) {
    return "This bank was changed elsewhere. Refresh and try again.";
  }
  if (error instanceof Error) return error.message;
  return "Could not create the bank on this device. Please try again.";
}

function validateBankForm(form: BankForm, pendingTag: string): BankFormErrors {
  const errors: BankFormErrors = {};

  if (!form.title.trim()) errors.title = "Give the bank a title.";
  if (!htmlToText(form.description)) {
    errors.description =
      "Add a short description so people know what is inside.";
  }

  const pending = pendingTag.trim();
  const rawTags = [...form.tags];
  if (pending) rawTags.push(pending);

  if (rawTags.some((tag) => !tag.trim())) {
    errors.tags = "Tags cannot be empty.";
  } else {
    const normalized = rawTags.map((tag) => tag.trim());
    const hasDuplicate = normalized.some(
      (tag, index) =>
        normalized.findIndex(
          (other) => other.toLowerCase() === tag.toLowerCase(),
        ) !== index,
    );
    if (hasDuplicate) errors.tags = "Tags must be unique.";
  }

  if (!VISIBILITY_OPTIONS.some((option) => option.value === form.visibility)) {
    errors.visibility = "Choose who can see this bank.";
  }

  return errors;
}

function SectionHeading({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-6">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
        {number}
      </p>
      <h2 className="mt-2 text-[20px] font-semibold tracking-tight sm:text-[22px]">
        {title}
      </h2>
      <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
        {description}
      </p>
    </div>
  );
}

function FieldError({ id, children }: { id: string; children?: string }) {
  if (!children) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-[13px] text-destructive">
      {children}
    </p>
  );
}

export default function CreateBank() {
  const [bankForm, setBankForm] = useState<BankForm>({
    title: "",
    description: "",
    tags: [],
    visibility: "private",
  });
  const [descriptionEditor, setDescriptionEditor] = useState<Editor | null>(
    null,
  );
  const [tagInput, setTagInput] = useState("");
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);
  const [errors, setErrors] = useState<BankFormErrors>({});
  const [saving, setSaving] = useState(false);
  const [isNavigating, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const { user, loading: authLoading } = useAuth();
  const { supabase, db } = useApp();
  const { tags: availableTags } = useTags();
  const router = useRouter();

  const repository = useMemo(
    () => createBankRepository(supabase, db),
    [supabase, db],
  );

  const selectedVisibility =
    VISIBILITY_OPTIONS.find((option) => option.value === bankForm.visibility) ??
    VISIBILITY_OPTIONS[0];
  const VisibilityIcon = selectedVisibility.icon;

  const tagQuery = tagInput.trim().toLowerCase();
  const tagSuggestions = availableTags
    .filter(
      (tag) =>
        !bankForm.tags.some(
          (added) => added.toLowerCase() === tag.name.toLowerCase(),
        ),
    )
    .filter((tag) => !tagQuery || tag.name.toLowerCase().includes(tagQuery))
    .slice(0, 5);
  const showTagSuggestions = suggestionsOpen && availableTags.length > 0;
  const typedTagAlreadyAdded = bankForm.tags.some(
    (added) => added.toLowerCase() === tagInput.trim().toLowerCase(),
  );

  const handleBankForm = <K extends keyof BankForm>(
    field: K,
    value: BankForm[K],
  ) => {
    setBankForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setError(null);
  };

  const addTagByName = (name: string) => {
    const tag = name.trim();
    if (!tag) return;

    setSuggestionsOpen(false);
    setActiveSuggestion(-1);

    const isDuplicate = bankForm.tags.some(
      (existing) => existing.toLowerCase() === tag.toLowerCase(),
    );
    if (!isDuplicate) handleBankForm("tags", [...bankForm.tags, tag]);
  };

  const addTag = () => {
    addTagByName(tagInput);
    setTagInput("");
  };

  const removeTag = (tagToRemove: string) => {
    handleBankForm(
      "tags",
      bankForm.tags.filter((tag) => tag !== tagToRemove),
    );
  };

  const createBank = async (): Promise<void> => {
    if (saving || isNavigating || authLoading) return;
    if (!user) {
      setError("You must be signed in to create a bank.");
      return;
    }

    const validationErrors = validateBankForm(bankForm, tagInput);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    const pendingTag = tagInput.trim();
    const tagNames = [...bankForm.tags, ...(pendingTag ? [pendingTag] : [])]
      .map((tag) => tag.trim())
      .filter(
        (tag, index, all) =>
          tag &&
          all.findIndex(
            (other) => other.toLowerCase() === tag.toLowerCase(),
          ) === index,
      );
    const tags: TagRef[] = tagNames.map(tagRefFromName);

    const bank = new Bank({
      title: bankForm.title.trim(),
      description: bankForm.description.trim(),
      tags,
      visibility: bankForm.visibility,
      author: user,
      nodes: new Map(),
    });

    setSaving(true);
    setError(null);
    try {
      await repository.saveDraft(bank);
      startTransition(() => {
        router.replace(`/bank/${bank.id}`);
      });
    } catch (cause) {
      setError(saveErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  };

  const busy = saving || isNavigating;
  const submitDisabled = busy || authLoading || !user;
  const submitLabel = saving
    ? "Creating..."
    : isNavigating
      ? "Opening..."
      : authLoading
        ? "Checking session..."
        : "Create bank";

  return (
    <AppShell
      header={
        <AppHeader
          title={
            <span className="truncate font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
              New bank
            </span>
          }
        />
      }
    >
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="mb-10">
          <h1 className="text-[32px] font-semibold leading-tight tracking-tight sm:text-[40px]">
            Create a bank
          </h1>
          <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-muted-foreground">
            A bank keeps your questions together on this device. Already have
            one here?{" "}
            <Link
              href="/banks"
              className="font-medium text-foreground underline underline-offset-2"
            >
              Browse your banks
            </Link>
            .
          </p>
          <p className="mt-3 text-[12px] text-muted-foreground">
            Required fields are marked with an asterisk (*).
          </p>
          <ol className="mt-6 flex flex-wrap gap-x-6 gap-y-2 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            {[
              ["01", "Details"],
              ["02", "Visibility"],
              ["03", "Tags"],
            ].map(([step, label]) => (
              <li key={step}>
                <span className="text-foreground">{step}</span> {label}
              </li>
            ))}
          </ol>
        </div>

        <section>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void createBank();
            }}
          >
            {!authLoading && !user && (
              <div className="mt-8 flex items-start gap-2 rounded-xl bg-destructive/10 px-4 py-3 text-[13px] text-destructive">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <p>
                  <Link
                    href="/auth/login?next=/new"
                    className="font-semibold underline"
                  >
                    Sign in
                  </Link>{" "}
                  to create and keep your banks.
                </p>
              </div>
            )}

            <div className="border-t border-border py-8">
              <SectionHeading
                number="01 / Details"
                title="The basics"
                description="Start with a name you will recognise later."
              />

              <div className="flex flex-col gap-5">
                <div>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <Label
                      htmlFor="bank-title"
                      className="text-[14px] font-semibold"
                    >
                      Title
                      <span
                        aria-hidden="true"
                        className="ml-0.5 text-destructive"
                      >
                        *
                      </span>
                      <span className="sr-only"> (required)</span>
                    </Label>
                  </div>
                  <Input
                    id="bank-title"
                    name="title"
                    autoFocus
                    autoComplete="off"
                    placeholder="e.g. Biology — Cell Structure"
                    value={bankForm.title}
                    aria-invalid={Boolean(errors.title)}
                    aria-describedby={
                      errors.title ? "bank-title-error" : undefined
                    }
                    onChange={(event) =>
                      handleBankForm("title", event.target.value)
                    }
                    className="h-12 rounded-xl border border-input bg-card px-4 text-[15px] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
                  />
                  <FieldError id="bank-title-error">{errors.title}</FieldError>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <Label className="text-[14px] font-semibold">
                      Description
                      <span
                        aria-hidden="true"
                        className="ml-0.5 text-destructive"
                      >
                        *
                      </span>
                      <span className="sr-only"> (required)</span>
                    </Label>
                  </div>
                  <div className="overflow-hidden rounded-xl border border-input bg-card transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20">
                    <MinimalToolbar
                      editor={descriptionEditor}
                      className="border-b border-border px-4 py-2"
                    />
                    <InputBox
                      defaultContent={bankForm.description}
                      showToolbar={false}
                      updater={(content) =>
                        handleBankForm("description", content)
                      }
                      setEditor={(instance) => setDescriptionEditor(instance)}
                      minHeight={112}
                      maxHeight={240}
                      placeholder="A sentence about what others will find inside."
                      className="px-4 py-3 text-[15px] leading-relaxed"
                    />
                  </div>
                  <FieldError id="bank-description-error">
                    {errors.description}
                  </FieldError>
                </div>
              </div>
            </div>

            <div className="border-t border-border py-8">
              <SectionHeading
                number="02 / Visibility"
                title="Who can see it?"
                description="You can change this later from the bank page."
              />

              <div
                role="radiogroup"
                aria-label="Bank visibility"
                aria-describedby={
                  errors.visibility ? "bank-visibility-error" : undefined
                }
                className="grid gap-1 rounded-xl bg-muted/60 p-1 sm:grid-cols-3"
              >
                {VISIBILITY_OPTIONS.map((option) => {
                  const selected = option.value === bankForm.visibility;
                  const Icon = option.icon;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() =>
                        handleBankForm("visibility", option.value)
                      }
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-[13px] font-semibold transition-colors",
                        selected
                          ? "bg-card text-foreground shadow-sm"
                          : "text-muted-foreground hover:bg-card/70 hover:text-foreground",
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <Icon className="size-4 shrink-0" />
                        {option.label}
                      </span>
                      {selected ? <Check className="size-3.5 shrink-0" /> : null}
                    </button>
                  );
                })}
              </div>
              <p className="mt-4 flex items-start gap-2 text-[13px] leading-relaxed text-muted-foreground">
                <VisibilityIcon className="mt-0.5 size-4 shrink-0" />
                <span>
                  <span className="font-semibold text-foreground">
                    {selectedVisibility.label}
                  </span>
                  <span className="ml-2 font-mono text-[11px] uppercase tracking-wider">
                    {selectedVisibility.hint}
                  </span>
                  <span className="block">{selectedVisibility.description}</span>
                </span>
              </p>
              <FieldError id="bank-visibility-error">
                {errors.visibility}
              </FieldError>
            </div>

            <div className="border-t border-border py-8">
              <SectionHeading
                number="03 / Tags"
                title="Make it findable"
                description="Tags are optional, but they help you find this bank again."
              />

              <div className="flex items-start gap-2">
                <div className="relative min-w-0 flex-1">
                  <Input
                    id="bank-tag"
                    name="tag"
                    autoComplete="off"
                    role="combobox"
                    aria-expanded={showTagSuggestions}
                    aria-controls={
                      showTagSuggestions ? "tag-suggestions" : undefined
                    }
                    aria-autocomplete="list"
                    aria-activedescendant={
                      activeSuggestion >= 0 && tagSuggestions[activeSuggestion]
                        ? `tag-suggestion-${tagSuggestions[activeSuggestion].id}`
                        : undefined
                    }
                    placeholder="Add a tag or type to search"
                    value={tagInput}
                    aria-invalid={Boolean(errors.tags)}
                    aria-describedby={
                      errors.tags ? "bank-tags-error" : undefined
                    }
                    onFocus={() => setSuggestionsOpen(true)}
                    onBlur={() => {
                      setSuggestionsOpen(false);
                      setActiveSuggestion(-1);
                    }}
                    onChange={(event) => {
                      setTagInput(event.target.value);
                      setSuggestionsOpen(true);
                      setActiveSuggestion(-1);
                      setErrors((current) => ({
                        ...current,
                        tags: undefined,
                      }));
                      setError(null);
                    }}
                    onKeyDown={(event) => {
                      if (
                        event.key === "ArrowDown" &&
                        tagSuggestions.length > 0
                      ) {
                        event.preventDefault();
                        setSuggestionsOpen(true);
                        setActiveSuggestion(
                          (index) => (index + 1) % tagSuggestions.length,
                        );
                        return;
                      }
                      if (
                        event.key === "ArrowUp" &&
                        tagSuggestions.length > 0
                      ) {
                        event.preventDefault();
                        setActiveSuggestion((index) =>
                          index <= 0 ? tagSuggestions.length - 1 : index - 1,
                        );
                        return;
                      }
                      if (event.key === "Escape") {
                        setSuggestionsOpen(false);
                        setActiveSuggestion(-1);
                        return;
                      }
                      if (event.key === "Enter") {
                        event.preventDefault();
                        const active = tagSuggestions[activeSuggestion];
                        if (activeSuggestion >= 0 && active)
                          addTagByName(active.name);
                        else addTag();
                        setSuggestionsOpen(false);
                        setActiveSuggestion(-1);
                      }
                    }}
                    className="h-11 w-full rounded-xl border border-input bg-card px-4 text-[14px] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
                  />

                  {showTagSuggestions && (
                    <div
                      id="tag-suggestions"
                      role="listbox"
                      aria-label="Tag suggestions"
                      className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-xl border border-border bg-popover shadow-xl"
                    >
                      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                          {tagQuery ? "Matching tags" : "Suggested tags"}
                        </p>
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {tagSuggestions.length || "—"}
                        </span>
                      </div>

                      {tagSuggestions.length > 0 ? (
                        <div className="max-h-52 overflow-y-auto p-1.5">
                          {tagSuggestions.map((tag, index) => (
                            <button
                              key={tag.id}
                              id={`tag-suggestion-${tag.id}`}
                              type="button"
                              role="option"
                              aria-selected={index === activeSuggestion}
                              onMouseDown={(event) => event.preventDefault()}
                              onMouseEnter={() => setActiveSuggestion(index)}
                              onClick={() => addTagByName(tag.name)}
                              className={cn(
                                "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-[13px] transition-colors",
                                index === activeSuggestion
                                  ? "bg-muted"
                                  : "hover:bg-muted",
                              )}
                            >
                              <span className="min-w-0 truncate">{tag.name}</span>
                              <Plus className="size-3.5 shrink-0 text-muted-foreground" />
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p className="px-4 py-3 text-[13px] leading-snug text-muted-foreground">
                          {tagQuery
                            ? typedTagAlreadyAdded
                              ? "Already added."
                              : `No matching tags. Press Enter to add “${tagInput.trim()}”.`
                            : "All available tags have been added."}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <Button
                  type="button"
                  variant="outline"
                  onClick={addTag}
                  className="h-11 rounded-xl border border-border bg-card px-4 text-[13px] font-semibold"
                >
                  Add tag
                </Button>
              </div>

              {bankForm.tags.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
                  {bankForm.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-[13px] font-medium"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        aria-label={`Remove tag ${tag}`}
                        className="rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-background hover:text-destructive"
                      >
                        <X className="size-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <FieldError id="bank-tags-error">{errors.tags}</FieldError>
            </div>

            <div className="mt-2 border-t border-border pt-6">
              {error && (
                <div
                  role="alert"
                  className="mb-3 flex items-start gap-2 rounded-xl bg-destructive/10 px-4 py-3 text-[13px] text-destructive"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[12px] leading-snug text-muted-foreground">
                  Saved on this device. You can publish later.
                </p>
                <Button
                  type="submit"
                  size="lg"
                  disabled={submitDisabled}
                  className="h-11 w-full rounded-xl px-6 text-[14px] font-semibold sm:w-auto"
                >
                  {submitLabel}
                  {busy ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <ArrowRight className="size-4" />
                  )}
                </Button>
              </div>
            </div>
          </form>
        </section>
      </div>
    </AppShell>
  );
}
