import {
  Button,
  IconButton,
  TextField,
  Checkbox,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  Alert
} from "ziran/mui/material";
import type { PrintSession } from "./session";
import { Settings2 } from "ziran/icons/lucide-react";
import type { PrintConfig, PrintPass } from "./model";
import { t } from "./locale";
import "./printing.css";

export function PrintButton(props: {
  session: PrintSession;
  label?: string;
  configure?: boolean;
}) {
  return (
    <IconButton
      aria-label={
        props.label ??
        t(props.session.locale(), props.configure ? "configure" : "print")
      }
      onClick={props.session.open}
    >
      {props.configure ? (
        <Settings2 />
      ) : (
        <svg width={24} height={24} viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M6 9V3h12v6M6 17H4V9h16v8h-2M6 14h12v7H6z"
            fill="none"
            stroke="currentColor"
            stroke-width={1.7}
          />
        </svg>
      )}
    </IconButton>
  );
}
function sketchContent(
  layout: PrintConfig["layout"],
  days: number,
  share: number,
  left: number,
  width: number
): string {
  const section = 76 / days;
  const inner = width - 8;
  const notes = layout === "notes" ? inner : layout === "tasks" ? 0 : Math.round(inner * share);
  const tasksLeft = left + 4 + (layout === "notes_tasks" ? notes + 3 : 0);
  const tasksWidth = left + width - 4 - tasksLeft;
  let d = "";
  for (let row = 0; row < days; row++) {
    const top = 4 + row * section;
    const first = top + 9;
    const last = top + section - 3;
    d += "M" + (left + 4) + " " + (top + 5) + "h" + Math.round(width * 0.35);
    if (notes > 0) {
      for (let y = first; y <= last; y += 3) {
        d += "M" + (left + 4) + " " + y + "h" + notes;
      }
    }
    if (layout !== "notes") {
      for (let y = first - 1; y + 4 <= last; y += 6) {
        d += "M" + tasksLeft + " " + y + "h4v4h-4zM" + (tasksLeft + 7) + " " + (y + 2) + "h" + (tasksWidth - 7);
      }
    }
    if (layout === "notes_tasks") {
      d += "M" + (left + 5.5 + notes) + " " + first + "V" + last;
    }
  }
  return d;
}

function PageSketch(props: {
  layout: PrintConfig["layout"];
  days: number;
  share: number;
  booklet?: boolean;
}) {
  const wide = props.booklet === true;
  const width = wide ? 112 : 56;
  const content = wide
    ? sketchContent(props.layout, props.days, props.share, 2, 56) +
      sketchContent(props.layout, props.days, props.share, 58, 56)
    : sketchContent(props.layout, props.days, props.share, 2, 56);
  return (
    <svg
      width={wide ? 68 : 36}
      height={52}
      viewBox={"0 0 " + (width + 4) + " 84"}
      aria-hidden="true"
      className="printing-sketch"
    >
      <path
        d={"M2 2h" + width + "v80h-" + width + "z"}
        fill="#ffffff"
        stroke="#8a8a8a"
        stroke-width={1.5}
      />
      {wide ? <path d="M58 2v80" stroke="#b5b5b5" stroke-width={1} /> : undefined}
      <path d={content} fill="none" stroke="#4d4d4d" stroke-width={1.2} />
    </svg>
  );
}

function Option(props: { sketch: unknown; label: string }) {
  return (
    <span className="printing-option">
      {props.sketch}
      <span>{props.label}</span>
    </span>
  );
}

