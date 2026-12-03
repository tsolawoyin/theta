import { generateKeyBetween, generateNKeysBetween } from "fractional-indexing";
import { FolderId, Root } from "../schema/constant";
import Folder from "../schema/folder";
import Node, { NodeId } from "../schema/node";
import { Question } from "../schema/question";

function lastRank(nodes: Root): string | null {
  let last: string | null = null;
  for (const node of nodes.values()) {
    if (last === null || node.rank > last) last = node.rank;
  }
  return last;
}

export function getFolderCount(root: Root): number {
  let count = 0;
  for (const node of root.values()) {
    if (node instanceof Folder) {
      count += 1;
      count += getFolderCount(node.nodes);
    }
  }
  return count;
}

export function getQuestionCount(root: Root): number {
  let count = 0;
  for (const node of root.values()) {
    if (node instanceof Folder) {
      count += getQuestionCount(node.nodes);
    } else if (node instanceof Question) {
      count += 1;
    }
  }
  return count;
}

function nextRanks(nodes: Root, count: number): string[] {
  return generateNKeysBetween(lastRank(nodes), null, count);
}

function prepareNode(
  node: Node,
  parentId: FolderId | null,
  rank: string,
): Node {
  const update: { parentId?: FolderId | null; rank?: string } = {};
  if (node.parentId !== parentId) update.parentId = parentId;
  if (node.rank !== rank) update.rank = rank;

  if (Object.keys(update).length === 0) return node;

  const patch = (
    node as Node & {
      patch?: (update: { parentId?: FolderId | null; rank?: string }) => Node;
    }
  ).patch;

  if (typeof patch === "function") {
    return patch.call(node, update);
  }

  return Object.assign(Object.create(Object.getPrototypeOf(node)), node, update) as Node;
}

function prepareNodes(
  nodes: Node[],
  parentId: FolderId | null,
  ranks: string[],
): Node[] {
  return nodes.map((node, index) => prepareNode(node, parentId, ranks[index]));
}

function hasConflicts(container: Root, nodes: Node[]): boolean {
  const ids = new Set<string>();
  for (const node of nodes) {
    if (container.has(node.id) || ids.has(node.id)) return true;
    ids.add(node.id);
  }
  return false;
}

export function insertNode(
  root: Root,
  node: Node,
  folderId: FolderId | null,
): Root | null {
  return insertNodes(root, [node], folderId);
}

export function insertNodes(
  root: Root,
  nodes: Node[],
  folderId: FolderId | null,
): Root | null {
  if (nodes.length === 0) return root;

  if (folderId === null) {
    if (hasConflicts(root, nodes)) return null;
    const nodesToInsert = prepareNodes(nodes, null, nextRanks(root, nodes.length));
    const nextRoot = new Map(root);
    for (const node of nodesToInsert) nextRoot.set(node.id, node);
    return nextRoot;
  }

  return insertNodesIntoFolder(root, nodes, folderId);
}

export function patchNode(
  root: Root,
  nodeId: Node["id"],
  patch: Partial<Node>,
): Root | null {
  for (const [id, current] of root) {
    if (id === nodeId) {
      const nodePatch = current as Node & {
        patch?: (update: Partial<Node>) => Node;
      };

      if (typeof nodePatch.patch !== "function") return null;

      const { nodes: _omitNodes, ...rest } = patch as Partial<Node> & {
        nodes?: Root;
      };

      const updatedNode = nodePatch.patch({
        ...rest,
        id: current.id,
        bankId: current.bankId,
        parentId: current.parentId,
        createdAt: current.createdAt,
      } as Partial<Node>);

      if (updatedNode === current) return root;

      const nextRoot = new Map(root);
      nextRoot.set(id, updatedNode);
      return nextRoot;
    }

    if (!(current instanceof Folder)) continue;

    const updatedChildren = patchNode(current.nodes, nodeId, patch);
    if (updatedChildren !== null) {
      if (updatedChildren === current.nodes) return root;
      const nextFolder = current.patch({ nodes: updatedChildren });
      const nextRoot = new Map(root);
      nextRoot.set(id, nextFolder);
      return nextRoot;
    }
  }

  return null;
}

function containsNodeId(root: Root, nodeId: Node["id"]): boolean {
  return getNodePath(root, nodeId) !== null;
}

export interface NodeLocation {
  node: Node;
  parentId: FolderId | null;
  path: NodeId[]; // root -> ... -> node (inclusive)
}

export function getNodePath(root: Root, nodeId: NodeId): NodeLocation | null {
  for (const [id, current] of root) {
    if (id === nodeId) {
      return { node: current, parentId: null, path: [id] };
    }

    if (current instanceof Folder) {
      const found = getNodePath(current.nodes, nodeId);
      if (found) {
        return {
          node: found.node,
          parentId: found.parentId === null ? id : found.parentId,
          path: [id, ...found.path],
        };
      }
    }
  }

  return null;
}

export function findNode(root: Root, nodeId: NodeId): Node | null {
  return getNodePath(root, nodeId)?.node ?? null;
}

