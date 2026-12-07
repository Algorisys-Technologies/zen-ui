import * as React from "react";
import type { Cell, RowData } from "@tanstack/react-table";
import { cn } from "../../lib/cn";
import { Input } from "../form/input/input";
import { NumberField } from "../form/number-field/number-field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../form/select/select";
import { useLocale } from "../locale/locale";

/**
 * Inline cell editing.
 *
 * Declare `meta.editable: true` on a column (or a function
 * `(row) => boolean` for per-row control) and DataTable will:
 *
 *   - render the cell normally until activated
 *   - activate on double-click or Enter / Space when the cell is focused
 *   - swap the cell content for the matching input control
 *     (text by default, number / select via `meta.editVariant`)
 *   - commit on Enter or blur via the caller's `onCellEdit(payload)`
 *   - cancel on Escape (restore prior render)
 *
 * The component is uncontrolled with respect to data — the caller still
 * owns the source `data` array and updates it from `onCellEdit`.
 *
 *   <DataTable
 *     data={rows}
 *     columns={[
 *       { accessorKey: "name", header: "Name",
 *         meta: { editable: true } },
 *       { accessorKey: "salary", header: "Salary",
 *         meta: { editable: true, editVariant: "number" } },
 *       { accessorKey: "role", header: "Role",
 *         meta: { editable: true, editVariant: "select",
 *                 editOptions: [{ label: "Admin", value: "Admin" }, …] } },
 *     ]}
 *     onCellEdit={({ rowId, columnId, value }) => {
 *       setRows(prev => prev.map(r =>
 *         r.id === rowId ? { ...r, [columnId]: value } : r));
 *     }}
 *   />
 */

export type EditVariant = "text" | "number" | "select";

export interface CellEditPayload {
  /** Stable row id — pass `getRowId` on your column defs for reliable identity. */
  rowId: string;
  columnId: string;
  /** Newly committed value. Stringified for text; number-or-null for number. */
  value: unknown;
}

export interface EditingState {
  rowId: string;
  columnId: string;
  /** What was typed to start the edit (cell navigation): the editor starts from it. */
  seed?: string;
}

declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    editable?: boolean | ((row: TData) => boolean);
    editVariant?: EditVariant;
    /** Options used by the `select` edit variant. */
    editOptions?: { label: string; value: string }[];
  }
}

/* ---------------------------- editor inputs -------------------------------- */

interface EditorProps {
  initialValue: unknown;
  /** The edit began by typing: keep the cursor after what was typed, not select it. */
  seeded?: boolean;
  onCommit: (value: unknown) => void;
  onCancel: () => void;
}

const editorWrapClass =
  "zen-flex zen-items-center zen-w-full zen-h-full -zen-m-2 zen-p-1.6 zen-bg-zen-background zen-ring-2 zen-ring-zen-ring zen-rounded-zen-sm";

/**
 * An editor ends once: whichever of commit and cancel comes first wins, and
 * the other is ignored. Cancelling removes the input, and removing a focused
 * input fires its blur, which must not then save what Esc threw away.
 */
function useEndsOnce(onCommit: (value: unknown) => void, onCancel: () => void) {
  const done = React.useRef(false);
  return {
    commit: (value: unknown) => {
      if (done.current) return;
      done.current = true;
      onCommit(value);
    },
    cancel: () => {
      if (done.current) return;
      done.current = true;
      onCancel();
    },
  };
}

function TextEditor({ initialValue, seeded, onCommit, onCancel }: EditorProps) {
  const [value, setValue] = React.useState(String(initialValue ?? ""));
  const ref = React.useRef<HTMLInputElement>(null);
  const end = useEndsOnce(onCommit, onCancel);
  React.useEffect(() => {
    const input = ref.current;
    input?.focus();
    if (seeded) input?.setSelectionRange(input.value.length, input.value.length);
    else input?.select();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on mount only
  }, []);
  return (
    <div className={editorWrapClass}>
      <Input
        ref={ref}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            end.commit(value);
          } else if (e.key === "Escape") {
            e.preventDefault();
            end.cancel();
          }
        }}
        onBlur={() => end.commit(value)}
        className="zen-h-7 zen-text-sm zen-border-0 zen-ring-0 focus-visible:zen-ring-0 zen-px-1"
      />
    </div>
  );
}