export function PrintPanel(props: { session: PrintSession; children?: unknown }) {
  const session = props.session;
  if (!session.opened.value || !session.config.value)
    return <div onFrame={session.frame} />;
  const config = session.config.value,
    source = session.source();
  if (!source) return <div />;
  const text = (key: string) => t(session.locale(), key),
    plan = session.plan(),
    part = plan.parts[session.part.value];
  const patch = (change: Partial<PrintConfig>) => session.configure(change);
  function numeric(key: "lines" | "spacing" | "parts", label: string) {
    return (
      <TextField
        id={"printing-" + key}
        label={text(label)}
        value={String(config[key])}
        onChange={(event) => patch({ [key]: Number(event.target.value) })}
      />
    );
  }
  function toggle(
    key: "moons" | "southern" | "cover" | "marks" | "reverseBacks" | "includeCompleted",
    label: string
  ) {
    return (
      <label className="printing-toggle">
        <Checkbox
          id={"printing-" + key}
          checked={config[key]}
          onChange={(_, checked) => patch({ [key]: checked })}
        />
        <span>{text(label)}</span>
      </label>
    );
  }
  const selectedLists = config.content === "habits" ? source.habits : source.lists;
  const image =
    part && session.preview.value ? session.sideImage(session.side.value) : undefined;
  return (
    <Dialog open={true} onClose={() => session.close()} className="printing-dialog">
      <DialogTitle>{text("configure") + " · " + source.title}</DialogTitle>
      <DialogContent>
        {props.children}
        <section className="printing-layout" onFrame={session.frame}>
          <div className="printing-settings mui-stack">
            {source.kind === "diary" && source.entry ? (
              <div className="printing-choices">
                <Button
                  id="printing-new-pages"
                  variant={config.content !== "entries" ? "contained" : "outlined"}
                  aria-pressed={config.content !== "entries"}
                  onClick={() => patch({ content: "blank" })}
                >
                  {text("new_pages")}
                </Button>
                <Button
                  id="printing-my-entries"
                  variant={config.content === "entries" ? "contained" : "outlined"}
                  aria-pressed={config.content === "entries"}
                  onClick={() => patch({ content: "entries", layout: "notes" })}
                >
                  {text("my_entries")}
                </Button>
              </div>
            ) : undefined}
            {source.kind === "diary" ? (
              <div className="printing-fields">
                <TextField
                  id="printing-start"
                  label={text("start")}
                  value={config.start}
                  onChange={(event) => patch({ start: event.target.value })}
                />
                <TextField
                  id="printing-end"
                  label={text("end")}
                  value={config.end}
                  onChange={(event) => patch({ end: event.target.value })}
                />
              </div>
            ) : undefined}
            {source.kind === "diary" ? (
              <div className="mui-stack">
                <Typography component="h3">{text("days")}</Typography>
                <div className="printing-choices printing-examples">
                  {[1, 2, 3, 4].map((value) => (
                    <Button
                      key={value}
                      id={"printing-days-" + value}
                      variant={config.daysPerPage === value ? "contained" : "outlined"}
                      aria-pressed={config.daysPerPage === value}
                      onClick={() => patch({ daysPerPage: value })}
                    >
                      <Option
                        sketch={
                          <PageSketch
                            layout={config.layout}
                            days={value}
                            share={config.notesShare}
                          />
                        }
                        label={String(value)}
                      />
                    </Button>
                  ))}
                </div>
              </div>
            ) : undefined}
            {source.kind !== "book" ? (
              <div className="mui-stack">
                {config.content !== "entries" ? (
                <>
                <Typography component="h3">{text("page_layout")}</Typography>
                <div className="printing-choices printing-examples">
                  {(["notes", "notes_tasks", "tasks"] as const).map((value) => (
                    <Button
                      key={value}
                      variant={config.layout === value ? "contained" : "outlined"}
                      aria-pressed={config.layout === value}
                      onClick={() => patch({ layout: value })}
                    >
                      <Option
                        sketch={
                          <PageSketch
                            layout={value}
                            days={source.kind === "diary" ? config.daysPerPage : 1}
                            share={config.notesShare}
                          />
                        }
                        label={text(value)}
                      />
                    </Button>
                  ))}
                </div>
                {config.layout === "notes_tasks" ? (
                  <div className="printing-choices printing-examples">
                    <span>{text("notes_space")}</span>
                    {[0.25, 0.5, 0.75].map((value) => (
                      <Button
                        key={value}
                        variant={config.notesShare === value ? "contained" : "outlined"}
                        aria-pressed={config.notesShare === value}
                        onClick={() => patch({ notesShare: value })}
                      >
                        <Option
                          sketch={
                            <PageSketch
                              layout="notes_tasks"
                              days={source.kind === "diary" ? config.daysPerPage : 1}
                              share={value}
                            />
                          }
                          label={String(Math.round(value * 100)) + "%"}
                        />
                      </Button>
                    ))}
                  </div>
                ) : undefined}
                </>
                ) : undefined}
                <div className="printing-fields">
                  {numeric("lines", "lines")}
                  {numeric("spacing", "spacing")}
                </div>
                {config.content !== "entries" ? (
                <>
                <Typography component="h3">{text("prefill")}</Typography>
                <div className="printing-choices">
                  {(["blank", "lists", "habits"] as const).map((value) => (
                    <Button
                      key={value}
                      variant={config.content === value ? "contained" : "outlined"}
                      disabled={
                        (value === "habits" && !source.habits?.length) ||
                        (value === "lists" && !source.lists?.length)
                      }
                      aria-pressed={config.content === value}
                      onClick={() =>
                        patch({
                          content: value,
                          list: 0,
                          layout: value === "blank" ? config.layout : "notes_tasks"
                        })
                      }
                    >
                      {text(value)}
                    </Button>
                  ))}
                </div>
                {config.content !== "blank" ? (
                  <div className="printing-choices">
                    {selectedLists?.map((list, index) => (
                      <Button
                        key={index}
                        variant={index === config.list ? "contained" : "outlined"}
                        aria-pressed={index === config.list}
                        onClick={() => patch({ list: index })}
                      >
                        {list.title}
                      </Button>
                    ))}
                  </div>
                ) : undefined}
                <label className="printing-extra">
                  <span>{text("add_tasks")}</span>
                  <textarea
                    id="printing-extra-tasks"
                    rows={3}
                    value={config.taskText}
                    onChange={(event: { target: { value: string } }) =>
                      patch({ taskText: event.target.value })
                    }
                  />
                </label>
                {config.content === "lists"
                  ? toggle("includeCompleted", "completed")
                  : undefined}
                </>
                ) : undefined}
              </div>
            ) : undefined}
            {!source.book?.pages[0]?.poster ? (
              <div className="printing-fields">{numeric("parts", "parts")}</div>
            ) : undefined}
            {!source.book?.pages[0]?.poster ? (
              <>
                <div className="printing-choices printing-examples">
                  <Button
                    variant={config.booklet ? "contained" : "outlined"}
                    onClick={() => patch({ booklet: true, turns: 1 })}
                  >
                    <Option
                      sketch={
                        <PageSketch
                          layout={config.layout}
                          days={source.kind === "diary" ? config.daysPerPage : 1}
                          share={config.notesShare}
                          booklet={true}
                        />
                      }
                      label={text("booklet")}
                    />
                  </Button>
                  <Button
                    variant={!config.booklet ? "contained" : "outlined"}
                    onClick={() => patch({ booklet: false, turns: 0 })}
                  >
                    <Option
                      sketch={
                        <PageSketch
                          layout={config.layout}
                          days={source.kind === "diary" ? config.daysPerPage : 1}
                          share={config.notesShare}
                        />
                      }
                      label={text("a4")}
                    />
                  </Button>
                </div>
                {toggle("cover", "cover")}
                {config.cover ? (
                  <div className="printing-choices">
                    {(["white", "blue", "yellow"] as const).map((stock) => (
                      <Button
                        key={stock}
                        variant={
                          config.stock === stock && session.stockConfirmed.value
                            ? "contained"
                            : "outlined"
                        }
                        aria-pressed={config.stock === stock}
                        onClick={() => patch({ stock })}
                      >
                        {text(stock)}
                      </Button>
                    ))}
                  </div>
                ) : undefined}
              </>
            ) : undefined}
            {config.cover && !session.stockConfirmed.value ? (
              <Alert severity="info">{text("choose_stock")}</Alert>
            ) : undefined}
            {source.kind === "diary" ? (
              <div>
                {toggle("moons", "moon")}
                {toggle("southern", "southern")}
              </div>
            ) : undefined}
            {!source.book?.pages[0]?.poster ? (
              <>
                <div>
                  {toggle("marks", "marks")}
                  {config.booklet ? toggle("reverseBacks", "reverse") : undefined}
                </div>
              </>
            ) : undefined}
          </div>
          <div className="printing-preview mui-stack">
            {!session.preview.value ? (
              <Button
                onClick={() => {
                  session.preview.value = true;
                }}
              >
                {text("preview")}
              </Button>
            ) : undefined}
            {plan.error ? (
              <Alert severity="error">{text(plan.error)}</Alert>
            ) : undefined}
            <div className="printing-choices">
              {plan.parts.map((binding, index) => (
                <Button
                  key={index}
                  variant={session.part.value === index ? "contained" : "outlined"}
                  onClick={() => session.selectPart(index)}
                >
                  {text("part") + " " + (index + 1)}
                </Button>
              ))}
            </div>
            {part ? (
              <Typography variant="body2">
                {String(part.pages.length) +
                  " " +
                  text("pages") +
                  " · " +
                  String(config.booklet ? part.pages.length / 4 : part.pages.length) +
                  " " +
                  text("sheets") +
                  " · " +
                  String(part.notesPages) +
                  " " +
                  text("notes_pages") +
                  " · " +
                  String(part.blankPages) +
                  " " +
                  text("blank_pages")}
              </Typography>
            ) : undefined}
            <div className="printing-choices">
              {(["cover", "fronts", "backs"] as PrintPass[])
                .filter((pass) => !!part?.[pass].length)
                .map((pass) => (
                  <Button
                    key={pass}
                    variant={session.pass.value === pass ? "contained" : "outlined"}
                    aria-pressed={session.pass.value === pass}
                    onClick={() => session.selectPass(pass)}
                  >
                    {text(pass)}
                  </Button>
                ))}
            </div>
            {part && session.preview.value ? (
              <div
                className="printing-preview-paper"
                style={
                  session.pass.value === "cover"
                    ? "background:" +
                      (config.stock === "blue"
                        ? "#83b2d2"
                        : config.stock === "yellow"
                          ? "#f4dd80"
                          : "white")
                    : "background:white"
                }
              >
                {image ? (
                  <img
                    src={image}
                    alt={text("preview")}
                    style="width:100%;height:auto;object-fit:contain"
                  />
                ) : (
                  <p role="status">{text("preview_error")}</p>
                )}
              </div>
            ) : undefined}
            <div className="printing-choices">
              <Button
                disabled={session.side.value <= 0}
                onClick={() => {
                  session.side.value--;
                }}
              >
                {text("previous")}
              </Button>
              <span>
                {session.sides()
                  ? String(session.side.value + 1) + " / " + session.sides()
                  : "0"}
              </span>
              <Button
                disabled={session.side.value + 1 >= session.sides()}
                onClick={() => {
                  session.side.value++;
                }}
              >
                {text("next")}
              </Button>
              <Button onClick={() => patch({ turns: (config.turns + 1) % 4 })}>
                {text("rotate")}
              </Button>
            </div>
            <Typography variant="body2">{text("instructions")}</Typography>
            {session.status.value ? (
              <Typography role="status" variant="body2">
                {session.status.value}
              </Typography>
            ) : undefined}
          </div>
        </section>
      </DialogContent>
      <DialogActions className="printing-actions">
        <Button onClick={() => session.close()}>{text("close")}</Button>
        <Button
          disabled={!!plan.error || (config.cover && !session.stockConfirmed.value)}
          onClick={() => session.exportDirectory()}
        >
          {text("export")}
        </Button>
        <Button
          disabled={
            !!plan.error ||
            !session.sides() ||
            (config.cover && !session.stockConfirmed.value)
          }
          onClick={session.revealPass}
        >
          {text("open_pdf")}
        </Button>
        <Button
          variant="contained"
          disabled={
            !!plan.error ||
            !session.sides() ||
            (config.cover && !session.stockConfirmed.value)
          }
          onClick={session.printPass}
        >
          {text("print_pass")}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
