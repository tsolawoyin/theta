import { v4 } from "uuid";

export type UserId = string;

export interface UserProps {
  id?: UserId;
  email: string;
  username: string;
}

export default class User {
  id: UserId;
  email: string;
  username: string;

  constructor(props: UserProps) {
    this.id = props.id || v4();
    this.email = props.email;
    this.username = props.username;
  }

  patch(update: Partial<UserProps>) {
    return new User({ ...this, ...update });
  }
}

const tsolawoyin = new User({
  email: "t.olawoyin@gmail.com",
  username: "tsolawoyin",
});

const veronica = new User({
  email: "aperaveronica2022@gmail.com",
  username: "vera",
});

export const users = {
  tsolawoyin,
  veronica,
};
