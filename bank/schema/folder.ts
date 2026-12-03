import {
  getChildrenSorted,
  getFolderCount,
  getQuestionCount,
} from "../helpers/node-tree";
import { Root } from "./constant";
import Node, { INode } from "./node";

interface IFolder extends INode {
  title: string;
  nodes: Root;
}

export default class Folder extends Node {
  title: string;
  nodes: Root;

  constructor(props: IFolder) {
    super({
      id: props.id,
      bankId: props.bankId,
      parentId: props.parentId,
      rank: props.rank,
      createdAt: props.createdAt,
      updatedAt: props.updatedAt,
    });
    this.title = props.title;
    this.nodes = props.nodes;
  }

  get folderCount(): number {
    return getFolderCount(this.nodes);
  }

  get questionCount(): number {
    return getQuestionCount(this.nodes);
  }

  getChildrenSorted() {
    return getChildrenSorted(this.nodes);
  }

  patch(update: Partial<IFolder>) {
    return new Folder({
      ...this,
      ...update,
      id: this.id,
      createdAt: this.createdAt,
      updatedAt: new Date(),
    });
  }
}
