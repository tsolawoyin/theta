import Question, { IQuestion } from "./base";

export type ChoiceSelectionMode = "one" | "any";

export interface IChoice extends IQuestion {
  options: string[];
  correctIndices: number[];
  selectionMode: ChoiceSelectionMode;
}

export default class Choice extends Question {
  options: string[];
  correctIndices: number[];
  selectionMode: ChoiceSelectionMode;

  constructor(props: IChoice) {
    super({
      id: props.id,
      bankId: props.bankId,
      body: props.body,
      explanation: props.explanation,
      parentId: props.parentId,
      rank: props.rank,
      createdAt: props.createdAt,
      updatedAt: props.updatedAt,
    });
    this.options = props.options;
    this.correctIndices = props.correctIndices;
    this.selectionMode = props.selectionMode;
  }

  get isSingleAnswer(): boolean {
    return this.selectionMode === "one";
  }

  patch(update: Partial<IChoice>) {
    return new Choice({
      ...this,
      ...update,
      id: this.id,
      createdAt: this.createdAt,
      updatedAt: new Date(),
    });
  }
}
