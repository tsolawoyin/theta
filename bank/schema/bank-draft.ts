import type { TagRef } from "@/tag/schema/tag";
import User from "@/user/schema/user";

import Bank from "./bank";
import type { Visibility } from "./constant";
import { hydrateRootFromDtos, toBankNodeDtos, type BankNodeDto } from "./node-dto";

export const BANK_DRAFT_SCHEMA_VERSION = 1;

/**
 * A fully serializable copy of the bank. Stored in Dexie automatically for
 * unpublished edits; it never goes to Supabase until Publish.
 */
export interface BankDraftSnapshot {
  schemaVersion: number;
  bankId: string;
  title: string;
  description: string;
  visibility: Visibility;
  tags: TagRef[];
  /** The revision the draft was based on, not a new server revision. */
  revision: number;
  authorId: string;
  authorEmail: string;
  authorUsername: string;
  createdAt: string;
  updatedAt: string;
  nodes: BankNodeDto[];
}

export function toBankDraftSnapshot(bank: Bank): BankDraftSnapshot {
  return {
    schemaVersion: BANK_DRAFT_SCHEMA_VERSION,
    bankId: bank.id,
    title: bank.title,
    description: bank.description,
    visibility: bank.visibility,
    tags: bank.tags,
    revision: bank.revision,
    authorId: bank.author.id,
    authorEmail: bank.author.email,
    authorUsername: bank.author.username,
    createdAt: bank.createdAt.toISOString(),
    updatedAt: bank.updatedAt.toISOString(),
    nodes: toBankNodeDtos(bank.nodes),
  };
}

export function bankFromDraftSnapshot(
  snapshot: BankDraftSnapshot,
  viewer: User | null,
): Bank | null {
  if (snapshot.schemaVersion !== BANK_DRAFT_SCHEMA_VERSION) return null;

  const author =
    viewer?.id === snapshot.authorId
      ? viewer
      : new User({
          id: snapshot.authorId,
          email: snapshot.authorEmail,
          username: snapshot.authorUsername,
        });

  return new Bank({
    id: snapshot.bankId,
    title: snapshot.title,
    description: snapshot.description,
    visibility: snapshot.visibility,
    tags: snapshot.tags,
    revision: snapshot.revision,
    // A loaded draft is unpublished work by definition.
    isModified: true,
    author,
    nodes: hydrateRootFromDtos(snapshot.nodes, snapshot.bankId),
    createdAt: new Date(snapshot.createdAt),
    updatedAt: new Date(snapshot.updatedAt),
  });
}
