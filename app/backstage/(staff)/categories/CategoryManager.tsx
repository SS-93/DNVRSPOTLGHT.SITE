"use client";

import { useActionState, useState } from "react";
import {
  createCategoryAction,
  updateCategoryAction,
  deleteCategoryAction,
  type CategoryFormState,
} from "@/lib/actions/categories";
import { Alert, Card, Field, Submit } from "@/components/backstage/ui";

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  eligibility: string | null;
  sort_order: number;
  is_open: boolean;
  finalist_count?: number;
}

export default function CategoryManager({
  seasonName,
  categories,
}: {
  seasonName: string;
  categories: CategoryItem[];
}) {
  const [createState, createAction, createPending] = useActionState<CategoryFormState, FormData>(createCategoryAction, {});
  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Categories</h1>
          <p className="text-sm text-neutral-400">
            Manage active categories for <strong className="text-white">{seasonName}</strong>.
          </p>
        </div>
        <div className="text-right">
          <span className="font-mono text-xs uppercase tracking-wider text-neutral-400">Total Categories</span>
          <p className="font-mono text-2xl font-bold text-white">{categories.length}</p>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        {/* Existing Categories List */}
        <div className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-400">Active Categories</h2>

          {categories.length === 0 ? (
            <Card>
              <div className="py-8 text-center">
                <p className="text-neutral-400">No categories have been created yet.</p>
                <p className="mt-1 text-xs text-neutral-500">Use the form on the right to add the first award category.</p>
              </div>
            </Card>
          ) : (
            categories.map((c) => (
              <CategoryRow
                key={c.id}
                category={c}
                isEditing={editingId === c.id}
                onToggleEdit={() => setEditingId(editingId === c.id ? null : c.id)}
              />
            ))
          )}
        </div>

        {/* Add Category Form */}
        <div>
          <Card title="Add New Category">
            <form action={createAction} className="space-y-4">
              {createState.message ? <Alert tone="success">{createState.message}</Alert> : null}
              {createState.error ? <Alert>{createState.error}</Alert> : null}

              <Field label="Category Name" name="name" placeholder="e.g. Best Live Performance" required />
              <Field label="URL Slug (Optional)" name="slug" placeholder="e.g. best-live-performance" />
              <Field label="Description / Blurb" name="description" placeholder="What does this award celebrate?" />
              <Field label="Eligibility Rules" name="eligibility" placeholder="Who is eligible to be nominated?" />
              <Field label="Display Order" name="sort_order" type="number" defaultValue={categories.length + 1} />

              <div className="pt-2">
                <Submit pending={createPending}>Add category</Submit>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}

function CategoryRow({
  category,
  isEditing,
  onToggleEdit,
}: {
  category: CategoryItem;
  isEditing: boolean;
  onToggleEdit: () => void;
}) {
  const [updateState, updateAction, updatePending] = useActionState<CategoryFormState, FormData>(updateCategoryAction, {});
  const [deleteState, deleteAction, deletePending] = useActionState<CategoryFormState, FormData>(deleteCategoryAction, {});

  return (
    <Card>
      {!isEditing ? (
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-neutral-500">#{category.sort_order}</span>
              <h3 className="font-semibold text-white">{category.name}</h3>
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] uppercase font-semibold tracking-wider ${
                  category.is_open ? "bg-emerald-950 text-emerald-400 border border-emerald-800" : "bg-neutral-800 text-neutral-400"
                }`}
              >
                {category.is_open ? "Open" : "Closed"}
              </span>
            </div>
            {category.description ? <p className="text-sm text-neutral-300">{category.description}</p> : null}
            {category.eligibility ? (
              <p className="font-mono text-xs text-neutral-500">Eligibility: {category.eligibility}</p>
            ) : null}
            <div className="font-mono text-[11px] text-neutral-500">
              Slug: <span className="text-neutral-400">{category.slug}</span>
              {typeof category.finalist_count === "number" ? ` · Finalists: ${category.finalist_count}` : ""}
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleEdit}
            className="rounded border border-neutral-700 px-3 py-1 text-xs text-neutral-300 hover:bg-neutral-800 hover:text-white"
          >
            Edit
          </button>
        </div>
      ) : (
        <form action={updateAction} className="space-y-4">
          {updateState.message ? <Alert tone="success">{updateState.message}</Alert> : null}
          {updateState.error ? <Alert>{updateState.error}</Alert> : null}
          {deleteState.error ? <Alert>{deleteState.error}</Alert> : null}

          <input type="hidden" name="id" value={category.id} />
          <Field label="Category Name" name="name" defaultValue={category.name} required />
          <Field label="Description" name="description" defaultValue={category.description ?? ""} />
          <Field label="Eligibility" name="eligibility" defaultValue={category.eligibility ?? ""} />
          <div className="grid grid-cols-2 gap-4">
            <Field label="Display Order" name="sort_order" type="number" defaultValue={category.sort_order} />
            <div className="space-y-1.5">
              <label className="block text-sm text-neutral-300">Status</label>
              <label className="flex items-center gap-2 pt-2 text-sm text-white">
                <input
                  type="checkbox"
                  name="is_open"
                  defaultChecked={category.is_open}
                  className="rounded border-neutral-700 bg-neutral-900"
                />
                Accepting Submissions
              </label>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="flex gap-2">
              <Submit pending={updatePending}>Save changes</Submit>
              <button
                type="button"
                onClick={onToggleEdit}
                className="rounded border border-neutral-700 px-3 py-2 text-sm text-neutral-400 hover:bg-neutral-800 hover:text-white"
              >
                Cancel
              </button>
            </div>
            <button
              formAction={deleteAction}
              disabled={deletePending}
              className="text-xs text-red-400 underline-offset-4 hover:underline"
              onClick={(e) => {
                if (!confirm(`Are you sure you want to delete "${category.name}"?`)) e.preventDefault();
              }}
            >
              {deletePending ? "Deleting…" : "Delete category"}
            </button>
          </div>
        </form>
      )}
    </Card>
  );
}
