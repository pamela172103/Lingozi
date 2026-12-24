"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useRef, useState, type FormEvent } from "react";

import { createWordBatch } from "@/lib/library/api";
import { collectionHref, type Collection } from "@/lib/library/collections";
import { emptyValues, toRequest, validate, type FieldErrors } from "@/lib/library/form";
import { LIMITS, PARTS_OF_SPEECH } from "@/lib/library/kinds";

import { CreateCollectionDialog } from "./collection-controls";

const MAX_ROWS = 50;
const textFields = ["term", "meaning", "ipa", "partOfSpeech", "exampleText", "note"] as const;
type WordField = (typeof textFields)[number];
type Row = Record<WordField, string> & { key: number };
const fields = "w-full min-h-11 rounded-control border border-border-strong bg-canvas px-3 py-2 text-base";
const secondary =
  "inline-flex min-h-11 items-center rounded-control border border-border-strong px-3 text-sm font-medium hover:bg-subtle disabled:opacity-50";

function blankRow(key: number): Row {
  return { key, term: "", meaning: "", ipa: "", partOfSpeech: "", exampleText: "", note: "" };
}

function valuesFor({ term, meaning, ipa, partOfSpeech, exampleText, note }: Row) {
  return {
    ...emptyValues(),
    term,
    meaning,
    ipa,
    partOfSpeech,
    note,
    examples: exampleText.trim() ? [{ key: "example", text: exampleText, translation: "" }] : [],
  };
}

