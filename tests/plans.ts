// Runs through the native portable image; never submits a print job.
import { print } from "ziran";
import { buildPlan, defaultConfig } from "../templates";
import { dateRange, moonPhase, parseDate } from "../calendar";
import type { PrintSource, PrintPlan } from "../model";
import { dateLabel } from "../locale";

function check(ok: boolean, label: string) {
  if (!ok) throw new Error("Printing: " + label);
  print("PASS Printing: " + label);
}
function nesting(plan: PrintPlan) {
  for (const part of plan.parts) {
    const n = part.pages.length;
    check(
      n % 4 === 0 &&
        part.fronts.length === n / 2 &&
        part.backs.length === n / 2,
      "independent signature size",
    );
    for (let k = 0; k < n / 4; k++) {
      check(
        part.fronts[k * 2] === part.pages[n - 1 - k * 2] &&
          part.fronts[k * 2 + 1] === part.pages[k * 2] &&
          part.backs[k * 2] === part.pages[k * 2 + 1] &&
          part.backs[k * 2 + 1] === part.pages[n - 2 - k * 2],
        "matching front and back sheet nesting",
      );
    }
  }
}
export function main() {
  const names = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];
  check(
    dateRange("2026-12-18", "2026-12-31")!.every((date, index) =>
      dateLabel(0, date).startsWith(names[(index + 4) % 7] + ", "),
    ) &&
      dateRange("2027-01-01", "2027-01-31")!.every((date, index) =>
        dateLabel(0, date).startsWith(names[(index + 4) % 7] + ", "),
      ) &&
      dateLabel(0, 20280229) === "Tuesday, 2028-02-29",
    "all December and January weekdays and leap-day label",
  );
  const source: PrintSource = {
    kind: "diary",
    id: "fixture",
    title: "Diary",
    range: { start: "2026-12-18", end: "2026-12-31" },
    habits: [
      {
        title: "Habits",
        items: [
          { text: "Walk", checked: true },
          { text: "Read", checked: true },
        ],
      },
    ],
  };
  const config = defaultConfig(source);
  let plan = buildPlan(source, config);
  check(
    !plan.error &&
      plan.days === 14 &&
      plan.parts.length === 1 &&
      plan.parts[0].pages.length === 8 &&
      plan.parts[0].notesPages === 1,
    "December fourteen days, two days per A5, two body sheets",
  );
  check(plan.parts[0].cover.length === 2, "separate double-sided cover sheet");
  nesting(plan);
  const january = { ...config, start: "2027-01-01", end: "2027-01-31" };
  plan = buildPlan(source, january);
  check(
    !plan.error && plan.days === 31 && plan.parts[0].pages.length === 16,
    "January thirty-one dates, sixteen A5 pages",
  );
  plan = buildPlan(source, { ...january, parts: 3 });
  nesting(plan);
  check(
    plan.parts.length === 3 && plan.parts.every((p) => p.cover.length === 2),
    "three independently covered parts",
  );
  const coverDates = plan.parts.map(
    (p) => p.cover[1].rules?.map((section) => section.heading).join("\n") ?? "",
  );
  check(
    coverDates[0].includes("2027-01-01 — 2027-01-10") &&
      coverDates[1].includes("2027-01-11 — 2027-01-20") &&
      coverDates[2].includes("2027-01-21 — 2027-01-31"),
    "part covers describe only their own dates",
  );
  const dated = plan.parts
    .flatMap((p) => p.pages)
    .flatMap((p) => p.rules ?? [])
    .map((p) => p.heading ?? "")
    .filter((p) => /^2027-/.test(p));
  check(
    dated.length === 31 && new Set(dated).size === 31,
    "date coverage without duplicates across parts",
  );
  plan = buildPlan(source, {
    ...config,
    content: "habits",
    layout: "notes_tasks",
  });
  const sections = plan.parts[0].pages[0].rules!;
  check(
    sections.length === 2 &&
      sections.every(
        (p) =>
          p.tasks?.length === 2 &&
          p.tasks[0].text === "Walk" &&
          p.tasks.every((t) => !t.checked),
      ),
    "actual habit names with fresh checks for both days",
  );
  check(
    buildPlan(source, { ...config, content: "lists" }).error === "source",
    "unavailable prefill rejected explicitly",
  );
  check(
    buildPlan(source, {
      ...config,
      content: "habits",
      layout: "notes_tasks",
      lines: 1,
    }).error === "tasks_overflow",
    "too many habits never truncated",
  );
  check(
    buildPlan(source, { ...config, daysPerPage: 4 }).error === "space",
    "crowded writing rows rejected",
  );
  check(
    buildPlan(source, { ...config, notesShare: NaN }).error === "invalid",
    "nonfinite configuration rejected",
  );
  check(
    parseDate("2027-02-29") === undefined &&
      dateRange("2028-02-28", "2028-03-01")?.length === 3,
    "Gregorian leap dates validated",
  );
  check(
    Math.abs(moonPhase(20261223) - 0.5) < 0.02 &&
      Math.abs(moonPhase(20270122) - 0.5) < 0.02,
    "December and January full moon icons",
  );
  const reverse = buildPlan(source, { ...config, reverseBacks: true }).parts[0];
  const normal = buildPlan(source, config).parts[0];
  check(
    JSON.stringify(reverse.backs.slice(0, 2)) ===
      JSON.stringify(normal.backs.slice(-2)),
    "back reversal preserves whole sheet pairs",
  );
  print("PASS Printing plan regression suite");
}
