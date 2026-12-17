import type { BookPage, BookRuleSection } from "ziran/print/print";
import { imposePart } from "./imposition";
import { dateRange, isoDate, moonPhase } from "./calendar";
import type { PrintSource, PrintConfig, PrintPlan } from "./model";

export function defaultConfig(source: PrintSource): PrintConfig {
  return {
    start: source.range?.start ?? "2027-01-01",
    end: source.range?.end ?? "2027-01-31",
    daysPerPage: 2,
    lines: 10,
    spacing: 7,
    layout: source.kind === "lists" ? "tasks" : "notes",
    notesShare: 0.5,
    content: source.kind === "lists" ? "lists" : "blank",
    list: 0,
    taskText: "",
    includeCompleted: false,
    moons: source.kind === "diary",
    southern: true,
    cover: !source.book?.pages[0]?.poster,
    stock: "white",
    parts: 1,
    booklet: !source.book?.pages[0]?.poster,
    turns: source.book?.pages[0]?.poster ? 0 : 1,
    marks: !source.book?.pages[0]?.poster,
    reverseBacks: false,
  };
}
function notePage(title: string, lines: number, spacing: number): BookPage {
  return {
    caption: "",
    hideFolio: true,
    rules: [
      {
        x: 14,
        y: 12,
        width: 122.5,
        height: 190,
        heading: title,
        lines,
        spacing,
        columns: "notes",
      },
    ],
  };
}
function selectedTasks(source: PrintSource, config: PrintConfig) {
  const collections =
    config.content === "habits" ? source.habits : source.lists;
  const selected = collections?.[config.list];
  const tasks =
    config.content === "blank" || config.content === "entries"
      ? []
      : (selected?.items ?? []);
  const filtered =
    config.content === "habits"
      ? tasks.map((item) => ({ ...item, checked: false }))
      : tasks.filter((item) => config.includeCompleted || !item.checked);
  return [
    ...filtered,
    ...config.taskText
      .split("\n")
      .filter((text) => text.trim() !== "")
      .map((text) => ({ text: text.trim(), checked: false })),
  ];
}
function entryText(markdown: string): string {
  const rows: string[] = [];
  for (const line of markdown.split("\n")) {
    if (line.includes("![")) continue;
    let text = line.split("**").join("").split("__").join("");
    while (text.startsWith("#")) text = text.slice(1);
    rows.push(text.trim());
  }
  return rows.join("\n").trim();
}
function entryRows(text: string, limit: number): string[] {
  const rows: string[] = [];
  for (const paragraph of text.split("\n")) {
    let row = "";
    for (const word of paragraph.split(" ")) {
      if (word === "") continue;
      let rest = word;
      while (rest.length > limit) {
        if (row !== "") rows.push(row);
        row = "";
        rows.push(rest.slice(0, limit));
        rest = rest.slice(limit);
      }
      if (row === "") row = rest;
      else if (row.length + 1 + rest.length <= limit) row += " " + rest;
      else {
        rows.push(row);
        row = rest;
      }
    }
    rows.push(row);
  }
  while (rows.length > 0 && rows[rows.length - 1] === "") rows.pop();
  return rows;
}
function coverPage(title: string, subtitle: string): BookPage {
  return {
    caption: "",
    hideFolio: true,
    cover: true,
    rules: (title + "\n" + subtitle).split("\n").map((heading, index) => ({
      x: 18,
      y: 65 + index * 10,
      width: 112.5,
      height: 8,
      heading,
      lines: 0,
      columns: "notes" as const,
    })),
  };
}
export function buildPlan(
  source: PrintSource,
  config: PrintConfig,
  dateLabel: (date: number) => string = isoDate,
  notesLabel = "Notes",
  tasksLabel = "To-do",
): PrintPlan {
  const poster = !!source.book?.pages[0]?.poster;
  const error = (reason: string): PrintPlan => ({
    parts: [],
    days: 0,
    error: reason,
  });
  if (
    !["notes", "notes_tasks", "tasks"].includes(config.layout) ||
    !["blank", "lists", "habits", "entries"].includes(config.content) ||
    (config.content === "entries" && (source.kind !== "diary" || !source.entry)) ||
    !["white", "blue", "yellow"].includes(config.stock) ||
    !Number.isInteger(config.list) ||
    config.list < 0 ||
    !Number.isFinite(config.spacing) ||
    !Number.isFinite(config.notesShare) ||
    !Number.isInteger(config.turns) ||
    config.turns < 0 ||
    config.turns > 3 ||
    !Number.isInteger(config.parts) ||
    config.parts < 1 ||
    config.parts > 12 ||
    !Number.isInteger(config.daysPerPage) ||
    ![1, 2, 3, 4].includes(config.daysPerPage) ||
    !Number.isInteger(config.lines) ||
    config.lines < 1 ||
    config.lines > 40 ||
    config.spacing < 4 ||
    config.spacing > 12 ||
    config.notesShare < 0.2 ||
    config.notesShare > 0.8
  )
    return error("invalid");
  if (
    config.content !== "blank" &&
    config.content !== "entries" &&
    !(config.content === "habits" ? source.habits : source.lists)?.[config.list]
  )
    return error("source");
  if (
    poster &&
    (config.cover || config.booklet || config.parts !== 1 || config.marks)
  )
    return error("invalid");
  let pages: BookPage[] = [],
    days = 0;
  const dates =
    source.kind === "diary" ? dateRange(config.start, config.end) : undefined;
  const tasks = selectedTasks(source, config);
  if (source.kind === "book") {
    if (!source.book?.pages.length) return error("source");
    pages = source.book.pages
      .filter((page) => !page.cover)
      .map((page) => ({ ...page }));
  } else if (source.kind === "diary") {
    if (!dates?.length) return error("dates");
    days = dates.length;
    const height = 200 / config.daysPerPage;
    if (26 + (config.lines - 1) * config.spacing > height - 10)
      return error("space");
    if (config.layout !== "notes" && tasks.length > config.lines)
      return error("tasks_overflow");
    if (config.content === "entries") {
      const slots: { date: number; body: string }[] = [];
      days = 0;
      for (const date of dates) {
        const text = entryText(source.entry?.(date) ?? "");
        if (text === "") continue;
        days++;
        const rows = entryRows(text, Math.floor(122.5 / 2));
        for (let at = 0; at < rows.length; at += config.lines)
          slots.push({ date, body: rows.slice(at, at + config.lines).join("\n") });
      }
      if (slots.length === 0) return error("no_entries");
      for (let i = 0; i < slots.length; i += config.daysPerPage) {
        const sections: BookRuleSection[] = [];
        for (let slot = 0; slot < config.daysPerPage; slot++) {
          const entry = slots[i + slot];
          sections.push({
            x: 14,
            y: 12 + slot * height,
            width: 122.5,
            height: height - 10,
            heading: entry === undefined ? notesLabel : dateLabel(entry.date),
            lines: config.lines,
            spacing: config.spacing,
            columns: "notes",
            body: entry?.body,
            moon:
              entry !== undefined && config.moons ? moonPhase(entry.date) : undefined,
          });
        }
        pages.push({ caption: "", hideFolio: true, rules: sections });
      }
    } else for (let i = 0; i < dates.length; i += config.daysPerPage) {
      const sections: BookRuleSection[] = [];
      for (let half = 0; half < config.daysPerPage; half++) {
        const date = dates[i + half];
        const section: BookRuleSection = {
          x: 14,
          y: 12 + half * height,
          width: 122.5,
          height: height - 10,
          heading: date === undefined ? notesLabel : dateLabel(date),
          lines: config.lines,
          spacing: config.spacing,
          columns: config.layout,
          notesLabel,
          tasksLabel,
          tasks: config.layout === "notes" ? undefined : tasks,
          moon:
            date !== undefined && config.moons ? moonPhase(date) : undefined,
        };
        // The native rule painter shares this fraction with scan region detection.
        section.notesShare = config.notesShare;
        sections.push(section);
      }
      pages.push({ caption: "", hideFolio: true, rules: sections });
    }
  } else {
    if (26 + (config.lines - 1) * config.spacing > 180) return error("space");
    const count = Math.max(1, Math.ceil(tasks.length / config.lines));
    for (let i = 0; i < count; i++) {
      const section: BookRuleSection = {
        x: 14,
        y: 12,
        width: 122.5,
        height: 190,
        heading: source.title,
        lines: config.lines,
        spacing: config.spacing,
        columns: config.layout,
        notesLabel,
        tasksLabel,
        tasks: tasks.slice(i * config.lines, (i + 1) * config.lines),
      };
      section.notesShare = config.notesShare;
      pages.push({ caption: "", hideFolio: true, rules: [section] });
    }
  }
  if (!pages.length || config.parts > pages.length) return error("invalid");
  const result: PrintPlan = { parts: [], days };
  let folio = 1;
  for (let part = 0; part < config.parts; part++) {
    const first = Math.floor((part * pages.length) / config.parts),
      last = Math.floor(((part + 1) * pages.length) / config.parts);
    const body: BookPage[] = [];
    let blanks = 0,
      notes = 0;
    for (const page of pages.slice(first, last)) {
      if (page.rightHand && body.length % 2) {
        body.push({
          caption: "",
          blank: true,
          hideFolio: true,
          folio: folio++,
        });
        blanks++;
      }
      body.push({ ...page, folio: folio++, cover: false });
    }
    if (config.booklet)
      while (body.length % 4) {
        body.push({ ...notePage(notesLabel, 24, 7), folio: folio++ });
        notes++;
      }
    const range =
      source.kind === "diary"
        ? isoDate(dates![first * config.daysPerPage]) +
          " — " +
          isoDate(
            dates![Math.min(dates!.length, last * config.daysPerPage) - 1],
          )
        : String(first + 1) + " — " + last;
    const subtitle =
      (config.parts > 1 ? String(part + 1) + " / " + config.parts + "\n" : "") +
      range;
    const title =
      source.title +
      (config.parts > 1 ? " " + String(part + 1) + " / " + config.parts : "");
    let cover: BookPage[] = [];
    if (config.cover) {
      const originals = source.book?.pages.filter((page) => page.cover) ?? [];
      const front = originals[0],
        back = originals[1];
      cover = [
        back
          ? { ...back, caption: back.caption, hideFolio: true, cover: true }
          : source.kind === "book"
            ? { caption: "", blank: true, hideFolio: true, cover: true }
            : coverPage(source.title, range),
        front
          ? {
              ...front,
              caption:
                front.caption + (config.parts > 1 ? "\n" + subtitle : ""),
              hideFolio: true,
              cover: true,
            }
          : coverPage(source.title, subtitle),
      ];
    }
    if (config.booklet) {
      const plan = imposePart(body, cover, config.reverseBacks);
      if (plan.error) return error(plan.error);
      result.parts.push({
        title,
        pages: body,
        cover,
        fronts: plan.fronts,
        backs: plan.backs,
        notesPages: notes,
        blankPages: blanks,
        first: first + 1,
        last,
      });
    } else
      result.parts.push({
        title,
        pages: body,
        cover,
        fronts: body,
        backs: [],
        notesPages: 0,
        blankPages: blanks,
        first: first + 1,
        last,
      });
  }
  return result;
}
