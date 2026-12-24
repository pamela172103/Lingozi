"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useId, useRef, useState, useTransition, type FormEvent } from "react";
import { createPortal } from "react-dom";

import { collectionHref, COLLECTIONS_PATH, writeCollection, type Collection } from "@/lib/library/collections";

const field = "mt-1 w-full rounded-control border border-border-strong bg-canvas px-3 py-2 text-base";
const primary =
  "inline-flex min-h-11 items-center justify-center rounded-control bg-accent px-4 text-sm font-medium text-on-accent disabled:opacity-50";
const secondary =
  "inline-flex min-h-11 items-center justify-center rounded-control border border-border-strong px-3 text-sm font-medium hover:bg-subtle disabled:opacity-50";

function CollectionError({ error }: { error: Exclude<Awaited<ReturnType<typeof writeCollection>>, "saved"> | null }) {
  const t = useTranslations("Collections");
  if (!error) return null;
  return (
    <p role="alert" className="text-sm text-danger">
      {t(error)}
      {error === "expired" && (
        <Link href="/auth/login" className="ml-2 underline">
          {t("signIn")}
        </Link>
      )}
    </p>
  );
}

export function CollectionForm({
  collection,
  onCreated,
  onCancel,
}: {
  collection?: Collection;
  onCreated?: (collection: Pick<Collection, "id" | "name">) => void;
  onCancel?: () => void;
}) {
  const t = useTranslations("Collections");
  const router = useRouter();
  const id = useRef<string | null>(null);
  const [error, setError] = useState<Parameters<typeof CollectionError>[0]["error"]>(null);
  const [pending, startTransition] = useTransition();

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    if (!name || pending) return;
    const collectionId = collection?.id ?? (id.current ??= crypto.randomUUID());
    startTransition(async () => {
      setError(null);
      const result = await writeCollection(collection ? "PUT" : "POST", collection ? `/${collection.id}` : "", {
        id: collectionId,
        name,
        description: String(data.get("description") ?? "").trim(),
        version: collection?.version,
      });
      if (result !== "saved") {
        setError(result);
        return;
      }
      if (onCreated) onCreated({ id: collectionId, name });
      else if (collection) router.refresh();
      else router.push(collectionHref(collectionId));
    });
  }

  return (
    <form onSubmit={save} className="space-y-3">
      <label className="block text-sm font-medium">
        {t("name")}
        <input
          className={field}
          name="name"
          defaultValue={collection?.name}
          autoFocus={Boolean(onCancel)}
          required
          maxLength={100}
          disabled={pending}
        />
      </label>
      <label className="block text-sm font-medium">
        {t("description")}
        <textarea
          className={field}
          name="description"
          defaultValue={collection?.description ?? ""}
          maxLength={500}
          rows={2}
          disabled={pending}
        />
      </label>
      <CollectionError error={error} />
      <div className="flex flex-wrap gap-2">
        <button className={primary} disabled={pending}>
          {t(pending ? "saving" : collection ? "save" : "create")}
        </button>
        {onCancel && (
          <button type="button" className={secondary} disabled={pending} onClick={onCancel}>
            {t("cancel")}
          </button>
        )}
        {error === "stale" && (
          <button type="button" className={secondary} onClick={() => router.refresh()}>
            {t("reload")}
          </button>
        )}
      </div>
    </form>
  );
}

export function CreateCollectionDialog({
  onCreated,
  disabled,
}: {
  onCreated?: (collection: Pick<Collection, "id" | "name">) => void;
  disabled?: boolean;
}) {
  const t = useTranslations("Collections");
  const router = useRouter();
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const showDialog = useCallback((node: HTMLDialogElement | null) => {
    dialog.current = node;
    if (node && !node.open) node.showModal();
  }, []);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        disabled={disabled}
        className={secondary}
        onClick={() => setOpen(true)}
      >
        {t(onCreated ? "createNew" : "new")}
      </button>
      {open &&
        createPortal(
          <dialog
            ref={showDialog}
            aria-labelledby={titleId}
            onClose={() => setOpen(false)}
            onCancel={(event) => {
              if (dialog.current?.querySelector("button:disabled")) event.preventDefault();
            }}
            className="fixed inset-0 m-auto max-h-[calc(100%-2rem)] w-[min(28rem,calc(100%-2rem))] rounded-card border border-border bg-surface p-5 text-primary shadow-card backdrop:bg-black/40"
          >
            <h2 id={titleId} className="mb-4 text-xl font-semibold">
              {t("new")}
            </h2>
            <CollectionForm
              onCancel={() => dialog.current?.close()}
              onCreated={(collection) => {
                dialog.current?.close();
                if (onCreated) onCreated(collection);
                else router.push(collectionHref(collection.id));
              }}
            />
          </dialog>,
          document.body,
        )}
    </>
  );
}

export function CollectionAction({
  collectionId,
  wordId,
  action,
  word,
}: {
  collectionId: string;
  wordId?: string;
  action: "add" | "remove" | "delete";
  word?: string;
}) {
  const t = useTranslations("Collections");
  const router = useRouter();
  const [error, setError] = useState<Parameters<typeof CollectionError>[0]["error"]>(null);
  const [pending, startTransition] = useTransition();
  const label = word ? t(action === "add" ? "addWord" : "removeWord", { word }) : t("delete");

  function run() {
    if (pending || (action === "delete" && !window.confirm(t("confirmDelete")))) return;
    const suffix = `/${collectionId}${wordId ? `/words/${wordId}` : ""}`;
    startTransition(async () => {
      setError(null);
      const result = await writeCollection(action === "add" ? "PUT" : "DELETE", suffix);
      if (result !== "saved") {
        setError(result);
        return;
      }
      if (action === "delete") {
        router.push(COLLECTIONS_PATH);
        router.refresh();
      } else {
        router.refresh();
      }
    });
  }

  return (
    <div>
      <button
        type="button"
        aria-label={label}
        className={`${secondary} ${action === "add" ? "" : "text-danger"}`}
        disabled={pending}
        onClick={run}
      >
        {t(pending ? "saving" : action)}
      </button>
      <CollectionError error={error} />
    </div>
  );
}
