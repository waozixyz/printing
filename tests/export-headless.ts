import { print } from "ziran";
import {
  collectPrintFiles,
  exportBookPdf,
  previewBookSide,
} from "ziran/print/print";
import type { BookLayout } from "ziran/print/print";
import { buildPlan, defaultConfig } from "../templates";
import { dateLabel } from "../locale";
import type { PrintSource } from "../model";
import font from "../print-font.bin";

export function main() {
  const source: PrintSource = {
    kind: "diary",
    id: "headless-pdf-proof",
    title: "December diary",
    habits: [
      {
        title: "Habits",
        items: [
          { text: "Read", checked: true },
          { text: "Walk", checked: true },
        ],
      },
    ],
  };
  const config = {
    ...defaultConfig(source),
    start: "2026-12-18",
    end: "2026-12-31",
    parts: 3,
    content: "habits" as const,
    layout: "notes_tasks" as const,
  };
  const plan = buildPlan(
    source,
    config,
    (day) => dateLabel(0, day),
    "Notes",
    "Habits",
  );
  if (plan.error) throw new Error(plan.error);
  const layout: BookLayout = {
    paper: "A5",
    landscape: false,
    booklet: true,
    turns: 1,
    staples: true,
    simplex: true,
    moonSouthern: true,
  };
  const files: { path: string; name: string }[] = [];
  for (let i = 0; i < plan.parts.length; i++) {
    const part = plan.parts[i];
    for (const pass of ["cover", "fronts", "backs"] as const) {
      const pages = part[pass];
      if (!previewBookSide(pages.slice(0, 2), font, layout))
        throw new Error("Preview failed: " + pass);
      const path = exportBookPdf(pages, source.title, font, layout);
      if (!path) throw new Error("PDF failed: " + pass);
      files.push({
        path,
        name:
          "part_" +
          (i + 1) +
          "/" +
          (pass === "cover"
            ? "01_cover.pdf"
            : pass === "fronts"
              ? "02_body_fronts.pdf"
              : "03_body_backs.pdf"),
      });
    }
  }
  const directory = collectPrintFiles(files, source.title);
  if (!directory) throw new Error("Collect failed");
  print(directory);
  print("PRINTING_EXPORT_COMPLETE");
}
