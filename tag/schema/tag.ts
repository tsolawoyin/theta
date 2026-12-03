import { v4 } from "uuid";

import type { TagRow } from "@/lib/supabase/types";

/**
 * The tag shape used by domain models. It carries identity and a slug so the
 * app can link to tags and write bank_tags without re-resolving names.
 */
export type TagRef = Pick<TagRow, "id" | "name" | "slug">;

export function slugify(value: string): string {
  const normalized = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

  return normalized.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

/** Supabase row -> domain reference. */
export function toTagRef(row: TagRow): TagRef {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
  };
}

/**
 * Free-text form value -> domain reference.
 *
 * The id is provisional: the persistence layer must upsert the tag (by slug)
 * and replace this id with the canonical row id before writing bank_tags.
 */
export function tagRefFromName(name: string): TagRef {
  const trimmed = name.trim();
  const slug =
    slugify(trimmed) || trimmed.toLowerCase().replace(/\s+/g, "-") || v4();

  return {
    id: v4(),
    name: trimmed,
    slug,
  };
}
