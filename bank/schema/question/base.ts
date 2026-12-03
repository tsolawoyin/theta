import Node from "../node";
import { INode } from "../node";

export interface IQuestion extends INode {
  body: string;
  explanation?: string;
}

export default abstract class Question extends Node {
  body: string;
  explanation: string | null;

  constructor(props: IQuestion) {
    super({
      id: props.id,
      bankId: props.bankId,
      parentId: props.parentId,
      rank: props.rank,
      createdAt: props.createdAt,
      updatedAt: props.updatedAt,
    });
    this.body = props.body;
    this.explanation = props.explanation || null;
  }
}
