import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchAll } from "@/lib/fetch-all";
import Bank from "@/bank/schema/bank";
import {
  BANK_DRAFT_SCHEMA_VERSION,
  bankFromDraftSnapshot,
  toBankDraftSnapshot,
} from "@/bank/schema/bank-draft";
import {
  hydrateRoot,
  isFolderDto,
  isChoiceDto,
  isNumericDto,
  isQuestionDto,
  isShortAnswerDto,
  isTrueFalseDto,
  toBankNodeDtos,
  type BankNodeDto,
} from "@/bank/schema/node-dto";
import type {
  LocalBankDraft,
  LocalChoiceQuestion,
  LocalFolder,
  LocalNumericQuestion,
  LocalQuestion,
  LocalShortAnswerQuestion,
  LocalTag,
  LocalTrueFalseQuestion,
  ThetaDatabase,
} from "@/lib/dexie/db";
import type { Database, Json } from "@/lib/supabase/database.types";
import type {
  BankNodeRow,
  BankRow,
  BankTagRow,
  ChoiceQuestionRow,
  FolderRow,
  NumericQuestionRow,
  QuestionRow,
  ShortAnswerQuestionRow,
  TagRow,
  TrueFalseQuestionRow,
} from "@/lib/supabase/types";
import { toTagRef, type TagRef } from "@/tag/schema/tag";
import User from "@/user/schema/user";

type Supabase = SupabaseClient<Database>;

/** Chunk size for `.in(...)` lists; large banks (4k+ nodes) need batching. */
const CHUNK_SIZE = 500;

/** All rows needed to rebuild one bank, from either Supabase or Dexie. */
interface BankRows {
  bank: BankRow;
  nodes: BankNodeRow[];
  folders: FolderRow[];
  questions: QuestionRow[];
  choiceQuestions: ChoiceQuestionRow[];
  trueFalseQuestions: TrueFalseQuestionRow[];
  shortAnswerQuestions: ShortAnswerQuestionRow[];
  numericQuestions: NumericQuestionRow[];
  tags: TagRow[];
  bankTags: BankTagRow[];
}

export interface LoadedBank {
  bank: Bank | null;
  source: "draft" | "cache" | "server";
  draftSavedAt: string | null;
}

/** Compact view of a bank stored locally, from a draft or the synced cache. */
export interface LocalBankSummary {
  id: string;
  title: string;
  description: string;
  visibility: Bank["visibility"];
  tagNames: string[];
  questionCount: number;
  revision: number;
  source: "draft" | "cache";
  updatedAt: string;
  draftSavedAt?: string;
}

/** A user an author can grant a share to, as returned by find_users. */
export interface ShareUser {
  id: string;
  username: string;
}

/** A bank the viewer can read because its author shared it with them. */
export interface SharedBankSummary {
  id: string;
  title: string;
  description: string;
  visibility: Bank["visibility"];
  authorId: string;
  updatedAt: string;
}

/** Bank metadata without nodes, for lazy-loading the bank shell. */
export interface BankMeta {
  bank: BankRow;
  tags: TagRow[];
  bankTags: BankTagRow[];
}

/** One folder level item as returned by lazy folder listing. */
export type FolderChild =
  | {
      kind: "folder";
      node: BankNodeRow;
      folder: FolderRow;
    }
  | {
      kind: "question";
      node: BankNodeRow;
      question: QuestionRow;
      choice: ChoiceQuestionRow | null;
      trueFalse: TrueFalseQuestionRow | null;
      shortAnswer: ShortAnswerQuestionRow | null;
      numeric: NumericQuestionRow | null;
    };

export interface FolderChildrenPage {
  items: FolderChild[];
  /** Opaque cursor for the next page, or null when there are no more items. */
  nextCursor: string | null;
}

/** Ancestor path item for breadcrumb resolution (root -> ... -> node). */
export interface BankNodePathItem {
  id: string;
  parent_id: string | null;
  rank: string;
  kind: BankNodeRow["kind"];
  folder_title: string | null;
}

export interface BankQuestionSearchResult {
  node: BankNodeRow;
  question: QuestionRow;
}

/**
 * The bank row owns the author identity, not the viewer. When the viewer is
 * not the author (or is signed out), RLS may hide their profile, so we use the
 * author id from the bank row with a display-name fallback.
 */
function authorForBank(rows: BankRows, viewer: User | null): User {
  if (viewer?.id === rows.bank.author_id) return viewer;
  return new User({
    id: rows.bank.author_id,
    email: "",
    username: "theta user",
  });
}

