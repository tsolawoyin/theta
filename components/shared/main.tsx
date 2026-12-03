import { PropsWithChildren } from "react";

interface IMain extends PropsWithChildren {}

export default function Main({ children }: IMain) {
  return <main className="flex flex-col flex-1">{children}</main>;
}
