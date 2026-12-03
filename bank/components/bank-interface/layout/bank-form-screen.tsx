"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Plus, X } from "lucide-react";
import { toast } from "sonner";
import type { Editor } from "@tiptap/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import FullScreenOverlay from "@/components/design/full-screen-overlay";
import type Bank from "@/bank/schema/bank";
import type { Visibility } from "@/bank/schema/constant";
import type { TagRef } from "@/tag/schema/tag";
import { tagRefFromName } from "@/tag/schema/tag";
import { useTags } from "@/tag/hooks/use-tags";
import { useBank } from "@/bank/provider/bank-provider";
import { useAuth } from "@/user/provider/user-provider";
import InputBox from "@/editor/advanced-input";
import MinimalToolbar from "@/editor/add-ons/minimal-toolbar";
import { htmlToText } from "@/bank/helpers/exports";
import { cn, timeAgo } from "@/lib/utils";

const VISIBILITY_OPTIONS: {
  value: Visibility;
  label: string;
  description: string;
}[] = [
  {
    value: "private",
    label: "Private",
    description: "Only you. Default.",
  },
  {
    value: "unlisted",
    label: "Anyone with the link",
    description: "Not listed in Browse. Anyone with the link can open it.",
  },
  {
    value: "public",
    label: "Public",
    description: "Listed in Browse. Anyone can find and get it.",
  },
];

type BankFormState = {
  title: string;
  description: string;
  visibility: Visibility;
  tags: TagRef[];
};

