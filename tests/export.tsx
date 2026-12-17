// Actual PDFs and physical-side previews; no printer or desktop viewer is opened.
import { print } from "ziran";
import { createPrintSession } from "../session";
import printFont from "../print-font.bin";
import { main as verifyConfiguration } from "./configuration";

function verifyOutput() {
  const book = createPrintSession(() => ({
    kind: "book",
    id: "stock-confirmation-regression",
    title: "Stock confirmation",
    book: { pages: [{ caption: "Chapter" }], font: printFont }
  }));
  book.open();
  if (!book.frame() || book.frame())
    throw new Error("Opening must request one redraw and then become idle");
  if (book.stockConfirmed.value || book.exportDirectory() !== undefined)
    throw new Error("Book cover stock must be selected before exporting");
  book.configure({ stock: "blue" });
  if (!book.frame() || book.frame())
    throw new Error("Changing stock must request one redraw and then become idle");
  if (!book.stockConfirmed.value)
    throw new Error("Choosing book cover stock was not accepted");
  book.close();
  book.open();
  if (book.stockConfirmed.value)
    throw new Error("Book stock selection must be confirmed on each opening");
  book.close();
  const session = createPrintSession(() => ({
    kind: "diary",
    id: "native-export-regression",
    title: "December diary",
    range: { start: "2026-12-18", end: "2026-12-31" },
    habits: [
      {
        title: "Habits",
        items: [
          { text: "Read", checked: true },
          { text: "Walk", checked: true }
        ]
      }
    ]
  }));
  session.open();
  session.configure({
    start: "2026-12-18",
    end: "2026-12-31",
    daysPerPage: 2,
    parts: 3,
    layout: "notes_tasks",
    content: "habits",
    lines: 10,
    spacing: 7,
    cover: true,
    booklet: true,
    turns: 1
  });
  if (session.plan().error) throw new Error("Invalid proof plan");
  for (let part = 0; part < 3; part++) {
    session.selectPart(part);
    for (const pass of ["cover", "fronts", "backs"] as const) {
      session.selectPass(pass);
      if (!session.sideImage(0))
        throw new Error("Missing physical preview " + part + ":" + pass);
    }
  }
  const path = session.exportDirectory();
  if (!path)
    throw new Error("Native PDF booklet export failed: " + session.status.value);
  if (path !== session.exportDirectory())
    throw new Error("Export snapshot path changed");
  print(JSON.stringify({ directory: path, parts: 3, passes: 9 }));
  print("PRINTING_EXPORT_COMPLETE");
}

let complete = false;
function frame() {
  if (!complete) {
    complete = true;
    try {
      verifyConfiguration();
      verifyOutput();
    } catch (error) {
      print("FAIL Printing export: " + String(error));
      print("PRINTING_EXPORT_COMPLETE");
    }
  }
  return false;
}
export default (
  <window title="Printing export regression" w={300} h={200}>
    <main onFrame={frame}>PDF export regression</main>
  </window>
);