/** Only the author keeps a local cache. Viewers always read from the server. */
function canUseCachedBankRow(_bank: BankRow, viewer: User | null): boolean {
  // Any logged-in viewer can use a locally cached/downloaded bank.
  // (Explicit save is the only way non-author banks get cached now.)
  return Boolean(viewer);
}

function canUseCachedBank(rows: BankRows, viewer: User | null): boolean {
  return canUseCachedBankRow(rows.bank, viewer);
}

function toBank(rows: BankRows, viewer: User | null): Bank {
  return new Bank({
    id: rows.bank.id,
    title: rows.bank.title,
    description: rows.bank.description,
    tags: rows.tags.map(toTagRef),
    visibility: rows.bank.visibility,
    revision: rows.bank.revision,
    isModified: false,
    author: authorForBank(rows, viewer),
    nodes: hydrateRoot({
      bankNodes: rows.nodes,
      folders: rows.folders,
      questions: rows.questions,
      choiceQuestions: rows.choiceQuestions,
      trueFalseQuestions: rows.trueFalseQuestions,
      shortAnswerQuestions: rows.shortAnswerQuestions,
      numericQuestions: rows.numericQuestions,
    }),
    createdAt: new Date(rows.bank.created_at),
    updatedAt: new Date(rows.bank.updated_at),
  });
}

/** Flat DTOs -> the row shapes written to Dexie on publish. */
function dtoRows(bankId: string, dtos: BankNodeDto[]) {
  return {
    nodes: dtos.map((dto) => ({
      id: dto.id,
      bank_id: bankId,
      parent_id: dto.parent_id,
      rank: dto.rank,
      kind: dto.kind,
      created_at: dto.created_at,
      updated_at: dto.updated_at,
    })),
    folders: dtos.filter(isFolderDto).map((dto) => ({
      node_id: dto.id,
      title: dto.folder_title,
    })),
    questions: dtos.filter(isQuestionDto).map((dto) => ({
      node_id: dto.id,
      type: dto.question_type,
      body: dto.body,
      explanation: dto.explanation,
    })),
    choiceQuestions: dtos.filter(isChoiceDto).map((dto) => ({
      question_id: dto.id,
      options: dto.options,
      correct_indices: dto.correct_indices,
      selection_mode: dto.selection_mode,
    })),
    trueFalseQuestions: dtos.filter(isTrueFalseDto).map((dto) => ({
      question_id: dto.id,
      is_true: dto.is_true,
    })),
    shortAnswerQuestions: dtos.filter(isShortAnswerDto).map((dto) => ({
      question_id: dto.id,
      acceptable_answers: dto.acceptable_answers,
    })),
    numericQuestions: dtos.filter(isNumericDto).map((dto) => ({
      question_id: dto.id,
      correct_value: dto.correct_value,
      tolerance: dto.tolerance,
    })),
  };
}

