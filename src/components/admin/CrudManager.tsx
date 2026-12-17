"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { shrinkImage } from "@/lib/utils/shrinkImage";
import { Sheet } from "./Sheet";

export type Field = {
  name: string;
  label: string;
  type?: "text" | "number" | "textarea" | "date" | "datetime" | "checkbox" | "select" | "image" | "color";
  required?: boolean;
  options?: [string, string][];
  /** carrega as opções de outra tabela */
  from?: { table: string; label: string };
  bucket?: string;
  default?: string | number | boolean;
};

export type Resource = {
  table: string;
  title: string;
  fields: Field[];
  keys?: string[];
  order: string;
  describe: (row: Row, name: (field: string, value: unknown) => string) => string;
  prepare?: (values: Row, isNew: boolean) => Row;
  /** roda depois de salvar (ex.: disparar as notificações na fila) */
  afterSave?: () => void;
};

export type Row = Record<string, unknown>;

// o cadastro é genérico, então usa o cliente sem os tipos por tabela
const db = () => createClient() as unknown as SupabaseClient;

const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export async function uploadImage(bucket: string, original: File) {
  const file = await shrinkImage(original);
  const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${crypto.randomUUID()}.${ext}`;
  const storage = db().storage.from(bucket);
  const { error } = await storage.upload(path, file, { contentType: file.type });
  if (error) throw new Error(`Foto não enviada: ${error.message}`);
  return storage.getPublicUrl(path).data.publicUrl;
}

export function CrudManager({ resource }: { resource: Resource }) {
  const { table, fields, order } = resource;
  const keys = resource.keys ?? ["id"];
  const [rows, setRows] = useState<Row[]>([]);
  const [options, setOptions] = useState<Record<string, [string, string][]>>({});
  const [editing, setEditing] = useState<{ row: Row | null } | null>(null);
  const [confirming, setConfirming] = useState<Row | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const list = await db().from(table).select("*").order(order).limit(500);
    if (list.error) return setError(list.error.message);
    setRows(list.data);
    const related = await Promise.all(
      fields.filter((f) => f.from).map(async (f) => {
        const { data } = await db().from(f.from!.table).select(`id, ${f.from!.label}`).order(f.from!.label).limit(500);
        return [f.name, ((data ?? []) as unknown as Row[]).map((r) => {
          const text = String(r[f.from!.label]);
          return [String(r.id), f.from!.label === "kickoff_at" ? new Date(text).toLocaleString("pt-BR") : text];
        })] as const;
      }),
    );
    setOptions(Object.fromEntries(related) as Record<string, [string, string][]>);
  }, [table, order, fields]);

  useEffect(() => {
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const choices = (f: Field) => f.options ?? options[f.name] ?? [];
  const name = (field: string, value: unknown) => {
    const f = fields.find((x) => x.name === field);
    return (f && choices(f).find(([v]) => v === value)?.[1]) ?? "";
  };
  const match = (row: Row) => Object.fromEntries(keys.map((k) => [k, row[k]])) as Record<string, string>;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      let values: Row = {};
      for (const f of fields) {
        if (f.type === "checkbox") values[f.name] = form.get(f.name) === "on";
        else if (f.type === "image") {
          const file = form.get(f.name) as File;
          if (file?.size) values[f.name] = await uploadImage(f.bucket!, file);
        } else {
          const raw = String(form.get(f.name) ?? "").trim();
          values[f.name] = raw === "" ? null : f.type === "number" ? Number(raw) : f.type === "datetime" ? new Date(raw).toISOString() : raw;
        }
      }
      const isNew = !editing?.row;
      if (isNew) values = Object.fromEntries(Object.entries(values).filter(([, v]) => v !== null));
      if (resource.prepare) values = resource.prepare(values, isNew);
      const query = isNew ? db().from(table).insert(values) : db().from(table).update(values).match(match(editing!.row!));
      const { error: failure } = await query;
      if (failure) throw new Error(failure.code === "23505" ? "Já existe um registro igual (nome ou número repetido)." : failure.message);
      setEditing(null);
      resource.afterSave?.();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não salvou.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(row: Row) {
    setError("");
    const { error: failure } = await db().from(table).delete().match(match(row));
    setConfirming(null);
    if (failure) setError(failure.code === "23503" ? "Não dá para apagar: está sendo usado em jogos." : failure.message);
    await load();
  }

  const input = "min-h-12 w-full rounded-xl border border-line bg-bg px-3";

  return (
    <div>
      <button type="button" onClick={() => { setError(""); setEditing({ row: null }); }} className="mb-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary font-black text-black">
        <Plus aria-hidden className="size-5" /> Novo
      </button>
      {error && !editing && <p role="alert" className="mb-3 font-bold text-live">{error}</p>}
      <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
        {rows.map((row) => (
          <li key={keys.map((k) => row[k]).join()} className="flex items-center gap-1 pl-3">
            <span className="flex-1 py-3 text-sm font-semibold">{resource.describe(row, name)}</span>
            <button type="button" aria-label="Editar" onClick={() => { setError(""); setEditing({ row }); }} className="flex size-12 items-center justify-center"><Pencil className="size-5" /></button>
            <button type="button" aria-label="Apagar" onClick={() => setConfirming(row)} className="flex size-12 items-center justify-center text-live"><Trash2 className="size-5" /></button>
          </li>
        ))}
        {!rows.length && <li className="p-4 text-center text-muted">Nada cadastrado.</li>}
      </ul>

      {confirming && (
        <Sheet title="Apagar?" onClose={() => setConfirming(null)}>
          <p className="mb-3">{resource.describe(confirming, name)}</p>
          <p className="mb-3 text-sm text-muted">Itens ligados a ele também podem ser apagados. Não dá para desfazer.</p>
          <button type="button" onClick={() => remove(confirming)} className="min-h-14 w-full rounded-xl bg-live font-black text-black">Apagar</button>
        </Sheet>
      )}

      {editing && (
        <Sheet title={`${editing.row ? "Editar" : "Novo"}: ${resource.title}`} onClose={() => setEditing(null)}>
          <form onSubmit={submit} className="space-y-3">
            {fields.map((f) => {
              const value = editing.row ? editing.row[f.name] : f.default;
              const common = { name: f.name, required: f.required, className: input };
              if (f.type === "checkbox")
                return <label key={f.name} className="flex min-h-12 items-center gap-3 font-bold"><input type="checkbox" name={f.name} defaultChecked={Boolean(value)} className="size-6 accent-primary" />{f.label}</label>;
              return (
                <label key={f.name} className="block text-sm font-bold">
                  {f.label}
                  {f.type === "select" || f.from ? (
                    // a chave recria o campo quando as opções chegam
                    <select key={choices(f).length} {...common} defaultValue={String(value ?? "")}>
                      <option value="">—</option>
                      {choices(f).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  ) : f.type === "textarea" ? (
                    <textarea {...common} rows={8} defaultValue={String(value ?? "")} className={`${input} py-2`} />
                  ) : f.type === "image" ? (
                    <input type="file" name={f.name} accept="image/*" required={f.required && !editing.row} className={`${input} py-2`} />
                  ) : (
                    <input
                      {...common}
                      type={f.type === "datetime" ? "datetime-local" : (f.type ?? "text")}
                      step={f.type === "number" ? "any" : undefined}
                      defaultValue={value == null ? "" : f.type === "datetime" ? toLocalInput(String(value)) : String(value)}
                    />
                  )}
                </label>
              );
            })}
            {error && <p role="alert" className="font-bold text-live">{error}</p>}
            <button disabled={busy} className="min-h-14 w-full rounded-xl bg-primary font-black text-black disabled:opacity-50">{busy ? "Salvando…" : "Salvar"}</button>
          </form>
        </Sheet>
      )}
    </div>
  );
}