export function AddWordsForm({
  collections,
  initialCollectionId,
  cancelHref,
}: {
  collections: Pick<Collection, "id" | "name">[];
  initialCollectionId: string;
  cancelHref: string;
}) {
  const t = useTranslations("Collections");
  const library = useTranslations("Library.form");
  const router = useRouter();
  const [created, setCreated] = useState<Pick<Collection, "id" | "name">[]>([]);
  const [collectionId, setCollectionId] = useState(initialCollectionId);
  const [rows, setRows] = useState([blankRow(1)]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [banner, setBanner] = useState<"noWordsToSave" | "batchInvalid" | "batchRetry" | "limit" | null>(null);
  const [saving, setSaving] = useState(false);
  const [retry, setRetry] = useState<ReturnType<typeof toRequest>[] | null>(null);
  const nextKey = useRef(1);
  const busy = useRef(false);
  const usedRows = rows.filter((row) => textFields.some((field) => row[field].trim()));

  const fieldName = (field: WordField) => (field === "exampleText" ? t("exampleText") : library(field));
  const errorText = (field: WordField, reason: string) => {
    if (reason === "required" && (field === "term" || field === "meaning")) return library(`error.${field}`);
    if (reason === "invalidIpa") return library("error.invalidIpa");
    if (reason === "tooLong" && field !== "partOfSpeech") return library("error.tooLong", { max: LIMITS[field] });
    return library("error.invalid");
  };

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const found: FieldErrors = {};
    if (!collectionId) found.collectionId = "required";
    const values = usedRows.map((row) => {
      const word = valuesFor(row);
      for (const [field, reason] of Object.entries(validate("vocabulary", word))) {
        found[`${row.key}.${field.startsWith("examples") ? "exampleText" : field}`] = reason;
      }
      return word;
    });

    setErrors(found);
    setBanner(usedRows.length ? null : "noWordsToSave");
    if (Object.keys(found).length || !usedRows.length) return;

    busy.current = true;
    setSaving(true);
    const items = retry ?? values.map((word) => toRequest("vocabulary", word, crypto.randomUUID()));
    const result = await createWordBatch(collectionId, items);
    if (result.kind === "saved") {
      router.push(collectionHref(collectionId));
      return;
    }
    busy.current = false;
    setSaving(false);
    if (result.kind === "unauthorized") {
      router.push("/auth/login");
      return;
    }
    if (result.kind === "invalid") {
      setRetry(null);
      const reported: FieldErrors = {};
      for (const [field, reason] of Object.entries(result.errors)) {
        const match = /^items\[(\d+)\]\.(.+)$/u.exec(field);
        const row = match && usedRows[Number(match[1])];
        if (row) reported[`${row.key}.${match[2]!.startsWith("examples") ? "exampleText" : match[2]}`] = reason;
        else reported[field] = reason;
      }
      setErrors(reported);
      if (reported.items || Object.keys(reported).length === 0) setBanner("batchInvalid");
      return;
    }
    if (result.kind === "limit") {
      setRetry(null);
      setBanner("limit");
      return;
    }
    setRetry(items);
    setBanner("batchRetry");
  }

  const locked = saving || retry !== null;

  return (
    <section className="rounded-card border border-border bg-surface p-4 shadow-card sm:p-6">
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-0 flex-1 text-sm font-semibold">
          {t("destination")}
          <select
            className={`mt-1 ${fields}`}
            value={collectionId}
            aria-required="true"
            aria-invalid={Boolean(errors.collectionId)}
            aria-describedby={errors.collectionId ? "batch-collection-error" : undefined}
            onChange={(event) => setCollectionId(event.target.value)}
            disabled={locked}
          >
            <option value="">{library("chooseCollection")}</option>
            {[...collections, ...created.filter((set) => !collections.some(({ id }) => id === set.id))].map(
              ({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ),
            )}
          </select>
        </label>
        <CreateCollectionDialog
          disabled={locked}
          onCreated={(set) => {
            setCreated((current) => [...current, set]);
            setCollectionId(set.id);
            setErrors((current) => {
              const next = { ...current };
              delete next.collectionId;
              return next;
            });
          }}
        />
      </div>
      {errors.collectionId && (
        <p id="batch-collection-error" role="alert" className="mt-2 text-sm text-danger">
          {library(errors.collectionId === "required" ? "error.collectionId" : "error.collectionUnavailable")}
        </p>
      )}
      <form noValidate onSubmit={save} className="mt-5 space-y-4">
        {rows.map((row, index) => (
          <fieldset key={row.key} disabled={locked} className="rounded-control border border-border px-4 pt-2 pb-4">
            <legend className="px-1 text-sm font-semibold">{t("row", { number: index + 1 })}</legend>
            <div className="grid min-w-0 gap-3 sm:grid-cols-2">
              {textFields.map((field) => {
                const error = errors[`${row.key}.${field}`];
                const errorId = `batch-${row.key}-${field}-error`;
                const props = {
                  className: `mt-1 ${fields}`,
                  value: row[field],
                  "aria-invalid": Boolean(error),
                  "aria-describedby": error ? errorId : undefined,
                  onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
                    const value = event.target.value;
                    setRows((current) =>
                      current.map((entry) => (entry.key === row.key ? { ...entry, [field]: value } : entry)),
                    );
                  },
                };
                const required = field === "term" || field === "meaning";
                return (
                  <div key={field} className="min-w-0">
                    <label className="block text-sm">
                      {fieldName(field)}
                      {required && <span aria-hidden="true"> *</span>}
                      {field === "partOfSpeech" ? (
                        <select {...props}>
                          <option value="">{library("partOfSpeechPlaceholder")}</option>
                          {PARTS_OF_SPEECH.map((part) => (
                            <option key={part}>{part}</option>
                          ))}
                        </select>
                      ) : (
                        <input {...props} maxLength={LIMITS[field]} aria-required={required || undefined} />
                      )}
                    </label>
                    {error && (
                      <p id={errorId} role="alert" className="mt-1 text-sm text-danger">
                        {errorText(field, error)}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
            {rows.length > 1 && (
              <button
                type="button"
                className={`mt-3 ${secondary}`}
                aria-label={t("removeRow", { number: index + 1 })}
                onClick={() => setRows((current) => current.filter((entry) => entry.key !== row.key))}
              >
                {t("removeRow", { number: index + 1 })}
              </button>
            )}
          </fieldset>
        ))}
        <button
          type="button"
          className={secondary}
          disabled={locked || rows.length >= MAX_ROWS}
          onClick={() => {
            const row = blankRow(++nextKey.current);
            setRows((current) => [...current, row]);
          }}
        >
          {t("addRow")}
        </button>
        {banner && (
          <p role="alert" className="text-sm text-danger">
            {banner === "limit" ? library("limit") : t(banner)}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-4">
          <Link href={cancelHref} className={secondary}>
            {t("cancel")}
          </Link>
          <button
            disabled={saving}
            className="min-h-11 rounded-control bg-accent px-4 text-sm font-medium text-on-accent disabled:opacity-50"
          >
            {saving ? t("saving") : retry ? library("retry") : t("saveWords", { count: usedRows.length })}
          </button>
        </div>
      </form>
    </section>
  );
}
