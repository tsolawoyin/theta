import { v4 } from "uuid";
import { BankId, FolderId, QuestionId } from "./constant";
export type NodeId = FolderId | QuestionId;

export interface INode {
  id?: FolderId | QuestionId;
  bankId: BankId;
  parentId?: FolderId;
  rank?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export default abstract class Node {
  id: NodeId;
  bankId: BankId;
  parentId: FolderId | null;
  rank: string;
  createdAt: Date;
  updatedAt: Date;

  constructor(props: INode) {
    this.id = props.id || v4();
    this.bankId = props.bankId;
    this.parentId = props.parentId || null;
    this.rank = props.rank || "a0";
    this.createdAt = props.createdAt || new Date();
    this.updatedAt = props.updatedAt || new Date();
  }
}
