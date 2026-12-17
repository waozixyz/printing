import { parseJson, readData, signal, writeData } from "ziran";
import { isObject } from "ziran/json/json";
import type { Resource } from "ziran";
import {
  exportBookPdf,
  previewBookSide,
  printBookPdf,
  collectPrintFiles,
  openPrintPdf
} from "ziran/print/print";
import type { BookLayout, BookPage } from "ziran/print/print";
import printFont from "./print-font.bin";
import { buildPlan, defaultConfig } from "./templates";
import type { PrintConfig, PrintPass, PrintSource, PrintPlan } from "./model";
import { dateLabel, t } from "./locale";

export function createPrintSession(
  source: () => PrintSource | undefined,
  options: {
    locale?: () => number;
    font?: Resource;
    onClose?: () => void;
  } = {}
) {
  const opened = signal(false),
    preview = signal(false),
    config = signal<PrintConfig | undefined>(undefined),
    part = signal(0),
    pass = signal<PrintPass>("fronts"),
    side = signal(0),
    status = signal(""),
    stockConfirmed = signal(false);
  let current: PrintSource | undefined,
    identity = "",
    directory = "";
  const images = new Map<string, Resource>();
  let renderedOpen = false,
    renderedPreview = false,
    renderedConfig: PrintConfig | undefined,
    renderedPart = 0,
    renderedPass: PrintPass = "fronts",
    renderedSide = 0,
    renderedStatus = "",
    renderedStock = false;
  const locale = () => options.locale?.() ?? 0;
  const key = (value: PrintSource) => value.kind + ":" + value.id;
  function close() {
    opened.value = false;
    preview.value = false;
    current = undefined;
    identity = "";
    images.clear();
    directory = "";
    status.value = "";
    options.onClose?.();
  }
  function open() {
    const value = source();
    if (!value) return;
    current = value;
    preview.value = false;
    stockConfirmed.value = value.kind !== "book" || !!value.book?.pages[0]?.poster;
    identity = key(value);
    const defaults = defaultConfig(value),
      stored = readData<string>("printing", identity, "");
    const saved = stored ? parseJson(stored).value : undefined;
    let valid = isObject(saved);
    if (isObject(saved))
      for (const property of Object.keys(defaults)) {
        const expected = defaults[property as keyof PrintConfig],
          actual = saved[property];
        if (
          typeof actual !== typeof expected ||
          (typeof actual === "number" && !Number.isFinite(actual))
        )
          valid = false;
      }
    config.value = valid ? (saved as unknown as PrintConfig) : defaults;
    part.value = 0;
    pass.value = config.value.cover ? "cover" : "fronts";
    side.value = 0;
    status.value = stored && !valid ? t(locale(), "invalid") : "";
    directory = "";
    images.clear();
    opened.value = true;
  }
  function frame() {
    if (opened.value) {
      const value = source();
      if (!value || key(value) !== identity) close();
    }
    const changed =
      renderedOpen !== opened.value ||
      renderedPreview !== preview.value ||
      renderedConfig !== config.value ||
      renderedPart !== part.value ||
      renderedPass !== pass.value ||
      renderedSide !== side.value ||
      renderedStatus !== status.value ||
      renderedStock !== stockConfirmed.value;
    renderedOpen = opened.value;
    renderedPreview = preview.value;
    renderedConfig = config.value;
    renderedPart = part.value;
    renderedPass = pass.value;
    renderedSide = side.value;
    renderedStatus = status.value;
    renderedStock = stockConfirmed.value;
    return changed;
  }
  function configure(patch: Partial<PrintConfig>) {
    if (!current || !config.value) return;
    config.value = { ...config.value, ...patch };
    if (patch.stock !== undefined) stockConfirmed.value = true;
    writeData("printing", identity, JSON.stringify(config.value));
    directory = "";
    images.clear();
    side.value = 0;
    status.value = "";
    if (!config.value.cover && pass.value === "cover") pass.value = "fronts";
  }
  let cachedConfig: PrintConfig | undefined,
    cachedSource: PrintSource | undefined,
    cachedLocale = -1,
    cachedPlan: PrintPlan | undefined;
  function plan(): PrintPlan {
    const language = locale();
    if (
      cachedPlan &&
      cachedConfig === config.value &&
      cachedSource === current &&
      cachedLocale === language
    )
      return cachedPlan;
    cachedConfig = config.value;
    cachedSource = current;
    cachedLocale = language;
    cachedPlan =
      current && config.value
        ? buildPlan(
            current,
            config.value,
            (date) => dateLabel(language, date),
            t(language, "notes"),
            t(language, config.value.content === "habits" ? "habits" : "tasks")
          )
        : { parts: [], days: 0, error: "source" };
    return cachedPlan;
  }
  function settings(): BookLayout {
    const value = config.value;
    return {
      paper: value?.booklet ? "A5" : "A4",
      landscape: !!current?.book?.pages[0]?.poster,
      booklet: value?.booklet ?? true,
      staples: value?.marks ?? true,
      simplex: true,
      turns: value?.turns ?? 1,
      moonSouthern: value?.southern ?? true
    };
  }
  function pages(): BookPage[] {
    const binding = plan().parts[part.value];
    if (!binding) return [];
    return binding[pass.value];
  }
  const slots = () => (config.value?.booklet ? 2 : 1);
  const sides = () => Math.ceil(pages().length / slots());
  const font = () => current?.book?.font ?? options.font ?? printFont;
  function sideImage(index: number): Resource | undefined {
    if (!opened.value || index < 0 || index >= sides()) return undefined;
    const id = part.value + ":" + pass.value + ":" + index;
    const cached = images.get(id);
    if (cached) return cached;
    const image = previewBookSide(
      pages().slice(index * slots(), (index + 1) * slots()),
      font(),
      {
        ...settings(),
        previewPaperColor:
          pass.value === "cover"
            ? config.value?.stock === "blue"
              ? "#83b2d2"
              : config.value?.stock === "yellow"
                ? "#f4dd80"
                : "#ffffff"
            : "#ffffff"
      }
    );
    if (image) {
      if (images.size >= 12) images.clear();
      images.set(id, image);
    }
    return image;
  }
  function selectPart(index: number) {
    part.value = index;
    side.value = 0;
    status.value = "";
  }
  function selectPass(value: PrintPass) {
    pass.value = value;
    side.value = 0;
    status.value = "";
  }
  function exportDirectory(): string | undefined {
    if (directory) return directory;
    if (config.value?.cover && !stockConfirmed.value) {
      status.value = t(locale(), "choose_stock");
      return undefined;
    }
    const result = plan();
    if (result.error || !current) {
      status.value = t(locale(), result.error ?? "source");
      return undefined;
    }
    const outputs: { path: string; part: number; pass: PrintPass }[] = [];
    for (let i = 0; i < result.parts.length; i++)
      for (const which of ["cover", "fronts", "backs"] as PrintPass[]) {
        const pages = result.parts[i][which];
        if (!pages.length) continue;
        const path = exportBookPdf(pages, result.parts[i].title, font(), settings());
        if (!path) {
          status.value = t(locale(), "failed");
          return undefined;
        }
        outputs.push({ path, part: i, pass: which });
      }
    if (!outputs.length) return undefined;
    const names = {
      cover: "01_cover.pdf",
      fronts: "02_body_fronts.pdf",
      backs: "03_body_backs.pdf"
    };
    const root = collectPrintFiles(
      outputs.map((output) => ({
        path: output.path,
        name: "part_" + (output.part + 1) + "/" + names[output.pass]
      })),
      current.title
    );
    if (!root) {
      status.value = t(locale(), "failed");
      return undefined;
    }
    directory = root;
    status.value = t(locale(), "exported") + ": " + directory;
    return directory;
  }
  function currentPath() {
    const root = exportDirectory();
    if (!root) return undefined;
    const names = {
      cover: "01_cover.pdf",
      fronts: "02_body_fronts.pdf",
      backs: "03_body_backs.pdf"
    };
    const path = root + "/part_" + (part.value + 1) + "/" + names[pass.value];
    return plan().parts[part.value]?.[pass.value].length ? path : undefined;
  }
  function revealPass() {
    const path = currentPath();
    if (!path) return;
    if (!openPrintPdf(path)) status.value = t(locale(), "failed");
  }
  function printPass() {
    const path = currentPath();
    if (!path) return;
    status.value = printBookPdf(path, current?.title ?? "", settings())
      ? t(locale(), "submitted")
      : t(locale(), "failed");
  }
  return {
    opened,
    preview,
    config,
    part,
    pass,
    side,
    status,
    stockConfirmed,
    locale,
    open,
    close,
    frame,
    configure,
    plan,
    settings,
    sideImage,
    sides,
    selectPart,
    selectPass,
    exportDirectory,
    revealPass,
    printPass,
    source: () => current
  };
}
export type PrintSession = ReturnType<typeof createPrintSession>;
