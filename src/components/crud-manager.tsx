"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Alert, Card, EmptyState } from "@/components/ui/display";
import { Input, Select } from "@/components/ui/form";

export type FormValues = Record<string, string>;

export interface FieldDef {
  name: string;
  label: string;
  type?: "text" | "number" | "email" | "password" | "datetime-local" | "select" | "checkbox";
  options?: { value: string; label: string }[];
  required?: boolean;
  hint?: string;
  step?: string;
  min?: number;
  max?: number;
  placeholder?: string;
}

export interface CrudColumn<T> {
  header: string;
  cell: (row: T) => ReactNode;
  align?: "left" | "right" | "center";
}

export interface RowAction<T> {
  label: string;
  /** Hide the action for some rows (e.g. "Cancel" on an already cancelled schedule). */
  show?: (row: T) => boolean;
  confirm: { title: string; message: (row: T) => string; confirmLabel: string };
  request: (row: T) => { url: string; method: "PUT" | "PATCH" | "POST" | "DELETE"; body?: unknown };
}

interface CrudManagerProps<T extends { id: number }> {
  title: string;
  description?: string;
  entity: string; // "bus", "route", ...
  endpoint: string; // "/api/buses"
  rows: T[];
  columns: CrudColumn<T>[];
  fields: FieldDef[];
  /** Fields that differ when editing (e.g. password becomes optional). Defaults to `fields`. */
  editFields?: FieldDef[];
  emptyValues: FormValues;
  toValues: (row: T) => FormValues;
  /** Lets one field fill others (e.g. picking a route prefills the fare). */
  onFieldChange?: (name: string, value: string, values: FormValues) => FormValues;
  canDelete?: (row: T) => boolean;
  deleteMessage?: (row: T) => string;
  extraActions?: RowAction<T>[];
  toolbar?: ReactNode;
}

