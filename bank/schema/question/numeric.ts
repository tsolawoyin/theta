import Question, { IQuestion } from "./base";

export interface INumeric extends IQuestion {
  correctValue: number;
  tolerance?: number;
}

export default class Numeric extends Question {
  correctValue: number;
  tolerance: number;

  constructor(props: INumeric) {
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
    this.correctValue = props.correctValue;
    this.tolerance = props.tolerance ?? 0;
  }

  patch(update: Partial<INumeric>) {
    return new Numeric({
      ...this,
      ...update,
      id: this.id,
      createdAt: this.createdAt,
      updatedAt: new Date(),
    });
  }
}