function removeIds(root: Root, ids: Set<Node["id"]>): Root {
  let changed = false;
  const nextRoot = new Map<Node["id"], Node>();

  for (const [id, current] of root) {
    if (ids.has(id)) {
      changed = true;
      continue;
    }

    if (current instanceof Folder) {
      const nextChildren = removeIds(current.nodes, ids);
      if (nextChildren !== current.nodes) {
        changed = true;
        nextRoot.set(id, current.patch({ nodes: nextChildren }));
        continue;
      }
    }

    nextRoot.set(id, current);
  }

  return changed ? nextRoot : root;
}

export function removeNode(root: Root, nodeId: Node["id"]): Root | null {
  if (!containsNodeId(root, nodeId)) return null;
  const nextRoot = removeIds(root, new Set([nodeId]));
  return nextRoot === root ? null : nextRoot;
}

export function removeNodes(root: Root, nodeIds: Node["id"][]): Root | null {
  if (nodeIds.length === 0) return root;

  const uniqueIds = new Set(nodeIds);
  for (const nodeId of uniqueIds) {
    if (!containsNodeId(root, nodeId)) return null;
  }

  const nextRoot = removeIds(root, uniqueIds);
  return nextRoot === root ? null : nextRoot;
}

function getContainer(root: Root, parentId: FolderId | null): Root | null {
  if (parentId === null) return root;
  const location = getNodePath(root, parentId);
  if (!location || !(location.node instanceof Folder)) return null;
  return location.node.nodes;
}

function sortedSiblings(container: Root, excludeId?: NodeId): Node[] {
  return [...container.values()]
    .filter((node) => node.id !== excludeId)
    .sort((a, b) => (a.rank < b.rank ? -1 : a.rank > b.rank ? 1 : 0));
}

function computeMoveRank(
  container: Root,
  movedId: NodeId,
  options?: { beforeId?: NodeId; afterId?: NodeId },
): string | undefined {
  const beforeId = options?.beforeId;
  const afterId = options?.afterId;

  if (beforeId && afterId) return undefined;

  const siblings = sortedSiblings(container, movedId);

  if (beforeId) {
    if (beforeId === movedId) return undefined;
    const index = siblings.findIndex((node) => node.id === beforeId);
    if (index === -1) return undefined;
    const before = siblings[index];
    const prev = siblings[index - 1] ?? null;
    return generateKeyBetween(prev?.rank ?? null, before.rank);
  }

  if (afterId) {
    if (afterId === movedId) return undefined;
    const index = siblings.findIndex((node) => node.id === afterId);
    if (index === -1) return undefined;
    const after = siblings[index];
    const next = siblings[index + 1] ?? null;
    return generateKeyBetween(after.rank, next?.rank ?? null);
  }

  const last = siblings[siblings.length - 1] ?? null;
  return generateKeyBetween(last?.rank ?? null, null);
}

function insertPreparedNode(
  root: Root,
  node: Node,
  folderId: FolderId | null,
): Root | null {
  if (folderId === null) {
    if (root.has(node.id)) return null;
    const nextRoot = new Map(root);
    nextRoot.set(node.id, node);
    return nextRoot;
  }

  for (const [id, current] of root) {
    if (!(current instanceof Folder)) continue;

    if (id === folderId) {
      if (current.nodes.has(node.id)) return null;
      const nextNodes = new Map(current.nodes);
      nextNodes.set(node.id, node);
      const nextFolder = current.patch({ nodes: nextNodes });
      const nextRoot = new Map(root);
      nextRoot.set(id, nextFolder);
      return nextRoot;
    }

    const updatedChildren = insertPreparedNode(current.nodes, node, folderId);
    if (updatedChildren !== null) {
      if (updatedChildren === current.nodes) return root;
      const nextFolder = current.patch({ nodes: updatedChildren });
      const nextRoot = new Map(root);
      nextRoot.set(id, nextFolder);
      return nextRoot;
    }
  }

  return null;
}

export function moveNode(
  root: Root,
  params: {
    nodeId: NodeId;
    toParentId: FolderId | null;
    beforeId?: NodeId;
    afterId?: NodeId;
  },
): Root | null {
  const { nodeId, toParentId, beforeId, afterId } = params;
  if (beforeId && afterId) return null;

  const location = getNodePath(root, nodeId);
  if (!location) return null;

  if (toParentId !== null) {
    const destination = getNodePath(root, toParentId);
    if (!destination || !(destination.node instanceof Folder)) return null;
    if (location.node instanceof Folder) {
      if (toParentId === nodeId) return null;
      if (destination.path.includes(nodeId)) return null;
    }
  }

  const destinationContainer = getContainer(root, toParentId);
  if (!destinationContainer) return null;

  const rank = computeMoveRank(destinationContainer, nodeId, { beforeId, afterId });
  if (rank === undefined) return null;

  if (location.parentId === toParentId && location.node.rank === rank) {
    return root;
  }

  const withoutNode = removeIds(root, new Set([nodeId]));
  if (withoutNode === root) return null;

  const movedNode = prepareNode(location.node, toParentId, rank);
  return insertPreparedNode(withoutNode, movedNode, toParentId);
}

