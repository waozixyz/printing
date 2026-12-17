import type { BookPage } from "ziran/print/print";
/** One independent nested signature. No padding is inserted by this function. */
export function imposePart(
  pages: BookPage[],
  cover: BookPage[],
  reverse = false,
): {
  cover: BookPage[];
  fronts: BookPage[];
  backs: BookPage[];
  error?: string;
} {
  if (!pages.length || pages.length % 4)
    return {
      cover,
      fronts: [] as BookPage[],
      backs: [] as BookPage[],
      error: "pagination",
    };
  const fronts: BookPage[] = [],
    backs: BookPage[] = [];
  for (let k = 0; k < pages.length / 4; k++) {
    fronts.push(pages[pages.length - 1 - 2 * k], pages[2 * k]);
    const pair = [pages[2 * k + 1], pages[pages.length - 2 - 2 * k]];
    if (reverse) backs.unshift(...pair);
    else backs.push(...pair);
  }
  return { cover, fronts, backs };
}