/** Shared list + create/edit dialog + delete confirm for the Admin management pages. */
export function CrudManager<T extends { id: number }>({
  title,
  description,
  entity,
  endpoint,
  rows,
  columns,
  fields,
  editFields,
  emptyValues,
  toValues,
  onFieldChange,
  canDelete = () => true,
  deleteMessage,
  extraActions = [],
  toolbar,
}: CrudManagerProps<T>) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [editing, setEditing] = useState<T | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [values, setValues] = useState<FormValues>(emptyValues);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [pending, setPending] = useState<{ row: T; action: RowAction<T> | "delete" } | null>(null);
  const [acting, setActing] = useState(false);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (formOpen && !d.open) d.showModal();
    if (!formOpen && d.open) d.close();
  }, [formOpen]);

  function openCreate() {
    setEditing(null);
    setValues(emptyValues);
    setFieldErrors({});
    setFormError(null);
    setFormOpen(true);
  }

  function openEdit(row: T) {
    setEditing(row);
    setValues(toValues(row));
    setFieldErrors({});
    setFormError(null);
    setFormOpen(true);
  }

  function change(name: string, value: string) {
    setValues((prev) => {
      const next = { ...prev, [name]: value };
      return onFieldChange ? onFieldChange(name, value, next) : next;
    });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    setFieldErrors({});
    const res = await fetch(editing ? `${endpoint}/${editing.id}` : endpoint, {
      method: editing ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setFormError(data.error ?? `Could not save the ${entity}.`);
      setFieldErrors(data.fields ?? {});
      return;
    }
    setFormOpen(false);
    setNotice({
      tone: "success",
      text: editing ? `The ${entity} was updated.` : `The ${entity} was created.`,
    });
    router.refresh();
  }

  async function runPending() {
    if (!pending) return;
    setActing(true);
    const req =
      pending.action === "delete"
        ? { url: `${endpoint}/${pending.row.id}`, method: "DELETE" as const, body: undefined }
        : pending.action.request(pending.row);
    const res = await fetch(req.url, {
      method: req.method,
      headers: req.body ? { "Content-Type": "application/json" } : undefined,
      body: req.body ? JSON.stringify(req.body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    setActing(false);
    setPending(null);
    if (!res.ok) {
      setNotice({ tone: "error", text: data.error ?? "That action failed." });
      return;
    }
    setNotice({
      tone: "success",
      text:
        pending.action === "delete"
          ? `The ${entity} was deleted.`
          : `Done: ${pending.action.label.toLowerCase()}.`,
    });
    router.refresh();
  }

  const activeFields = editing && editFields ? editFields : fields;
  const confirmInfo =
    pending &&
    (pending.action === "delete"
      ? {
          title: `Delete this ${entity}?`,
          message: deleteMessage ? deleteMessage(pending.row) : `This permanently removes the ${entity}.`,
          confirmLabel: "Delete",
        }
      : {
          title: pending.action.confirm.title,
          message: pending.action.confirm.message(pending.row),
          confirmLabel: pending.action.confirm.confirmLabel,
        });

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
          {description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {toolbar}
          <Button onClick={openCreate}>
            <PlusIcon width={16} height={16} /> Add {entity}
          </Button>
        </div>
      </div>

      {notice && (
        <div className="mb-4">
          <Alert tone={notice.tone}>{notice.text}</Alert>
        </div>
      )}

      <Card bodyClassName="p-0">
        {rows.length === 0 ? (
          <EmptyState
            message={`No ${entity}s yet.`}
            action={<Button onClick={openCreate}>Add the first {entity}</Button>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <caption className="sr-only">{title}</caption>
              <thead className="bg-slate-50">
                <tr>
                  {columns.map((c) => (
                    <th
                      key={c.header}
                      scope="col"
                      className={`px-4 py-3 text-xs font-semibold tracking-wide whitespace-nowrap text-slate-600 uppercase text-${c.align ?? "left"}`}
                    >
                      {c.header}
                    </th>
                  ))}
                  <th
                    scope="col"
                    className="px-4 py-3 text-right text-xs font-semibold tracking-wide text-slate-600 uppercase"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {rows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50">
                    {columns.map((c) => (
                      <td
                        key={c.header}
                        className={`px-4 py-3 whitespace-nowrap text-slate-800 text-${c.align ?? "left"}`}
                      >
                        {c.cell(row)}
                      </td>
                    ))}
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(row)}>
                          Edit
                        </Button>
                        {extraActions
                          .filter((a) => !a.show || a.show(row))
                          .map((a) => (
                            <Button
                              key={a.label}
                              variant="ghost"
                              size="sm"
                              onClick={() => setPending({ row, action: a })}
                            >
                              {a.label}
                            </Button>
                          ))}
                        {canDelete(row) && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-700 hover:bg-red-50"
                            onClick={() => setPending({ row, action: "delete" })}
                          >
                            Delete
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <dialog
        ref={dialogRef}
        onCancel={(e) => {
          e.preventDefault();
          setFormOpen(false);
        }}
        aria-labelledby="crud-form-title"
        className="m-auto w-full max-w-lg rounded-[var(--radius-card)] p-0 shadow-xl"
      >
        <form onSubmit={submit} noValidate>
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 id="crud-form-title" className="text-lg font-semibold text-slate-900">
              {editing ? `Edit ${entity}` : `Add ${entity}`}
            </h2>
          </div>
          <div className="max-h-[65vh] space-y-4 overflow-y-auto px-6 py-5">
            {formError && <Alert tone="error">{formError}</Alert>}
            {activeFields.map((f) =>
              f.type === "select" ? (
                <Select
                  key={f.name}
                  label={f.label}
                  name={f.name}
                  required={f.required}
                  hint={f.hint}
                  error={fieldErrors[f.name]}
                  value={values[f.name] ?? ""}
                  onChange={(e) => change(f.name, e.target.value)}
                >
                  <option value="">Choose…</option>
                  {f.options?.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </Select>
              ) : f.type === "checkbox" ? (
                <label key={f.name} className="flex items-center gap-2 text-sm font-medium text-slate-800">
                  <input
                    type="checkbox"
                    name={f.name}
                    checked={values[f.name] === "true"}
                    onChange={(e) => change(f.name, e.target.checked ? "true" : "false")}
                    className="text-brand-600 size-4 rounded border-slate-300"
                  />
                  {f.label}
                </label>
              ) : (
                <Input
                  key={f.name}
                  label={f.label}
                  name={f.name}
                  type={f.type ?? "text"}
                  required={f.required}
                  hint={f.hint}
                  step={f.step}
                  min={f.min}
                  max={f.max}
                  placeholder={f.placeholder}
                  autoComplete={f.type === "password" ? "new-password" : "off"}
                  error={fieldErrors[f.name]}
                  value={values[f.name] ?? ""}
                  onChange={(e) => change(f.name, e.target.value)}
                />
              ),
            )}
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-6 py-4">
            <Button variant="secondary" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? "Save changes" : `Create ${entity}`}
            </Button>
          </div>
        </form>
      </dialog>

      <ConfirmDialog
        open={pending !== null}
        title={confirmInfo?.title ?? ""}
        message={confirmInfo?.message ?? ""}
        confirmLabel={confirmInfo?.confirmLabel}
        loading={acting}
        onConfirm={runPending}
        onCancel={() => setPending(null)}
      />
    </>
  );
}
