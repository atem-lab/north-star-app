// The workspaces page's one field (D-480, D-338's prompt): find one of yours, name a new one, or paste an invite code;
// the kit's Field and Button as they are everywhere. What it found drops under it, a row each, the picked one lit: the
// keys stay in the field (↑ ↓ pick, ↵ goes, ⌘↵ in a new tab); a row is pressed, never focused. Nothing typed, beside it
// `+ new` (a new tile at the head of the grid, its name typed on it) and `join` (a window for the code), D-506; a name
// or a code typed here still starts or asks.
import type { KeyboardEvent, Ref } from "react";
import type { WithId } from "../../data/hooks";
import type { Workspace } from "../../data/model";
import type { Visit } from "../../data/glance";
import { Button } from "../../ui/primitives/Button";
import { Field } from "../../ui/primitives/Field";
import { Hit } from "../../ui/primitives/PromptRow";
import { agoText, hueStyle } from "./glanceWords";
import styles from "./Workspaces.module.css";

export type Row =
  | { kind: "ws"; w: WithId<Workspace> }
  | { kind: "new"; name: string; again: boolean }
  | { kind: "code"; code: string };
export type Note = {
  text: string;
  tone?: "ok" | "warn";
  open?: string;
  asked?: string;
};

const rowKey = (r: Row) => (r.kind === "ws" ? r.w.id : r.kind);
const goWord = (r: Row | undefined) =>
  !r || r.kind === "new" ? "create" : r.kind === "ws" ? "open" : "ask to join";

export function WorkspaceFind({
  fieldRef,
  typed,
  onType,
  placeholder,
  maxLength,
  rows,
  pick,
  visits,
  hues,
  busy,
  note,
  onPick,
  onRun,
  onSubmit,
  onNew,
  onJoin,
  onKeyDown,
  onOpenNoted,
}: {
  // None on a first visit: nothing to find yet, only the two ways (the new tile is the page's prompt then).
  fieldRef?: Ref<HTMLInputElement | HTMLTextAreaElement | null>;
  typed: string;
  onType: (v: string) => void;
  placeholder: string;
  maxLength: number;
  rows: readonly Row[];
  pick: number;
  visits: Record<string, Visit>;
  hues: Map<string, string>;
  busy: boolean;
  note: Note | null;
  onPick: (i: number) => void;
  onRun: (r: Row) => void;
  onSubmit: () => void;
  onNew: () => void;
  // `+ new`: a new tile in the grid; `join`: the join window (D-506).
  onJoin: () => void;
  onKeyDown: (e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  onOpenNoted: (wid: string) => void;
}) {
  const q = typed.trim();
  return (
    <div className={styles.find}>
      <div className={styles.findRow}>
        {fieldRef && (
          <Field
            ref={fieldRef}
            value={typed}
            onChange={onType}
            label="Find a workspace, name a new one, or paste an invite code"
            placeholder={placeholder}
            maxLength={maxLength}
            onEnter={onSubmit}
            onEscape={() => onType("")}
            onKeyDown={onKeyDown}
            data-ws-prompt
            aria-controls={q ? "ws-found" : undefined}
            aria-activedescendant={
              q && rows[pick] ? `ws-found-${rowKey(rows[pick])}` : undefined
            }
          />
        )}
        {q ? (
          <Button size="md" tone="primary" working={busy} onClick={onSubmit}>
            {goWord(rows[pick])}
          </Button>
        ) : (
          // Nothing typed: a new one (a tile in the grid) and joining (a window), D-506.
          <span className={styles.findWays}>
            <Button size="md" tone="main" onClick={onNew} data-ws-new>
              + new
            </Button>
            <Button size="md" onClick={onJoin} data-ws-join>
              join
            </Button>
          </span>
        )}
      </div>
      {q && (
        <ul
          id="ws-found"
          className={styles.found}
          role="listbox"
          aria-label="Matches"
        >
          {rows.map((r, i) => (
            <li
              key={rowKey(r)}
              id={`ws-found-${rowKey(r)}`}
              role="option"
              aria-selected={i === pick}
              data-on={i === pick || undefined}
              style={r.kind === "ws" ? hueStyle(hues.get(r.w.id)) : undefined}
              onPointerEnter={() => onPick(i)}
              onClick={() => onRun(r)}
            >
              <strong>
                {r.kind === "ws" ? (
                  <Hit text={r.w.name} q={q} />
                ) : r.kind === "new" ? (
                  `Start “${r.name}”`
                ) : (
                  `Ask to join ${r.code}`
                )}
              </strong>
              <span>
                {r.kind === "ws"
                  ? visits[r.w.id]?.visited
                    ? `you were there ${agoText(visits[r.w.id].visited!)}`
                    : "not opened yet"
                  : r.kind === "new"
                    ? r.again
                      ? "you have one by this name already; this makes another"
                      : "a new workspace, on an empty canvas"
                    : "an owner lets you in; it waits on this page until then"}
              </span>
            </li>
          ))}
        </ul>
      )}
      {note && (
        <p className={styles.note} data-tone={note.tone}>
          {note.text}
          {note.open && (
            <Button tone="primary" onClick={() => onOpenNoted(note.open!)}>
              open it
            </Button>
          )}
        </p>
      )}
    </div>
  );
}