export function createBankRepository(supabase: Supabase, db: ThetaDatabase) {
  /** Resolve TagRefs to canonical rows, inserting only new slugs. */
  async function resolveTags(tags: TagRef[]): Promise<TagRow[]> {
    if (tags.length === 0) return [];

    const slugs = tags.map((tag) => tag.slug);

    const { data: existing, error: selectError } = await supabase
      .schema("qbase")
      .from("tags")
      .select("*")
      .in("slug", slugs);

    if (selectError) throw selectError;

    const bySlug = new Map((existing ?? []).map((row) => [row.slug, row]));
    const missing = tags.filter((tag) => !bySlug.has(tag.slug));

    if (missing.length > 0) {
      const { data: inserted, error: insertError } = await supabase
        .schema("qbase")
        .from("tags")
        .insert(
          missing.map((tag) => ({
            id: tag.id,
            name: tag.name,
            slug: tag.slug,
          })),
        )
        .select("*");

      if (insertError) throw insertError;
      for (const row of inserted ?? []) bySlug.set(row.slug, row);
    }

    // Unique by slug, matching the unique constraint on qbase.tags.slug.
    return [...new Set(slugs)]
      .map((slug) => bySlug.get(slug))
      .filter((row): row is TagRow => Boolean(row));
  }

  /** Fetch a full bank row set from Supabase. */
  async function fetchInChunks<T>(
    ids: string[],
    query: (
      slice: string[],
    ) => PromiseLike<{ data: T[] | null; error: unknown }>,
  ): Promise<T[]> {
    if (ids.length === 0) return [];
    const out: T[] = [];
    for (let i = 0; i < ids.length; i += CHUNK_SIZE) {
      const slice = ids.slice(i, i + CHUNK_SIZE);
      const result = await query(slice);
      if (result.error) throw result.error;
      out.push(...(result.data ?? []));
    }
    return out;
  }

  async function fetchRows(bankId: string): Promise<BankRows | null> {
    const { data: bank, error: bankError } = await supabase
      .schema("qbase")
      .from("banks")
      .select("*")
      .eq("id", bankId)
      .maybeSingle();

    if (bankError) throw bankError;
    if (!bank) return null;

    const nodes = await fetchAll<BankNodeRow>((from, to) =>
      supabase
        .schema("qbase")
        .from("bank_nodes")
        .select("*")
        .eq("bank_id", bankId)
        .order("id")
        .range(from, to),
    );

    const nodeIds = nodes.map((node) => node.id);

    // Banks can be large (4k+ nodes). PostgREST `.in(...)` puts ids in the URL,
    // so chunk `.in()` lists and merge results instead of one huge request.
    // An empty id list makes PostgREST emit `= ANY('{}')`, i.e. no rows.
    const [
      folders,
      questions,
      choiceQuestions,
      trueFalseQuestions,
      shortAnswerQuestions,
      numericQuestions,
      bankTagsRes,
    ] = await Promise.all([
      fetchInChunks<FolderRow>(nodeIds, (ids) =>
        supabase.schema("qbase").from("folders").select("*").in("node_id", ids),
      ),
      fetchInChunks<QuestionRow>(nodeIds, (ids) =>
        supabase
          .schema("qbase")
          .from("questions")
          .select("*")
          .in("node_id", ids),
      ),
      fetchInChunks<ChoiceQuestionRow>(nodeIds, (ids) =>
        supabase
          .schema("qbase")
          .from("choice_questions")
          .select("*")
          .in("question_id", ids),
      ),
      fetchInChunks<TrueFalseQuestionRow>(nodeIds, (ids) =>
        supabase
          .schema("qbase")
          .from("true_false_questions")
          .select("*")
          .in("question_id", ids),
      ),
      fetchInChunks<ShortAnswerQuestionRow>(nodeIds, (ids) =>
        supabase
          .schema("qbase")
          .from("short_answer_questions")
          .select("*")
          .in("question_id", ids),
      ),
      fetchInChunks<NumericQuestionRow>(nodeIds, (ids) =>
        supabase
          .schema("qbase")
          .from("numeric_questions")
          .select("*")
          .in("question_id", ids),
      ),
      supabase
        .schema("qbase")
        .from("bank_tags")
        .select("*")
        .eq("bank_id", bankId),
    ]);

    if (bankTagsRes.error) throw bankTagsRes.error;

    const bankTags = bankTagsRes.data ?? [];
    const tagIds = bankTags.map((row) => row.tag_id);
    const tags = await fetchInChunks<TagRow>(tagIds, (ids) =>
      supabase.schema("qbase").from("tags").select("*").in("id", ids),
    );

    return {
      bank,
      nodes: nodes ?? [],
      folders,
      questions,
      choiceQuestions,
      trueFalseQuestions,
      shortAnswerQuestions,
      numericQuestions,
      bankTags,
      tags,
    };
  }

  /** Read a full bank row set from the Dexie cache. */
  async function readRows(bankId: string): Promise<BankRows | null> {
    const bank = await db.banks.get(bankId);
    if (!bank) return null;

    const nodes = await db.nodes.where("bank_id").equals(bankId).toArray();
    const nodeIds = nodes.map((node) => node.id);

    const [
      folders,
      questions,
      choiceQuestions,
      trueFalseQuestions,
      shortAnswerQuestions,
      numericQuestions,
      bankTags,
    ] = await Promise.all([
      db.folders.bulkGet(nodeIds),
      db.questions.bulkGet(nodeIds),
      db.choiceQuestions.bulkGet(nodeIds),
      db.trueFalseQuestions.bulkGet(nodeIds),
      db.shortAnswerQuestions.bulkGet(nodeIds),
      db.numericQuestions.bulkGet(nodeIds),
      db.bankTags.where("bank_id").equals(bankId).toArray(),
    ]);

    const tags = await db.tags.bulkGet(bankTags.map((row) => row.tag_id));

    return {
      bank,
      nodes,
      folders: folders.filter((row): row is LocalFolder => Boolean(row)),
      questions: questions.filter((row): row is LocalQuestion => Boolean(row)),
      choiceQuestions: choiceQuestions.filter(
        (row): row is LocalChoiceQuestion => Boolean(row),
      ),
      trueFalseQuestions: trueFalseQuestions.filter(
        (row): row is LocalTrueFalseQuestion => Boolean(row),
      ),
      shortAnswerQuestions: shortAnswerQuestions.filter(
        (row): row is LocalShortAnswerQuestion => Boolean(row),
      ),
      numericQuestions: numericQuestions.filter(
        (row): row is LocalNumericQuestion => Boolean(row),
      ),
      bankTags,
      tags: tags.filter((row): row is LocalTag => Boolean(row)),
    };
  }

  async function readDraft(
    bankId: string,
    viewer: User | null,
  ): Promise<LocalBankDraft | null> {
    if (!viewer) return null;

    const draft = await db.drafts.get(bankId);
    if (!draft) return null;
    if (draft.owner_id !== viewer.id) return null;
    if (draft.snapshot.authorId !== viewer.id) return null;
    return draft;
  }

  /** Replace all cached rows for a bank in one transaction. */
  async function cacheRows(
    rows: BankRows,
    syncedAt: string,
    clearDraft = false,
  ): Promise<void> {
    await db.transaction(
      "rw",
      [
        db.banks,
        db.nodes,
        db.folders,
        db.questions,
        db.choiceQuestions,
        db.trueFalseQuestions,

        db.shortAnswerQuestions,
        db.numericQuestions,
        db.tags,
        db.bankTags,
        db.drafts,
      ],
      async () => {
        const staleIds = (await db.nodes
          .where("bank_id")
          .equals(rows.bank.id)
          .primaryKeys()) as string[];

        await db.banks.put({
          ...rows.bank,
          _syncedAt: syncedAt,
          _dirty: false,
        });
        await db.tags.bulkPut(
          rows.tags.map((tag) => ({
            ...tag,
            _syncedAt: syncedAt,
            _dirty: false,
          })),
        );
        await db.bankTags.where("bank_id").equals(rows.bank.id).delete();
        await db.bankTags.bulkPut(
          rows.bankTags.map((link) => ({
            ...link,
            _syncedAt: syncedAt,
            _dirty: false,
          })),
        );

        await db.nodes.where("bank_id").equals(rows.bank.id).delete();
        await db.folders.bulkDelete(staleIds);
        await db.questions.bulkDelete(staleIds);
        await db.choiceQuestions.bulkDelete(staleIds);
        await db.trueFalseQuestions.bulkDelete(staleIds);
        await db.choiceQuestions.bulkDelete(staleIds);
        await db.shortAnswerQuestions.bulkDelete(staleIds);
        await db.numericQuestions.bulkDelete(staleIds);

        await db.nodes.bulkPut(
          rows.nodes.map((node) => ({
            ...node,
            _syncedAt: syncedAt,
            _dirty: false,
          })),
        );
        await db.folders.bulkPut(
          rows.folders.map((folder) => ({
            ...folder,
            _syncedAt: syncedAt,
            _dirty: false,
          })),
        );
        await db.questions.bulkPut(
          rows.questions.map((question) => ({
            ...question,
            _syncedAt: syncedAt,
            _dirty: false,
          })),
        );
        await db.trueFalseQuestions.bulkPut(
          rows.trueFalseQuestions.map((trueFalse) => ({
            ...trueFalse,
            _syncedAt: syncedAt,
            _dirty: false,
          })),
        );
        await db.choiceQuestions.bulkPut(
          rows.choiceQuestions.map((choice) => ({
            ...choice,
            _syncedAt: syncedAt,
            _dirty: false,
          })),
        );
        await db.shortAnswerQuestions.bulkPut(
          rows.shortAnswerQuestions.map((shortAnswer) => ({
            ...shortAnswer,
            _syncedAt: syncedAt,
            _dirty: false,
          })),
        );
        await db.numericQuestions.bulkPut(
          rows.numericQuestions.map((numeric) => ({
            ...numeric,
            _syncedAt: syncedAt,
            _dirty: false,
          })),
        );

        if (clearDraft) await db.drafts.delete(rows.bank.id);
      },
    );
  }

  /** Remove cached rows for a bank without touching an author's local draft. */
  async function clearCachedBank(bankId: string): Promise<void> {
    await db.transaction(
      "rw",
      [
        db.banks,
        db.nodes,
        db.folders,
        db.questions,
        db.choiceQuestions,
        db.trueFalseQuestions,
        db.shortAnswerQuestions,
        db.numericQuestions,
        db.bankTags,
      ],
      async () => {
        const nodeIds = (await db.nodes
          .where("bank_id")
          .equals(bankId)
          .primaryKeys()) as string[];

        await db.nodes.where("bank_id").equals(bankId).delete();
        await db.folders.bulkDelete(nodeIds);
        await db.questions.bulkDelete(nodeIds);
        await db.choiceQuestions.bulkDelete(nodeIds);
        await db.trueFalseQuestions.bulkDelete(nodeIds);
        await db.shortAnswerQuestions.bulkDelete(nodeIds);
        await db.numericQuestions.bulkDelete(nodeIds);
        await db.bankTags.where("bank_id").equals(bankId).delete();
        await db.banks.delete(bankId);
      },
    );
  }

  /** Remove every device-local row for a bank. Shared tags stay untouched. */
  async function clearLocalBank(bankId: string): Promise<void> {
    await clearCachedBank(bankId);
    await db.drafts.delete(bankId);
  }

  return {
    /**
     * Lists banks available without a network request. Author drafts win over
     * author cache so the library never advertises stale published work.
     */
    async listLocalBanks(viewer: User | null): Promise<LocalBankSummary[]> {
      const [bankRows, drafts, nodes, bankTags, tags] = await Promise.all([
        db.banks.toArray(),
        viewer ? db.drafts.toArray() : Promise.resolve([]),
        db.nodes.toArray(),
        db.bankTags.toArray(),
        db.tags.toArray(),
      ]);

      const tagsById = new Map(tags.map((tag) => [tag.id, tag.name]));
      const tagNamesByBank = new Map<string, string[]>();
      for (const link of bankTags) {
        const name = tagsById.get(link.tag_id);
        if (!name) continue;
        const names = tagNamesByBank.get(link.bank_id) ?? [];
        names.push(name);
        tagNamesByBank.set(link.bank_id, names);
      }

      const questionCountByBank = new Map<string, number>();
      for (const node of nodes) {
        if (node.kind !== "question") continue;
        questionCountByBank.set(
          node.bank_id,
          (questionCountByBank.get(node.bank_id) ?? 0) + 1,
        );
      }

      const summaries = new Map<string, LocalBankSummary>();

      for (const draft of drafts) {
        const snapshot = draft.snapshot;
        if (snapshot.schemaVersion !== BANK_DRAFT_SCHEMA_VERSION) continue;
        if (draft.owner_id !== viewer?.id || snapshot.authorId !== viewer?.id)
          continue;

        summaries.set(snapshot.bankId, {
          id: snapshot.bankId,
          title: snapshot.title,
          description: snapshot.description,
          visibility: snapshot.visibility,
          tagNames: snapshot.tags.map((tag) => tag.name),
          questionCount: snapshot.nodes.filter(isQuestionDto).length,
          revision: snapshot.revision,
          source: "draft",
          updatedAt: draft.saved_at,
          draftSavedAt: draft.saved_at,
        });
      }

      for (const bank of bankRows) {
        if (summaries.has(bank.id) || !canUseCachedBankRow(bank, viewer))
          continue;

        summaries.set(bank.id, {
          id: bank.id,
          title: bank.title,
          description: bank.description,
          visibility: bank.visibility,
          tagNames: tagNamesByBank.get(bank.id) ?? [],
          questionCount: questionCountByBank.get(bank.id) ?? 0,
          revision: bank.revision,
          source: "cache",
          updatedAt: bank.updated_at,
        });
      }

      return [...summaries.values()].sort((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt),
      );
    },

    /**
     * Automatic local-only save. No network call and no debounce; the provider
     * mirrors every unpublished edit here so drafts survive a refresh.
     */
    async saveDraft(bank: Bank): Promise<string> {
      const savedAt = new Date().toISOString();
      await db.drafts.put({
        bank_id: bank.id,
        owner_id: bank.author.id,
        saved_at: savedAt,
        snapshot: toBankDraftSnapshot(bank),
        _syncedAt: savedAt,
        _dirty: true,
      });
      return savedAt;
    },

    async discardDraft(bankId: string): Promise<void> {
      await db.drafts.delete(bankId);
    },

    /** Delete only the device-local draft and cached rows. No network call. */
    async removeLocal(bankId: string): Promise<void> {
      await clearLocalBank(bankId);
    },

    /**
     * Permanently delete the bank on Supabase, then clear its local copy.
     * RLS limits this to the author; cascading foreign keys remove child rows.
     */
    async deleteBank(bankId: string): Promise<void> {
      const { error } = await supabase
        .schema("qbase")
        .from("banks")
        .delete()
        .eq("id", bankId);

      if (error) throw error;
      await clearLocalBank(bankId);
    },

    /**
     * Explicit publish. Supabase is written first, then the Dexie cache and
     * draft cleanup happen only after the RPC succeeds.
     */
    async publish(bank: Bank, tags: TagRef[] = bank.tags): Promise<Bank> {
      const canonicalTags = await resolveTags(tags);
      const dtos = toBankNodeDtos(bank.nodes);

      const { data, error } = await supabase.schema("qbase").rpc("save_bank", {
        p_bank_id: bank.id,
        p_expected_revision: bank.revision,
        p_title: bank.title,
        p_description: bank.description,
        p_visibility: bank.visibility,
        p_tag_ids: canonicalTags.map((tag) => tag.id),
        p_nodes: dtos as unknown as Json,
      });

      if (error) throw error;
      if (!data) throw new Error("save_bank returned no row");

      const syncedAt = new Date().toISOString();
      const rows = dtoRows(bank.id, dtos);

      await cacheRows(
        {
          bank: data,
          ...rows,
          tags: canonicalTags,
          bankTags: canonicalTags.map((tag) => ({
            bank_id: data.id,
            tag_id: tag.id,
            created_at: syncedAt,
          })),
        },
        syncedAt,
        true,
      );

      return new Bank({
        ...bank,
        title: data.title,
        description: data.description,
        visibility: data.visibility,
        tags: canonicalTags,
        revision: data.revision,
        isModified: false,
        createdAt: new Date(data.created_at),
        updatedAt: new Date(data.updated_at),
      });
    },

    /** Dexie-only load (draft first, then author cache). Never hits the network. */
    async loadLocal(bankId: string, viewer: User | null): Promise<LoadedBank> {
      const draft = await readDraft(bankId, viewer);
      if (draft) {
        const bank = bankFromDraftSnapshot(draft.snapshot, viewer);
        if (bank) {
          return { bank, source: "draft", draftSavedAt: draft.saved_at };
        }
      }

      const cached = await readRows(bankId);
      if (cached && canUseCachedBank(cached, viewer)) {
        return {
          bank: toBank(cached, viewer),
          source: "cache",
          draftSavedAt: null,
        };
      }

      return { bank: null, source: "cache", draftSavedAt: null };
    },

    /** Author draft first, then author cache, then Supabase for everyone else. */
    async load(bankId: string, viewer: User | null): Promise<LoadedBank> {
      const draft = await readDraft(bankId, viewer);
      if (draft) {
        const bank = bankFromDraftSnapshot(draft.snapshot, viewer);
        if (bank) {
          return { bank, source: "draft", draftSavedAt: draft.saved_at };
        }
      }

      const cached = await readRows(bankId);
      if (cached && canUseCachedBank(cached, viewer)) {
        return {
          bank: toBank(cached, viewer),
          source: "cache",
          draftSavedAt: null,
        };
      }
      // A viewer must not inherit someone else's cached copy on this device.
      if (cached) await clearCachedBank(bankId);

      const rows = await fetchRows(bankId);
      if (!rows) {
        return { bank: null, source: "server", draftSavedAt: null };
      }

      if (viewer && rows.bank.author_id === viewer.id) {
        await cacheRows(rows, new Date().toISOString());
      }
      return {
        bank: toBank(rows, viewer),
        source: "server",
        draftSavedAt: null,
      };
    },

    /** Always fetch from Supabase; only the author keeps a local cache. */
    async refresh(bankId: string, viewer: User | null): Promise<Bank | null> {
      const rows = await fetchRows(bankId);
      if (!rows) return null;

      if (viewer && rows.bank.author_id === viewer.id) {
        await cacheRows(rows, new Date().toISOString());
      } else {
        await clearCachedBank(bankId);
      }
      return toBank(rows, viewer);
    },

    /**
     * Explicit full download for offline use. Fetches all nodes and caches
     * them in Dexie.
     */
    async downloadBank(bankId: string, viewer: User | null): Promise<Bank | null> {
      const rows = await fetchRows(bankId);
      if (!rows) return null;

      if (viewer) {
        await cacheRows(rows, new Date().toISOString());
      }
      return toBank(rows, viewer);
    },

    /** All known tags, for form suggestions and autocomplete. */
    async listTags(): Promise<TagRef[]> {
      const { data, error } = await supabase
        .schema("qbase")
        .from("tags")
        .select("id, name, slug")
        .order("name");

      if (error) throw error;
      return (data ?? []).map((row) => ({
        id: row.id,
        name: row.name,
        slug: row.slug,
      }));
    },

    /** Usernames matching a literal substring, for picking share recipients. */
    async searchUsers(query: string): Promise<ShareUser[]> {
      const needle = query.trim();
      if (!needle) return [];

      const { data, error } = await supabase.rpc("find_users", {
        p_query: needle,
      });
      if (error) throw error;
      return (data ?? []).map((row) => ({
        id: row.id,
        username: row.username,
      }));
    },

    /** Current recipients of a bank. RLS limits this to its author and admins. */
    async listShares(bankId: string): Promise<ShareUser[]> {
      const { data, error } = await supabase
        .schema("qbase")
        .from("bank_shares")
        .select("user_id")
        .eq("bank_id", bankId);

      if (error) throw error;

      const userIds = (data ?? []).map((row) => row.user_id);
      if (userIds.length === 0) return [];

      const { data: users, error: usersError } = await supabase.rpc(
        "find_users",
        {
          p_user_ids: userIds,
        },
      );
      if (usersError) throw usersError;
      return (users ?? []).map((row) => ({
        id: row.id,
        username: row.username,
      }));
    },

    /** Grant read access to users. Idempotent; never upgrades to write access. */
    async shareBank(bankId: string, userIds: string[]): Promise<void> {
      if (userIds.length === 0) return;

      const { error } = await supabase
        .schema("qbase")
        .from("bank_shares")
        .upsert(
          [...new Set(userIds)].map((user_id) => ({
            bank_id: bankId,
            user_id,
          })),
          { onConflict: "bank_id,user_id", ignoreDuplicates: true },
        );

      if (error) throw error;
    },

    /** Revoke one recipient's read access. */
    async revokeShare(bankId: string, userId: string): Promise<void> {
      const { error } = await supabase
        .schema("qbase")
        .from("bank_shares")
        .delete()
        .eq("bank_id", bankId)
        .eq("user_id", userId);

      if (error) throw error;
    },

    /** Banks shared with the viewer. Always from the server; never cached. */
    async listSharedBanks(viewer: User | null): Promise<SharedBankSummary[]> {
      if (!viewer) return [];

      const { data: links, error: linksError } = await supabase
        .schema("qbase")
        .from("bank_shares")
        .select("bank_id")
        .eq("user_id", viewer.id);

      if (linksError) throw linksError;

      const bankIds = (links ?? []).map((link) => link.bank_id);
      if (bankIds.length === 0) return [];

      const { data, error } = await supabase
        .schema("qbase")
        .from("banks")
        .select("id, title, description, visibility, author_id, updated_at")
        .in("id", bankIds)
        .order("updated_at", { ascending: false });

      if (error) throw error;

      return (data ?? []).map((row) => ({
        id: row.id,
        title: row.title,
        description: row.description,
        visibility: row.visibility,
        authorId: row.author_id,
        updatedAt: row.updated_at,
      }));
    },

    /** Bank metadata (bank row + tags) without loading nodes. */
    async getBankMeta(bankId: string): Promise<BankMeta | null> {
      const { data: bank, error: bankError } = await supabase
        .schema("qbase")
        .from("banks")
        .select("*")
        .eq("id", bankId)
        .maybeSingle();

      if (bankError) throw bankError;
      if (!bank) return null;

      const { data: bankTags, error: bankTagsError } = await supabase
        .schema("qbase")
        .from("bank_tags")
        .select("*")
        .eq("bank_id", bankId);

      if (bankTagsError) throw bankTagsError;

      const tagIds = (bankTags ?? []).map((row) => row.tag_id);
      const tags = await fetchInChunks<TagRow>(tagIds, (ids) =>
        supabase.schema("qbase").from("tags").select("*").in("id", ids),
      );

      return {
        bank,
        tags,
        bankTags: bankTags ?? [],
      };
    },

    /**
     * Lists direct children of a folder (or bank root when parentId is null).
     * Loads only this level's nodes + subtype rows. Use `nextCursor` to fetch more.
     */
    async listFolderChildren(params: {
      bankId: string;
      parentId: string | null;
      limit?: number;
      cursor?: string | null;
    }): Promise<FolderChildrenPage> {
      const limit = Math.max(1, Math.min(params.limit ?? 50, 200));
      const offset = Math.max(0, Number(params.cursor ?? "0") || 0);

      let query = supabase
        .schema("qbase")
        .from("bank_nodes")
        .select("*")
        .eq("bank_id", params.bankId)
        .order("rank", { ascending: true })
        .order("id", { ascending: true })
        .range(offset, offset + limit);

      query =
        params.parentId === null
          ? query.is("parent_id", null)
          : query.eq("parent_id", params.parentId);

      const { data, error } = await query;
      if (error) throw error;

      const rows = data ?? [];
      const hasMore = rows.length > limit;
      const pageNodes = hasMore ? rows.slice(0, limit) : rows;
      const nextCursor = hasMore ? String(offset + pageNodes.length) : null;

      const nodeIds = pageNodes.map((node) => node.id);
      const folderIds = pageNodes
        .filter((node) => node.kind === "folder")
        .map((node) => node.id);
      const questionIds = pageNodes
        .filter((node) => node.kind === "question")
        .map((node) => node.id);

      const [
        folders,
        questions,
        choiceQuestions,
        trueFalseQuestions,
        shortAnswerQuestions,
        numericQuestions,
      ] = await Promise.all([
        fetchInChunks<FolderRow>(folderIds, (ids) =>
          supabase.schema("qbase").from("folders").select("*").in("node_id", ids),
        ),
        fetchInChunks<QuestionRow>(questionIds, (ids) =>
          supabase
            .schema("qbase")
            .from("questions")
            .select("*")
            .in("node_id", ids),
        ),
        fetchInChunks<ChoiceQuestionRow>(questionIds, (ids) =>
          supabase
            .schema("qbase")
            .from("choice_questions")
            .select("*")
            .in("question_id", ids),
        ),
        fetchInChunks<TrueFalseQuestionRow>(questionIds, (ids) =>
          supabase
            .schema("qbase")
            .from("true_false_questions")
            .select("*")
            .in("question_id", ids),
        ),
        fetchInChunks<ShortAnswerQuestionRow>(questionIds, (ids) =>
          supabase
            .schema("qbase")
            .from("short_answer_questions")
            .select("*")
            .in("question_id", ids),
        ),
        fetchInChunks<NumericQuestionRow>(questionIds, (ids) =>
          supabase
            .schema("qbase")
            .from("numeric_questions")
            .select("*")
            .in("question_id", ids),
        ),
      ]);

      const folderById = new Map(folders.map((row) => [row.node_id, row]));
      const questionById = new Map(questions.map((row) => [row.node_id, row]));
      const choiceById = new Map(
        choiceQuestions.map((row) => [row.question_id, row]),
      );
      const trueFalseById = new Map(
        trueFalseQuestions.map((row) => [row.question_id, row]),
      );
      const shortAnswerById = new Map(
        shortAnswerQuestions.map((row) => [row.question_id, row]),
      );
      const numericById = new Map(
        numericQuestions.map((row) => [row.question_id, row]),
      );

      const items: FolderChild[] = [];
      for (const node of pageNodes) {
        if (node.kind === "folder") {
          const folder = folderById.get(node.id);
          if (!folder) continue;
          items.push({ kind: "folder", node, folder });
          continue;
        }

        const question = questionById.get(node.id);
        if (!question) continue;
        items.push({
          kind: "question",
          node,
          question,
          choice: choiceById.get(node.id) ?? null,
          trueFalse: trueFalseById.get(node.id) ?? null,
          shortAnswer: shortAnswerById.get(node.id) ?? null,
          numeric: numericById.get(node.id) ?? null,
        });
      }

      return { items, nextCursor };
    },

    /**
     * Resolves the ancestor path from root to a node (inclusive). Used for
     * breadcrumbs when deep-linking into a folder without loading the whole bank.
     */
    async getFolderPath(
      bankId: string,
      nodeId: string,
    ): Promise<BankNodePathItem[]> {
      const { data, error } = await supabase
        .schema("qbase")
        .rpc("get_bank_node_path", {
          p_bank_id: bankId,
          p_node_id: nodeId,
        });

      if (error) throw error;

      return (data ?? []).map((row) => ({
        id: row.id,
        parent_id: row.parent_id,
        rank: row.rank,
        kind: row.kind,
        folder_title: row.folder_title,
      }));
    },

    /** Server-side question search within a bank (body text match). */
    async searchQuestions(params: {
      bankId: string;
      query: string;
      limit?: number;
    }): Promise<BankQuestionSearchResult[]> {
      const needle = params.query.trim();
      if (!needle) return [];
      const limit = Math.max(1, Math.min(params.limit ?? 30, 100));
      const safe = needle.replace(/[,%()_]/g, (m) => `\\${m}`);

      const { data, error } = await supabase
        .schema("qbase")
        .from("questions")
        .select(
          "node_id, type, body, explanation, bank_nodes!inner(id, bank_id, parent_id, rank, kind, created_at, updated_at)",
        )
        .eq("bank_nodes.bank_id", params.bankId)
        .ilike("body", `%${safe}%`)
        .limit(limit);

      if (error) throw error;

      return (data ?? []).map((row: any) => {
        const node = row.bank_nodes as BankNodeRow;
        return {
          node,
          question: {
            node_id: row.node_id,
            type: row.type,
            body: row.body,
            explanation: row.explanation,
          } as QuestionRow,
        };
      });
    },
  };
}
