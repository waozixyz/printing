import type { Resource } from "ziran";
import type { BookPage } from "ziran/print/print";

export interface PrintList {
  title: string;
  items: { text: string; checked: boolean }[];
}
export interface PrintSource {
  kind: "diary" | "lists" | "book";
  /** Includes the active owner/journal identity. Changing it closes the preview. */
  id: string;
  title: string;
  lists?: PrintList[];
  habits?: PrintList[];
  book?: { pages: BookPage[]; font: Resource };
  range?: { start: string; end: string };
  entry?: (date: number) => string | undefined;
}
export type PrintPass = "cover" | "fronts" | "backs";
export interface PrintConfig {
  start: string;
  end: string;
  daysPerPage: number;
  lines: number;
  spacing: number;
  layout: "notes" | "tasks" | "notes_tasks";
  notesShare: number;
  content: "blank" | "lists" | "habits" | "entries";
  list: number;
  taskText: string;
  includeCompleted: boolean;
  moons: boolean;
  southern: boolean;
  cover: boolean;
  stock: "white" | "blue" | "yellow";
  parts: number;
  booklet: boolean;
  turns: number;
  marks: boolean;
  reverseBacks: boolean;
}
export interface PrintPart {
  title: string;
  pages: BookPage[];
  cover: BookPage[];
  fronts: BookPage[];
  backs: BookPage[];
  notesPages: number;
  blankPages: number;
  first: number;
  last: number;
}
export interface PrintPlan {
  parts: PrintPart[];
  error?: string;
  days: number;
}
