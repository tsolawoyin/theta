import type { BankVisibility } from "@/lib/supabase/types";
import Node, { NodeId } from "./node";
export type Visibility = BankVisibility;
export type FolderId = string;
export type QuestionId = string;
export type BankId = string;

export type Root = Map<NodeId, Node>;