function NumberEditor({ initialValue, seeded, onCommit, onCancel }: EditorProps) {
  const initial =
    typeof initialValue === "number"
      ? initialValue
      : initialValue === "" || initialValue === null || initialValue === undefined
      ? null
      : Number(initialValue);
  const [value, setValue] = React.useState<number | null>(
    Number.isNaN(initial as number) ? null : initial,
  );
  const end = useEndsOnce(onCommit, onCancel);
  // The editor takes focus with its value selected: without this it opened
  // with focus nowhere and typing went to the page.
  const ref = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    ref.current?.focus();
    // A number input has no settable cursor; focusing leaves it after the value.
    if (!seeded) ref.current?.select();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on mount only
  }, []);
  return (
    <div
      className={editorWrapClass}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          end.commit(value);
        } else if (e.key === "Escape") {
          e.preventDefault();
          end.cancel();
        }
      }}
      onBlur={(e) => {
        // Only commit when focus leaves the whole wrapper, not on internal
        // focus jumps (e.g. clicking the ± steppers).
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          end.commit(value);
        }
      }}
      tabIndex={-1}
    >
      <NumberField
        ref={ref}
        value={value ?? undefined}
        onValueChange={setValue}
        className="zen-h-7 zen-text-sm zen-border-0 zen-ring-0 focus-visible:zen-ring-0 zen-px-1"
      />
    </div>
  );
}

function SelectEditor({
  initialValue,
  onCommit,
  onCancel,
  options,
}: EditorProps & { options: { label: string; value: string }[] }) {
  const end = useEndsOnce(onCommit, onCancel);
  return (
    <div
      className={editorWrapClass}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          end.cancel();
        }
      }}
    >
      {/* Controlled, so a pick reaches onValueChange at once. Uncontrolled,
          Radix reports the new value from an effect, after the close that
          follows the pick had already cancelled the edit and unmounted this:
          a pick never saved. Picking calls onValueChange, then onOpenChange
          (false); the edit ends once, so the close after a pick is ignored. */}
      <Select
        value={String(initialValue ?? "")}
        onValueChange={(v) => end.commit(v)}
        open
        onOpenChange={(open) => {
          // Closing the popover without picking = cancel back to the
          // last rendered value.
          if (!open) end.cancel();
        }}
      >
        <SelectTrigger className="zen-h-7 zen-text-sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/* ---------------------------- public editor cell -------------------------- */

export interface EditableCellProps<TData> {
  cell: Cell<TData, unknown>;
  /** When true, this is the cell currently in edit mode. */
  editing: boolean;
  onStartEdit: () => void;
  onCommit: (value: unknown) => void;
  onCancel: () => void;
  /** The cell's rendered (non-edit) content. */
  children: React.ReactNode;
  /**
   * The table moves focus cell by cell (enableCellNavigation): the cell itself
   * is the focus target and starts the edit, so the display is not a button
   * of its own.
   */
  navigable?: boolean;
  /** What was typed to start this edit. */
  seed?: string;
}

/**
 * EditableCell — wraps a cell renderer with double-click-to-edit + the
 * matching editor. Read-only / non-editable cells render through unchanged.
 */
export function EditableCell<TData>({
  cell,
  editing,
  onStartEdit,
  onCommit,
  onCancel,
  children,
  navigable,
  seed,
}: EditableCellProps<TData>) {
  const loc = useLocale();
  const meta = cell.column.columnDef.meta as
    | {
        editable?: boolean | ((row: TData) => boolean);
        editVariant?: EditVariant;
        editOptions?: { label: string; value: string }[];
      }
    | undefined;
  const editable =
    typeof meta?.editable === "function"
      ? meta.editable(cell.row.original)
      : !!meta?.editable;

  if (!editable) return <>{children}</>;

  if (editing) {
    const variant = meta?.editVariant ?? "text";
    const value = cell.getValue();
    // Typing a character starts the edit from it: a digit for a number,
    // anything for text; a select just opens.
    const initialValue =
      seed === undefined || variant === "select"
        ? value
        : variant === "number"
        ? /^[0-9]$/.test(seed)
          ? Number(seed)
          : null
        : seed;
    const props = {
      initialValue,
      seeded: seed !== undefined && variant !== "select",
      onCommit,
      onCancel,
    };
    switch (variant) {
      case "number":
        return <NumberEditor {...props} />;
      case "select":
        return <SelectEditor {...props} options={meta?.editOptions ?? []} />;
      case "text":
      default:
        return <TextEditor {...props} />;
    }
  }

  if (navigable) {
    // No onDoubleClick: in a navigable grid the grid's own listener starts the edit.
    return (
      <div
        className="zen-w-full zen-h-full zen-inline-flex zen-items-center zen-cursor-text"
      >
        {children}
      </div>
    );
  }

  const colHeader = cell.column.columnDef.header;
  const columnName = typeof colHeader === "string" ? colHeader : cell.column.id;
  return (
    <div
      onDoubleClick={onStartEdit}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onStartEdit();
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={loc.t("dataTable.editCell", { column: columnName })}
      className={cn(
        "zen-w-full zen-h-full zen-inline-flex zen-items-center zen-cursor-text",
        "zen-rounded-zen-sm",
        "focus-visible:zen-outline-none focus-visible:zen-ring-1 focus-visible:zen-ring-zen-ring",
      )}
    >
      {children}
    </div>
  );
}
