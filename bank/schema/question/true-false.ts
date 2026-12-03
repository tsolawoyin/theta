import Question, { IQuestion } from "./base";

export interface ITrueFalse extends IQuestion {
  isTrue: boolean;
}

export default class TrueFalse extends Question {
  isTrue: boolean;

  constructor(props: ITrueFalse) {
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
    this.isTrue = props.isTrue;
  }

  patch(update: Partial<ITrueFalse>) {
    return new TrueFalse({
      ...this,
      ...update,
      id: this.id,
      createdAt: this.createdAt,
      updatedAt: new Date(),
    });
  }
}