export function getChildrenSorted(root: Root): Node[] {
  return [...root.values()].sort((a, b) =>
    a.rank < b.rank ? -1 : a.rank > b.rank ? 1 : 0,
  );
}

function insertPreparedNodes(
  root: Root,
  nodes: Node[],
  folderId: FolderId | null,
): Root | null {
  if (nodes.length === 0) return root;

  if (folderId === null) {
    const nextRoot = new Map(root);
    for (const node of nodes) nextRoot.set(node.id, node);
    return nextRoot;
  }

  for (const [id, current] of root) {
    if (!(current instanceof Folder)) continue;

    if (id === folderId) {
      const nextNodes = new Map(current.nodes);
      for (const node of nodes) nextNodes.set(node.id, node);
      const nextFolder = current.patch({ nodes: nextNodes });
      const nextRoot = new Map(root);
      nextRoot.set(id, nextFolder);
      return nextRoot;
    }

    const updatedChildren = insertPreparedNodes(current.nodes, nodes, folderId);
    if (updatedChildren !== null) {
      if (updatedChildren === current.nodes) return root;
      const nextFolder = current.patch({ nodes: updatedChildren });
      const nextRoot = new Map(root);
      nextRoot.set(id, nextFolder);
      return nextRoot;
    }
  }

  return null;
}

export function moveNodes(
  root: Root,
  params: {
    nodeIds: NodeId[];
    toParentId: FolderId | null;
    beforeId?: NodeId;
    afterId?: NodeId;
  },
): Root | null {
  const { nodeIds, toParentId, beforeId, afterId } = params;
  if (nodeIds.length === 0) return root;
  if (beforeId && afterId) return null;

  const uniqueIds = new Set(nodeIds);
  if (uniqueIds.size !== nodeIds.length) return null;

  const locations = nodeIds.map((nodeId) => getNodePath(root, nodeId));
  if (locations.some((location) => location === null)) return null;
  const foundLocations = locations as NodeLocation[];

  for (const location of foundLocations) {
    if (location.path.slice(0, -1).some((ancestorId) => uniqueIds.has(ancestorId))) {
      return null;
    }
  }

  if (toParentId !== null) {
    const destination = getNodePath(root, toParentId);
    if (!destination || !(destination.node instanceof Folder)) return null;
    if (destination.path.some((id) => uniqueIds.has(id))) return null;
  }

  const destinationContainer = getContainer(root, toParentId);
  if (!destinationContainer) return null;

  if (beforeId && uniqueIds.has(beforeId)) return null;
  if (afterId && uniqueIds.has(afterId)) return null;

  const siblings = sortedSiblingsExcluding(destinationContainer, uniqueIds);
  let left: string | null = null;
  let right: string | null = null;

  if (beforeId) {
    const index = siblings.findIndex((node) => node.id === beforeId);
    if (index === -1) return null;
    left = siblings[index - 1]?.rank ?? null;
    right = siblings[index].rank;
  } else if (afterId) {
    const index = siblings.findIndex((node) => node.id === afterId);
    if (index === -1) return null;
    left = siblings[index].rank;
    right = siblings[index + 1]?.rank ?? null;
  } else {
    left = siblings[siblings.length - 1]?.rank ?? null;
    right = null;
  }

  const ranks = generateNKeysBetween(left, right, nodeIds.length);
  const movedNodes = foundLocations.map((location, index) =>
    prepareNode(location.node, toParentId, ranks[index]),
  );

  const withoutNodes = removeIds(root, uniqueIds);
  if (withoutNodes === root) return null;

  return insertPreparedNodes(withoutNodes, movedNodes, toParentId);
}

function sortedSiblingsExcluding(container: Root, excludeIds: Set<NodeId>): Node[] {
  return [...container.values()]
    .filter((node) => !excludeIds.has(node.id))
    .sort((a, b) => (a.rank < b.rank ? -1 : a.rank > b.rank ? 1 : 0));
}

function insertNodesIntoFolder(
  root: Root,
  nodes: Node[],
  folderId: FolderId,
): Root | null {
  for (const [id, current] of root) {
    if (!(current instanceof Folder)) continue;

    if (id === folderId) {
      if (hasConflicts(current.nodes, nodes)) return null;
      const nodesToInsert = prepareNodes(
        nodes,
        folderId,
        nextRanks(current.nodes, nodes.length),
      );
      const nextNodes = new Map(current.nodes);
      for (const node of nodesToInsert) nextNodes.set(node.id, node);
      const nextFolder = current.patch({ nodes: nextNodes });
      const nextRoot = new Map(root);
      nextRoot.set(id, nextFolder);
      return nextRoot;
    }

    const updatedChildren = insertNodesIntoFolder(current.nodes, nodes, folderId);
    if (updatedChildren !== null) {
      if (updatedChildren === current.nodes) return root;
      const nextFolder = current.patch({ nodes: updatedChildren });
      const nextRoot = new Map(root);
      nextRoot.set(id, nextFolder);
      return nextRoot;
    }
  }

  return null;
}