function SettingsSectionHeading({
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

/**
 * Bank settings as an open canvas: numbered sections, hairline dividers and
 * one primary action. The same metadata form is used for creation contexts,
 * but this build reaches it only from an existing bank.
 */
export default function BankFormScreen({
  children,
  oldBank,
  open,
  onOpenChange,
  onSaved,
  onReset,
}: {
  /** Optional trigger. Rendered as-is; click it to open the form. */
  children?: React.ReactNode;
  /** Bank being edited. Bank creation is not available in this build. */
  oldBank: Bank | null;
  /** Controlled open state. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Called with the saved bank once it is persisted. */
  onSaved?: (bank: Bank) => void;
  /** Called after a fresh copy was downloaded from the server. */
  onReset?: (bank: Bank) => void;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = open ?? internalOpen;
  const router = useRouter();
  const { user } = useAuth();
  const {
    setBank,
    resetFromServer,
    draftSaving,
    isOwner,
    removeLocalBank,
    deleteBank,
    removingLocal,
    deleting,
  } = useBank();

  const setOpen = (next: boolean) => {
    if (open === undefined) setInternalOpen(next);
    onOpenChange?.(next);
  };

  const save = async (form: BankFormState) => {
    if (!form.title.trim()) {
      toast.error("Title cannot be empty");
      return;
    }
    if (!htmlToText(form.description)) {
      toast.error("Description cannot be empty");
      return;
    }
    if (!oldBank) {
      toast.info("Creating new banks isn't available in this build yet.", {
        description: "Banks are currently managed from the dashboard.",
      });
      return;
    }
    if (!user) {
      toast.error("You need to be signed in");
      return;
    }

    const candidate = oldBank.patch({
      title: form.title.trim(),
      description: form.description,
      visibility: form.visibility,
      tags: form.tags,
    });

    // The provider mirrors every unpublished edit to Dexie automatically.
    setBank(candidate);
    setOpen(false);
    onSaved?.(candidate);
    toast.success("Bank settings saved to this device", {
      description: "Publish the bank when you want to share these changes.",
    });
  };

  const revert = async () => {
    if (!oldBank) return;

    const fresh = await resetFromServer();
    if (!fresh) {
      toast.error("Could not download the saved version");
      return;
    }

    setOpen(false);
    onReset?.(fresh);
    toast.success("Reverted to the published version");
  };

  const leaveBank = () => {
    setOpen(false);
    router.replace("/banks");
  };

  return (
    <>
      {children ? (
        <span
          onClick={(event) => {
            event.stopPropagation();
            setOpen(true);
          }}
          className="contents"
        >
          {children}
        </span>
      ) : null}

      <FullScreenOverlay
        open={isOpen}
        onOpenChange={setOpen}
        label={oldBank ? "Bank settings" : "New bank"}
      >
        {/* Remounts on every open so the form always starts from the bank's
            current values instead of the last edited state. */}
        <BankFormBody
          key={oldBank?.id ?? "new"}
          oldBank={oldBank}
          saving={draftSaving}
          canRevert={Boolean(oldBank?.isModified)}
          onCancel={() => setOpen(false)}
          onSubmit={save}
          onRevert={revert}
          canDelete={isOwner}
          removingLocal={removingLocal}
          deleting={deleting}
          onRemoveLocal={removeLocalBank}
          onDelete={deleteBank}
          onDone={leaveBank}
        />
      </FullScreenOverlay>
    </>
  );
}

function BankFormBody({
  oldBank,
  saving,
  canRevert,
  canDelete,
  removingLocal,
  deleting,
  onCancel,
  onSubmit,
  onRevert,
  onRemoveLocal,
  onDelete,
  onDone,
}: {
  oldBank: Bank | null;
  saving: boolean;
  canRevert: boolean;
  canDelete: boolean;
  removingLocal: boolean;
  deleting: boolean;
  onCancel: () => void;
  onSubmit: (form: BankFormState) => void | Promise<void>;
  onRevert: () => void;
  onRemoveLocal: () => Promise<boolean>;
  onDelete: () => Promise<boolean>;
  onDone: () => void;
}) {
  const [bankForm, setBankForm] = useState<BankFormState>(() => ({
    title: oldBank?.title || "",
    description: oldBank?.description || "",
    visibility: oldBank?.visibility || "private",
    tags: oldBank ? [...oldBank.tags] : [],
  }));
  const [editor, setEditor] = useState<Editor | null>(null);
  const [tagInput, setTagInput] = useState("");
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);
  const { tags: availableTags } = useTags();

  const update = (patch: Partial<BankFormState>) =>
    setBankForm((previous) => ({ ...previous, ...patch }));

  const tagQuery = tagInput.trim().toLowerCase();
  const tagSuggestions = availableTags
    .filter(
      (tag) =>
        !bankForm.tags.some(
          (added) => added.name.toLowerCase() === tag.name.toLowerCase(),
        ),
    )
    .filter((tag) => !tagQuery || tag.name.toLowerCase().includes(tagQuery))
    .slice(0, 5);
  const showTagSuggestions = suggestionsOpen && availableTags.length > 0;
  const typedTagAlreadyAdded = bankForm.tags.some(
    (added) => added.name.toLowerCase() === tagInput.trim().toLowerCase(),
  );

  const tagRefForName = (name: string): TagRef => {
    const trimmed = name.trim();
    const known = availableTags.find(
      (tag) => tag.name.toLowerCase() === trimmed.toLowerCase(),
    );
    return known ? { ...known } : tagRefFromName(trimmed);
  };

  const addTagByName = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;

    setSuggestionsOpen(false);
    setActiveSuggestion(-1);

    const isDuplicate = bankForm.tags.some(
      (added) => added.name.toLowerCase() === trimmed.toLowerCase(),
    );
    if (!isDuplicate) update({ tags: [...bankForm.tags, tagRefForName(trimmed)] });
  };

  const addTag = () => {
    addTagByName(tagInput);
    setTagInput("");
  };

  const removeTag = (tagToRemove: TagRef) =>
    update({ tags: bankForm.tags.filter((tag) => tag.id !== tagToRemove.id) });

  const submitForm = () => {
    const pending = tagInput.trim();
    const tags =
      pending && !typedTagAlreadyAdded
        ? [...bankForm.tags, tagRefForName(pending)]
        : bankForm.tags;
    void onSubmit({ ...bankForm, tags });
  };

  const selectedVisibility =
    VISIBILITY_OPTIONS.find((option) => option.value === bankForm.visibility) ??
    VISIBILITY_OPTIONS[0];

  return (
    <>
      <header className="flex shrink-0 items-start justify-between gap-3 px-4 py-3 sm:px-5 md:px-6 lg:px-8 xl:px-10">
        <div className="min-w-0">
          <h2 className="text-[20px] font-semibold leading-7 tracking-tight">
            {oldBank ? "Bank settings" : "New bank"}
          </h2>
          {oldBank && (
            <p className="mt-0.5 truncate font-mono text-[12px] text-muted-foreground">
              {oldBank.title} · {oldBank.questionCount} Q · v{oldBank.revision}
              {oldBank.isModified
                ? " · Unpublished changes"
                : ` · Published ${timeAgo(oldBank.updatedAt)}`}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="-mr-2 flex min-h-11 shrink-0 items-center px-2 text-[15px] text-foreground"
        >
          Cancel
        </button>
      </header>

      <form
        id="bank-form"
        onSubmit={(event) => {
          event.preventDefault();
          submitForm();
        }}
        className="scrollbar-none min-h-0 flex-1 overflow-y-auto px-4 pt-6 pb-8 sm:px-5 md:px-6 lg:px-8 xl:px-10"
      >
        <div className="mx-auto flex w-full max-w-3xl flex-col">
          <section className="border-t border-border py-8">
            <SettingsSectionHeading
              number="01 / Details"
              title="The basics"
              description="A name and description you’ll recognise later."
            />

            <div className="flex flex-col gap-5">
              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label htmlFor="bank-title" className="text-[14px] font-semibold">
                    Title
                    <span aria-hidden="true" className="ml-0.5 text-destructive">
                      *
                    </span>
                    <span className="sr-only"> (required)</span>
                  </label>
                  <span className="text-[13px] text-muted-foreground">
                    {bankForm.title.length}/80
                  </span>
                </div>
                <Input
                  id="bank-title"
                  maxLength={80}
                  autoFocus
                  className="h-12 rounded-xl border border-input bg-card px-4 text-[15px] transition-colors focus-visible:border-foreground/60 focus-visible:outline-none"
                  placeholder="Biochemistry — Enzyme Kinetics"
                  value={bankForm.title}
                  onChange={(event) => update({ title: event.target.value })}
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label className="text-[14px] font-semibold">
                    Description
                    <span aria-hidden="true" className="ml-0.5 text-destructive">
                      *
                    </span>
                    <span className="sr-only"> (required)</span>
                  </label>
                </div>
                <div className="overflow-hidden rounded-xl border border-input bg-card transition-colors focus-within:border-foreground/60">
                  <MinimalToolbar
                    editor={editor}
                    className="border-b border-border px-3 py-2"
                  />
                  <InputBox
                    defaultContent={bankForm.description}
                    showToolbar={false}
                    updater={(content) => update({ description: content })}
                    autoFocus={false}
                    setEditor={(instance) => setEditor(instance)}
                    minHeight={110}
                    maxHeight={160}
                    placeholder="What does this bank cover?"
                    className="min-h-[110px] max-h-[160px] px-4 py-3 text-[15px] leading-[1.5]"
                  />
                </div>
              </div>
            </div>
          </section>

          <section className="border-t border-border py-8">
            <SettingsSectionHeading
              number="02 / Visibility"
              title="Who can see it?"
              description="You can change this later from the bank page."
            />

            <fieldset>
              <legend className="sr-only">Visibility</legend>
              <div
                role="radiogroup"
                aria-label="Bank visibility"
                className="grid gap-1 rounded-xl bg-muted/60 p-1 sm:grid-cols-3"
              >
                {VISIBILITY_OPTIONS.map((option) => {
                  const selected = option.value === bankForm.visibility;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => update({ visibility: option.value })}
                      className={cn(
                        "flex min-h-10 items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-[13px] font-semibold transition-colors",
                        selected
                          ? "bg-card text-foreground shadow-sm"
                          : "text-muted-foreground hover:bg-card/70 hover:text-foreground",
                      )}
                    >
                      {option.label}
                      {selected && <Check className="size-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
              <p className="mt-4 text-[13px] leading-relaxed text-muted-foreground">
                <span className="font-semibold text-foreground">
                  {selectedVisibility.label}
                </span>
                <span className="block">{selectedVisibility.description}</span>
              </p>
            </fieldset>
          </section>

          <section className="border-t border-border py-8">
            <SettingsSectionHeading
              number="03 / Tags"
              title="Make it findable"
              description="Tags are optional, but they help you find this bank again."
            />

            <div className="flex items-start gap-2">
              <div className="relative min-w-0 flex-1">
                <Input
                  id="bank-tag"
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
                  // Let Escape close the suggestions before the overlay itself.
                  data-overlay-focus-exempt={showTagSuggestions ? "" : undefined}
                  onFocus={() => setSuggestionsOpen(true)}
                  onBlur={() => {
                    setSuggestionsOpen(false);
                    setActiveSuggestion(-1);
                  }}
                  onChange={(event) => {
                    setTagInput(event.target.value);
                    setSuggestionsOpen(true);
                    setActiveSuggestion(-1);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "ArrowDown" && tagSuggestions.length > 0) {
                      event.preventDefault();
                      setSuggestionsOpen(true);
                      setActiveSuggestion((index) =>
                        (index + 1) % tagSuggestions.length,
                      );
                      return;
                    }
                    if (event.key === "ArrowUp" && tagSuggestions.length > 0) {
                      event.preventDefault();
                      setSuggestionsOpen(true);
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
                      if (activeSuggestion >= 0 && active) addTagByName(active.name);
                      else addTag();
                      setSuggestionsOpen(false);
                      setActiveSuggestion(-1);
                    }
                  }}
                  className="h-11 w-full rounded-xl border border-input bg-card px-4 text-[15px] transition-colors focus-visible:border-foreground/60 focus-visible:outline-none"
                />

                {showTagSuggestions && (
                  <div
                    id="tag-suggestions"
                    role="listbox"
                    aria-label="Tag suggestions"
                    className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-xl border border-border bg-popover p-1 shadow-lg"
                  >
                    <div className="flex items-center justify-between gap-3 border-b border-border px-3 py-2">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                        {tagQuery ? "Matching tags" : "Suggested tags"}
                      </p>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {tagSuggestions.length || "—"}
                      </span>
                    </div>

                    {tagSuggestions.length > 0 ? (
                      <div className="max-h-[208px] overflow-y-auto p-1">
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
                              "flex w-full items-center justify-between gap-2 rounded-lg px-2 py-2 text-left text-[13px] transition-colors",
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
                      <p className="px-3 py-3 text-[13px] leading-snug text-muted-foreground">
                        {tagQuery
                          ? typedTagAlreadyAdded
                            ? "Already added."
                            : `No matching tags. Press Enter to add “${tagInput.trim()}”.`
                          : "No tags available. Type a name to add one."}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={addTag}
                className="h-11 shrink-0 rounded-xl border border-border bg-background px-4 text-[13px] font-semibold transition-colors hover:bg-muted"
              >
                Add tag
              </Button>
            </div>

            {bankForm.tags.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
                {bankForm.tags.map((tag) => (
                  <span
                    key={tag.id}
                    className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-[13px] font-medium"
                  >
                    {tag.name}
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      aria-label={`Remove tag ${tag.name}`}
                      className="rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-background hover:text-destructive"
                    >
                      <X className="size-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </section>

          {oldBank && canRevert && (
            <RevertZone reverting={saving} onRevert={onRevert} />
          )}

          {oldBank && (
            <DangerZone
              title={oldBank.title}
              visibility={oldBank.visibility}
              questionCount={oldBank.questionCount}
              canDelete={canDelete}
              removingLocal={removingLocal}
              deleting={deleting}
              onRemoveLocal={onRemoveLocal}
              onDelete={onDelete}
              onDone={onDone}
            />
          )}
        </div>
      </form>

      <footer className="shrink-0 border-t border-border bg-background px-4 py-3 sm:px-5 md:px-6 lg:px-8 xl:px-10">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[12px] leading-snug text-muted-foreground">
            Saved on this device. Publish when you want to share these changes.
          </p>
          <Button
            type="submit"
            form="bank-form"
            disabled={saving}
            className="h-11 w-full rounded-xl px-6 text-[14px] font-semibold sm:w-auto"
          >
            {saving ? "Saving…" : oldBank ? "Save settings" : "Create bank"}
          </Button>
        </div>
      </footer>
    </>
  );
}

function SettingsActionRow({
  title,
  description,
  action,
  onAction,
  hint,
  tone = "default",
  disabled = false,
}: {
  title: string;
  description: string;
  action?: string;
  onAction?: () => void;
  hint?: string;
  tone?: "default" | "destructive";
  disabled?: boolean;
}) {
  const destructive = tone === "destructive";

  return (
    <div className="flex flex-col gap-3 border-t border-border py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h3 className="text-[14px] font-semibold">{title}</h3>
        <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {hint && (
          <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            {hint}
          </span>
        )}
        {action && (
          <button
            type="button"
            onClick={onAction}
            disabled={disabled}
            className={cn(
              "min-h-9 rounded-lg px-2 text-[13px] font-medium transition-colors disabled:opacity-50",
              destructive
                ? "text-destructive hover:bg-muted"
                : "text-foreground hover:bg-muted",
            )}
          >
            {action}
          </button>
        )}
      </div>
    </div>
  );
}

/** Discard unpushed edits and restore the last server copy. */
function RevertZone({
  reverting,
  onRevert,
}: {
  reverting: boolean;
  onRevert: () => void;
}) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <SettingsActionRow
        title="Local changes"
        description="Restore this bank to its published version. The local draft will be removed."
        action="Revert changes"
        onAction={() => setConfirming(true)}
      />
    );
  }

  return (
    <div className="border-t border-border py-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h3 className="text-[14px] font-semibold">Discard local changes?</h3>
          <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
            Everything changed since the last publish will be replaced by the
            stored copy. This cannot be undone.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setConfirming(false)}
            disabled={reverting}
            className="min-h-9 rounded-lg px-2 text-[13px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
          >
            Keep changes
          </button>
          <button
            type="button"
            onClick={onRevert}
            disabled={reverting}
            className="min-h-9 rounded-lg px-2 text-[13px] font-semibold text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
          >
            {reverting ? "Reverting…" : "Revert"}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Destructive actions live at the bottom, as quiet red divider rows. */
function DangerZone({
  title,
  visibility,
  questionCount,
  canDelete,
  removingLocal,
  deleting,
  onRemoveLocal,
  onDelete,
  onDone,
}: {
  title: string;
  visibility: Visibility;
  questionCount: number;
  canDelete: boolean;
  removingLocal: boolean;
  deleting: boolean;
  onRemoveLocal: () => Promise<boolean>;
  onDelete: () => Promise<boolean>;
  onDone: () => void;
}) {
  const [confirming, setConfirming] = useState<"remove" | "delete" | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  const recoveryHint = canDelete
    ? "The bank stays online. You’ll find it again in Browse under My banks."
    : visibility === "public"
      ? "The published bank stays online and can be found again in Browse."
      : "The published bank stays online at its direct link. It isn’t listed in Browse.";

  const run = async (kind: "remove" | "delete") => {
    setError(null);
    const ok = kind === "remove" ? await onRemoveLocal() : await onDelete();

    if (!ok) {
      setError(
        kind === "remove"
          ? "Could not remove the local copy. Nothing was changed."
          : "Could not finish deleting the bank. Please try again.",
      );
      return;
    }

    toast.success(
      kind === "remove" ? "Removed from this device" : "Bank deleted",
    );
    setConfirming(null);
    onDone();
  };

  if (confirming) {
    const removing = confirming === "remove";
    const busy = removing ? removingLocal : deleting;

    return (
      <div className="border-t border-border py-4">
        <h3 className="text-[14px] font-semibold">
          {removing ? "Remove from this device?" : "Delete bank?"}
        </h3>
        <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
          {removing
            ? `Unpublished changes on this device will be lost. ${recoveryHint}`
            : `Permanently delete “${title}”? This removes the bank, its ${questionCount} ${questionCount === 1 ? "question" : "questions"}, and the local copy. This cannot be undone.`}
        </p>
        {error && (
          <p role="alert" className="mt-2 text-[13px] text-destructive">
            {error}
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setConfirming(null);
              setError(null);
            }}
            disabled={busy}
            className="min-h-9 rounded-lg px-2 text-[13px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void run(confirming)}
            disabled={busy}
            className="min-h-9 rounded-lg px-2 text-[13px] font-semibold text-destructive transition-colors hover:bg-muted disabled:opacity-50"
          >
            {busy
              ? removing
                ? "Removing…"
                : "Deleting…"
              : removing
                ? "Remove"
                : "Delete bank"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-4">
      <div className="pb-1">
        <h3 className="text-[14px] font-semibold">Danger zone</h3>
        <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
          Actions here affect the whole bank.
        </p>
      </div>
      <SettingsActionRow
        tone="destructive"
        title="Remove from this device"
        description="Delete the local draft and cached copy without changing the published bank."
        action="Remove"
        onAction={() => setConfirming("remove")}
        disabled={removingLocal || deleting}
      />
      {canDelete && (
        <SettingsActionRow
          tone="destructive"
          title="Delete bank"
          description="Permanently remove this bank, its questions, and the local copy."
          action="Delete"
          onAction={() => setConfirming("delete")}
          disabled={removingLocal || deleting}
        />
      )}
    </div>
  );
}
