import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { Check, FolderKanban, Loader2, Pencil, Plus, Trash2, UserRoundCheck, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const palette = ["#404040", "#262626", "#525252", "#737373", "#171717", "#a3a3a3", "#737373"];
const errorToast = (error: { message: string }) => toast.error(error.message);

type PendingDelete = { kind: "collection" | "entity"; id: number; name: string };

export default function Collections() {
  const utils = trpc.useUtils(); const collections = trpc.intelligence.collections.list.useQuery(); const entities = trpc.intelligence.entities.list.useQuery();
  const [collectionName, setCollectionName] = useState(""); const [collectionColor, setCollectionColor] = useState(palette[0]);
  const [entityName, setEntityName] = useState(""); const [entityType, setEntityType] = useState<"company" | "person" | "topic">("company"); const [entityCollection, setEntityCollection] = useState("none");
  const [editing, setEditing] = useState<{ id: number; name: string; description: string; color: string } | null>(null);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);
  const refreshCollections = () => { utils.intelligence.collections.list.invalidate(); utils.intelligence.tasks.list.invalidate(); };
  const createCollection = trpc.intelligence.collections.create.useMutation({ onSuccess: () => { setCollectionName(""); refreshCollections(); toast.success("Collection created"); }, onError: errorToast });
  const updateCollection = trpc.intelligence.collections.update.useMutation({ onSuccess: () => { setEditing(null); refreshCollections(); toast.success("Collection updated"); }, onError: errorToast });
  const removeCollection = trpc.intelligence.collections.remove.useMutation({ onSuccess: () => { refreshCollections(); utils.intelligence.entities.list.invalidate(); toast.success("Collection deleted"); }, onError: errorToast, onSettled: () => setPendingDelete(null) });
  const createEntity = trpc.intelligence.entities.create.useMutation({ onSuccess: () => { setEntityName(""); utils.intelligence.entities.list.invalidate(); toast.success("Entity now being followed"); }, onError: errorToast });
  const toggle = trpc.intelligence.entities.toggle.useMutation({ onSuccess: () => utils.intelligence.entities.list.invalidate(), onError: errorToast });
  const removeEntity = trpc.intelligence.entities.remove.useMutation({ onSuccess: () => { utils.intelligence.entities.list.invalidate(); toast.success("Entity unfollowed"); }, onError: errorToast, onSettled: () => setPendingDelete(null) });
  const deleting = removeCollection.isPending || removeEntity.isPending;
  const confirmDelete = () => { if (!pendingDelete) return; if (pendingDelete.kind === "collection") removeCollection.mutate({ id: pendingDelete.id }); else removeEntity.mutate({ id: pendingDelete.id }); };
  const collectionLabel = (id: number | null) => collections.data?.find(collection => collection.id === id)?.name;

  return <div className="animate-fade-up mx-auto max-w-[1280px] space-y-7 pb-12"><header className="border-b border-neutral-200/70 pb-7"><p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-neutral-600">Knowledge organization</p><h1 className="font-display text-3xl font-semibold tracking-[-0.035em] text-neutral-950">Collections & entities</h1><p className="mt-2 text-sm text-neutral-500">Group the intelligence you care about and maintain a deliberate watchlist of named subjects.</p></header><section className="grid gap-6 xl:grid-cols-2">
    <Card className="border-neutral-200/80 bg-white dark:border-neutral-700 dark:bg-neutral-800"><CardContent className="p-6"><div className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl bg-neutral-50 text-neutral-600"><FolderKanban className="h-4 w-4" /></span><div><h2 className="text-sm font-semibold text-neutral-800">Collections</h2><p className="text-xs text-neutral-400">A home for related research tasks and signals.</p></div></div>
      <form className="mt-5 flex gap-2" onSubmit={event => { event.preventDefault(); if (collectionName.trim()) createCollection.mutate({ name: collectionName, color: collectionColor }); }}><ColorPicker value={collectionColor} onChange={setCollectionColor} /><Input value={collectionName} onChange={event => setCollectionName(event.target.value)} placeholder="e.g. Market intelligence" /><Button type="submit" aria-label="Create collection" disabled={collectionName.trim().length < 2 || createCollection.isPending} className="rounded-lg bg-neutral-950 text-white"><Plus className="h-4 w-4" /></Button></form>
      <div className="mt-5 space-y-2">{collections.data?.length ? collections.data.map(collection => editing?.id === collection.id
        ? <div key={collection.id} className="space-y-2 rounded-xl border border-neutral-200 bg-neutral-50/40 p-3"><div className="flex gap-2"><ColorPicker value={editing.color} onChange={color => setEditing({ ...editing, color })} /><Input value={editing.name} onChange={event => setEditing({ ...editing, name: event.target.value })} aria-label="Collection name" /></div><Input value={editing.description} onChange={event => setEditing({ ...editing, description: event.target.value })} placeholder="Description (optional)" aria-label="Collection description" /><div className="flex justify-end gap-2"><Button size="sm" variant="ghost" onClick={() => setEditing(null)} className="h-8 text-xs"><X className="mr-1 h-3.5 w-3.5" />Cancel</Button><Button size="sm" disabled={editing.name.trim().length < 2 || updateCollection.isPending} onClick={() => updateCollection.mutate({ id: editing.id, name: editing.name, description: editing.description.trim() || null, color: editing.color })} className="h-8 bg-neutral-950 text-xs text-white">{updateCollection.isPending ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <Check className="mr-1 h-3.5 w-3.5" />}Save</Button></div></div>
        : <div key={collection.id} className="group flex items-center gap-3 rounded-xl border border-neutral-100 px-4 py-3"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: collection.color }} /><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-neutral-700">{collection.name}</p>{collection.description && <p className="truncate text-xs text-neutral-400">{collection.description}</p>}</div><Button size="icon" variant="ghost" aria-label={`Edit ${collection.name}`} onClick={() => setEditing({ id: collection.id, name: collection.name, description: collection.description ?? "", color: collection.color })} className="h-8 w-8 text-neutral-400 hover:text-neutral-700"><Pencil className="h-3.5 w-3.5" /></Button><Button size="icon" variant="ghost" aria-label={`Delete ${collection.name}`} onClick={() => setPendingDelete({ kind: "collection", id: collection.id, name: collection.name })} className="h-8 w-8 text-neutral-400 hover:bg-neutral-50 hover:text-neutral-600"><Trash2 className="h-3.5 w-3.5" /></Button></div>) : <p className="py-8 text-center text-xs text-neutral-400">Create a named collection to organize your work.</p>}</div></CardContent></Card>
    <Card className="border-neutral-200/80 bg-white dark:border-neutral-700 dark:bg-neutral-800"><CardContent className="p-6"><div className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl bg-neutral-50 text-neutral-600"><UserRoundCheck className="h-4 w-4" /></span><div><h2 className="text-sm font-semibold text-neutral-800">Follow an entity</h2><p className="text-xs text-neutral-400">Keep companies, people, and topics in continuous view.</p></div></div>
      <form className="mt-5 grid gap-2 sm:grid-cols-[1fr_120px_140px_auto]" onSubmit={event => { event.preventDefault(); if (entityName.trim().length >= 2) createEntity.mutate({ name: entityName, entityType, aliases: [], collectionId: entityCollection === "none" ? null : Number(entityCollection) }); }}><Input value={entityName} onChange={event => setEntityName(event.target.value)} placeholder="Entity name" /><Select value={entityType} onValueChange={value => setEntityType(value as typeof entityType)}><SelectTrigger aria-label="Entity type"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="company">Company</SelectItem><SelectItem value="person">Person</SelectItem><SelectItem value="topic">Topic</SelectItem></SelectContent></Select><Select value={entityCollection} onValueChange={setEntityCollection}><SelectTrigger aria-label="Entity collection"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">No collection</SelectItem>{collections.data?.map(collection => <SelectItem key={collection.id} value={String(collection.id)}>{collection.name}</SelectItem>)}</SelectContent></Select><Button type="submit" aria-label="Follow entity" disabled={entityName.trim().length < 2 || createEntity.isPending} className="rounded-lg bg-neutral-950 text-white"><Plus className="h-4 w-4" /></Button></form>
      <div className="mt-5 space-y-2">{entities.data?.length ? entities.data.map(entity => <div key={entity.id} className="flex items-center justify-between gap-2 rounded-xl border border-neutral-100 px-4 py-3"><div className="flex min-w-0 items-center gap-3"><span className={`h-2 w-2 shrink-0 rounded-full ${entity.status === "active" ? "bg-neutral-500" : "bg-neutral-300"}`} /><div className="min-w-0"><p className="truncate text-sm font-medium text-neutral-700">{entity.name}</p><p className="truncate text-xs capitalize text-neutral-400">{entity.entityType}{collectionLabel(entity.collectionId) ? ` · ${collectionLabel(entity.collectionId)}` : ""}</p></div></div><div className="flex items-center gap-1"><Button variant="ghost" size="sm" disabled={toggle.isPending} onClick={() => toggle.mutate({ id: entity.id, status: entity.status === "active" ? "paused" : "active" })} className="h-8 text-xs text-neutral-500">{entity.status === "active" ? "Pause" : "Resume"}</Button><Button size="icon" variant="ghost" aria-label={`Unfollow ${entity.name}`} onClick={() => setPendingDelete({ kind: "entity", id: entity.id, name: entity.name })} className="h-8 w-8 text-neutral-400 hover:bg-neutral-50 hover:text-neutral-600"><Trash2 className="h-3.5 w-3.5" /></Button></div></div>) : <p className="py-8 text-center text-xs text-neutral-400">No entities are being monitored yet.</p>}</div></CardContent></Card>
  </section>
  <AlertDialog open={pendingDelete !== null} onOpenChange={open => { if (!open && !deleting) setPendingDelete(null); }}>
    <AlertDialogContent>
      <AlertDialogHeader><AlertDialogTitle>{pendingDelete?.kind === "collection" ? `Delete collection “${pendingDelete?.name}”?` : `Stop following “${pendingDelete?.name}”?`}</AlertDialogTitle><AlertDialogDescription>{pendingDelete?.kind === "collection" ? "Tasks and entities in this collection are kept and become uncategorized." : "The entity is removed from your watchlist. Past findings stay in your workspace."}</AlertDialogDescription></AlertDialogHeader>
      <AlertDialogFooter><AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel><AlertDialogAction disabled={deleting} onClick={event => { event.preventDefault(); confirmDelete(); }} className="bg-neutral-600 text-white hover:bg-neutral-700">{deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{pendingDelete?.kind === "collection" ? "Delete collection" : "Unfollow"}</AlertDialogAction></AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
  </div>;
}

function ColorPicker({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  const next = () => onChange(palette[(palette.indexOf(value) + 1) % palette.length]);
  return <button type="button" onClick={next} aria-label="Change collection color" title="Change color" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-input bg-white dark:border-neutral-700 dark:bg-neutral-800"><span className="h-4 w-4 rounded-full" style={{ backgroundColor: value }} /></button>;
}
