import Bank from "../schema/bank";
import { Root, FolderId } from "../schema/constant";
import Folder from "../schema/folder";
import Node, { NodeId } from "../schema/node";
import { Question } from "../schema/question";

export function isFolder(item: Node): item is Folder {
  return item instanceof Folder;
}

export function isQuestion(item: Node): item is Question {
  return item instanceof Question;
}

/**
 * Finds a folder by id anywhere in the tree. Unlike `findNode`, this never
 * casts a question with the same id into a folder.
 */
export function findFolder(root: Root, id: FolderId): Folder | null {
  const direct = root.get(id);
  if (direct) return isFolder(direct) ? direct : null;

  for (const child of root.values()) {
    if (!isFolder(child)) continue;
    const found = findFolder(child.nodes, id);
    if (found) return found;
  }

  return null;
}

/**
 * Returns the children Map of a folder (or the bank root when `folderId` is
 * null). Returns null when the folder cannot be found.
 */
export const findContainer = (
  root: Root,
  folderId: FolderId | null,
): Root | null => {
  if (folderId === null) return root;
  return findFolder(root, folderId)?.nodes ?? null;
};

/** Direct questions only — what a folder row holds at its own level. */
export const countQuestionInContainer = (root?: Root): number => {
  if (!root) return 0;
  let count = 0;
  for (const child of root.values()) {
    if (isQuestion(child)) count += 1;
  }
  return count;
};

/**
 * Collects every question in `container` and its subfolders, in tree order,
 * with options LEFT UNTOUCHED. Options are canonical content; presentation
 * order belongs to the caller/serving layer.
 */
export const collectQuestionsInContainer = (
  container: Bank | Folder,
): Question[] => {
  const questions: Question[] = [];

  const walk = (root: Root) => {
    for (const child of root.values()) {
      if (isQuestion(child)) questions.push(child);
      else if (isFolder(child)) walk(child.nodes);
    }
  };

  walk(container.nodes);
  return questions;
};

/** Deep questions — same traversal as collectQuestionsInContainer. */
export const getAllQuestionsInContainer = collectQuestionsInContainer;

/**
 * The chain of folders that leads to `folder`, root first. Used to show where
 * the user is inside a bank ("Anatomy / Pectoral girdle").
 */
export const collectFolderPath = (
  root: Root,
  folder: Folder | null,
): Folder[] => {
  if (!folder) return [];

  const byId = new Map<FolderId, Folder>();
  const walk = (map: Root) => {
    for (const child of map.values()) {
      if (!isFolder(child)) continue;
      byId.set(child.id, child);
      walk(child.nodes);
    }
  };
  walk(root);

  const path: Folder[] = [];
  let cursor: Folder | undefined = folder;
  while (cursor) {
    path.unshift(cursor);
    cursor = cursor.parentId ? byId.get(cursor.parentId) : undefined;
  }
  return path;
};

/**
 * Returns the first folder (breadth-first, in tree order) whose DIRECT
 * children include questions, picking the shallowest non-empty folder so the
 * user lands where content actually lives when the root only holds folders.
 * Returns null when nothing applies (root itself has questions, or no folder
 * has questions anywhere).
 */
export function findFirstFolderWithQuestions(
  container: Bank | Folder,
): Folder | null {
  const queue: Folder[] = [];
  for (const child of container.nodes.values()) {
    if (isFolder(child)) queue.push(child);
  }

  while (queue.length > 0) {
    const folder = queue.shift()!;
    if (countQuestionInContainer(folder.nodes) > 0) return folder;
    for (const child of folder.nodes.values()) {
      if (isFolder(child)) queue.push(child);
    }
  }

  return null;
}

/** Ids of the questions directly inside a container (not nested ones). */
export function directQuestionIds(root: Root): NodeId[] {
  const ids: NodeId[] = [];
  for (const child of root.values()) {
    if (isQuestion(child)) ids.push(child.id);
  }
  return ids;
}