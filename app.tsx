import { signal } from "ziran";
import { Button } from "ziran/mui/material";
import { createPrintSession, PrintPanel, PrintButton } from "./embedded";
import { t } from "./locale";
import "ziran/mui/palette.css";
import "ziran/mui/foundation.css";
import "ziran/mui/layout.css";
const kind = signal<"diary" | "lists">("diary");
const session = createPrintSession(() => ({
  kind: kind.value,
  id: "standalone:" + kind.value,
  title: t(0, kind.value === "diary" ? "notes" : "lists"),
  lists:
    kind.value === "lists" ? [{ title: t(0, "lists"), items: [] }] : undefined,
  range: { start: "2027-01-01", end: "2027-01-31" },
}));
export default (
  <window title="Printing" w={1050} h={820}>
    <main
      className="mui mui-stack"
      style="padding:24px"
      onFrame={session.frame}
    >
      <h1>Printing</h1>
      <div className="mui-row">
        <Button
          variant={kind.value === "diary" ? "contained" : "outlined"}
          onClick={() => {
            session.close();
            kind.value = "diary";
          }}
        >
          Diary
        </Button>
        <Button
          variant={kind.value === "lists" ? "contained" : "outlined"}
          onClick={() => {
            session.close();
            kind.value = "lists";
          }}
        >
          {t(0, "lists")}
        </Button>
        <PrintButton session={session} />
      </div>
      <PrintPanel session={session} />
    </main>
  </window>
);
