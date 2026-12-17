import { print } from "ziran";
import { PrintPanel } from "../panel";
import { createPrintSession } from "../session";

export function main() {
  const session = createPrintSession(() => ({
    kind: "diary",
    id: "configuration-preview-test",
    title: "Diary"
  }));
  let previews = 0;
  session.sideImage = () => {
    previews++;
    return undefined;
  };
  session.open();
  PrintPanel({ session });
  if (previews !== 0 || session.preview.value) {
    throw new Error("Configuration rendered a preview before it was requested");
  }
  session.preview.value = true;
  PrintPanel({ session });
  if (previews !== 1) throw new Error("Explicit preview was not rendered");
  session.close();
  session.open();
  PrintPanel({ session });
  if (previews !== 1 || session.preview.value) {
    throw new Error("Reopening configuration retained an unsolicited preview");
  }
  session.close();
  print("PASS print configuration defers preview until requested and resets on reopen");
}
