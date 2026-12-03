import { v4 } from "uuid";
import User from "@/user/schema/user";
import {
  findNode,
  getChildrenSorted,
  getFolderCount,
  getNodePath,
  getQuestionCount,
  insertNode,
  insertNodes,
  moveNode,
  moveNodes,
  patchNode,
  removeNode,
  removeNodes,
} from "../helpers/node-tree";
import { Visibility, BankId, Root, FolderId } from "./constant";
import type { TagRef } from "@/tag/schema/tag";
import Node, { NodeId } from "./node";

interface BankProps {
  id?: BankId;
  title: string;
  description: string;
  tags?: TagRef[];
  visibility: Visibility;
  /** Server revision; only updated after a successful sync. */
  revision?: number;
  isModified?: boolean;
  author: User;
  nodes: Root;
  createdAt?: Date;
  updatedAt?: Date;
}

type UpdatePatch = BankProps;

export default class Bank {
  id: BankId;
  title: string;
  description: string;
  tags: TagRef[]
  visibility: Visibility;
  revision: number;
  isModified: boolean;
  author: User;
  nodes: Root;
  createdAt: Date;
  updatedAt: Date;

  constructor(props: BankProps) {
    this.id = props.id || v4();
    this.title = props.title;
    this.description = props.description;
    this.tags = props.tags ?? [];
    this.visibility = props.visibility;
    this.revision = props.revision ?? 1;
    this.isModified = props.isModified || false;
    this.author = props.author;
    this.nodes = props.nodes;
    this.createdAt = props.createdAt || new Date();
    this.updatedAt = props.updatedAt || new Date();
  }

  // Add a new node
  addNode({ node, parentId }: { node: Node; parentId: FolderId | null }) {
    if (node.bankId !== this.id) return this;
    return this.apply((root) => insertNode(root, node, parentId));
  }

  addNodes({ nodes, parentId }: { nodes: Node[]; parentId: FolderId | null }) {
    if (nodes.some((node) => node.bankId !== this.id)) return this;
    return this.apply((root) => insertNodes(root, nodes, parentId));
  }

  patchNode({ nodeId, patch }: { nodeId: NodeId; patch: Partial<Node> }) {
    return this.apply((root) => patchNode(root, nodeId, patch));
  }

  removeNode({ nodeId }: { nodeId: NodeId }) {
    return this.apply((root) => removeNode(root, nodeId));
  }

  removeNodes({ nodeIds }: { nodeIds: NodeId[] }) {
    return this.apply((root) => removeNodes(root, nodeIds));
  }

  moveNode({
    nodeId,
    toParentId,
    beforeId,
    afterId,
  }: {
    nodeId: NodeId;
    toParentId: FolderId | null;
    beforeId?: NodeId;
    afterId?: NodeId;
  }) {
    return this.apply((root) =>
      moveNode(root, { nodeId, toParentId, beforeId, afterId }),
    );
  }

  moveNodes({
    nodeIds,
    toParentId,
    beforeId,
    afterId,
  }: {
    nodeIds: NodeId[];
    toParentId: FolderId | null;
    beforeId?: NodeId;
    afterId?: NodeId;
  }) {
    return this.apply((root) =>
      moveNodes(root, { nodeIds, toParentId, beforeId, afterId }),
    );
  }

  getChildrenSorted() {
    return getChildrenSorted(this.nodes);
  }

  findNode(nodeId: NodeId) {
    return findNode(this.nodes, nodeId);
  }

  getNodePath(nodeId: NodeId) {
    return getNodePath(this.nodes, nodeId);
  }

  get folderCount(): number {
    return getFolderCount(this.nodes);
  }

  get questionCount(): number {
    return getQuestionCount(this.nodes);
  }

  patch(updates: Partial<UpdatePatch>) {
    return new Bank({
      ...this,
      ...updates,
      id: this.id,
      isModified: true,
      // revision is server-owned; only the repository sets it after a sync.
      revision: this.revision,
      createdAt: this.createdAt,
      updatedAt: new Date(),
    });
  }

  /**
   * Applies an immutable tree operation and maps its result onto the bank.
   * - the operation returned `null`  -> invalid operation, returns `null`
   * - the tree reference is unchanged -> no-op, returns `this`
   * - a new tree exists              -> success, returns a patched Bank
   */
  private apply(fn: (root: Root) => Root | null): Bank {
    const next = fn(this.nodes);
    if (next === null || next === this.nodes) return this;
    return this.patch({ nodes: next });
  }

  publish() {
    // We can have some server side code here actually
    return new Bank({
      ...this,
      isModified: false,
      updatedAt: new Date(),
    });
  }
}
