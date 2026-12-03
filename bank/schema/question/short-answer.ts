import Question, { IQuestion } from "./base";

export interface IShortAnswer extends IQuestion {
  acceptableAnswers: string[];
}

export default class ShortAnswer extends Question {
  acceptableAnswers: string[];

  constructor(props: IShortAnswer) {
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
    this.acceptableAnswers = props.acceptableAnswers;
  }

  patch(update: Partial<IShortAnswer>) {
    return new ShortAnswer({
      ...this,
      ...update,
      id: this.id,
      createdAt: this.createdAt,
      updatedAt: new Date(),
    });
  }
}
