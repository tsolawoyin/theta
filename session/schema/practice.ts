import type { Json } from "@/lib/supabase/database.types";

/** A folder node from the practice tree RPC (counts include descendants). */
export interface PracticeFolder {
  id: string;
  parentId: string | null;
  rank: string;
  title: string;
  questionCount: number;
  children: PracticeFolder[];
}

/** An allowlisted, readable bank with its folder tree and question counts. */
export interface PracticeBank {
  id: string;
  title: string;
  questionCount: number;
  rootQuestionCount: number;
  folders: PracticeFolder[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  if (typeof value !== "string") {
    throw new Error(`Invalid practice bank response: ${key}`);
  }
  return value;
}

function readNullableString(
  record: Record<string, unknown>,
  key: string,
): string | null {
  const value = record[key];
  if (value === null) return null;
  if (typeof value !== "string") {
    throw new Error(`Invalid practice bank response: ${key}`);
  }
  return value;
}

function readNumber(record: Record<string, unknown>, key: string): number {
  const value = record[key];
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`Invalid practice bank response: ${key}`);
  }
  return value;
}

function buildFolderTree(rows: unknown[]): PracticeFolder[] {
  const byId = new Map<string, PracticeFolder>();
  const flat: PracticeFolder[] = [];

  for (const row of rows) {
    if (!isRecord(row)) {
      throw new Error("Invalid practice bank response: folder");
    }

    const folder: PracticeFolder = {
      id: readString(row, "id"),
      parentId: readNullableString(row, "parentId"),
      rank: readString(row, "rank"),
      title: readString(row, "title"),
      questionCount: readNumber(row, "questionCount"),
      children: [],
    };

    byId.set(folder.id, folder);
    flat.push(folder);
  }

  const roots: PracticeFolder[] = [];
  for (const folder of flat) {
    const parent = folder.parentId ? byId.get(folder.parentId) : null;
    if (parent) parent.children.push(folder);
    else roots.push(folder);
  }

  const sortFolders = (folders: PracticeFolder[]) => {
    folders.sort(
      (a, b) => a.rank.localeCompare(b.rank) || a.id.localeCompare(b.id),
    );
    for (const folder of folders) sortFolders(folder.children);
  };
  sortFolders(roots);

  return roots;
}

/**
 * Validates and shapes the `list_practice_banks` RPC payload. Keeping the
 * parser here means the rest of the UI can trust the tree shape.
 */
export function parsePracticeBanks(input: Json): PracticeBank[] {
  if (!Array.isArray(input)) {
    throw new Error("Invalid practice bank response");
  }

  return input.map((value) => {
    if (!isRecord(value)) {
      throw new Error("Invalid practice bank response: bank");
    }

    const folders = value.folders;
    if (!Array.isArray(folders)) {
      throw new Error("Invalid practice bank response: folders");
    }

    return {
      id: readString(value, "id"),
      title: readString(value, "title"),
      questionCount: readNumber(value, "questionCount"),
      rootQuestionCount: readNumber(value, "rootQuestionCount"),
      folders: buildFolderTree(folders),
    };
  });
}
