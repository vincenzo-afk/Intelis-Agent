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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { defaultSchedule, parseSchedule, scheduleCron, scheduleSummary, weekdays, type CustomUnit, type Frequency, type ScheduleState } from "@/lib/schedule";
import { trpc } from "@/lib/trpc";
import type { inferRouterOutputs } from "@trpc/server";
import { CalendarClock, CirclePause, Copy, FolderKanban, Loader2, Pencil, Play, Plus, Rocket, Trash2, Zap } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { AppRouter } from "../../../server/routers";

const sources = ["web", "rss", "news_api"] as const;
type Source = (typeof sources)[number];
type Task = inferRouterOutputs<AppRouter>["intelligence"]["tasks"]["list"][number];
type Collection = inferRouterOutputs<AppRouter>["intelligence"]["collections"]["list"][number];
type TaskValues = { name: string; naturalLanguageRequest: string; collectionId: number | null; sources: Source[]; keywords: string[]; topics: string[]; sourceFilters: { include: string[]; exclude: string[] }; cronExpression: string; executionProfile: "scheduled" | "high_throughput"; emailEnabled: boolean; deliveryEmail?: string };

const splitList = (value: string, pattern: RegExp = /,/) => value.split(pattern).map(item => item.trim()).filter(Boolean);
const errorToast = (error: { message: string }) => toast.error(error.message);

export default function ResearchTasks() {
  const utils = trpc.useUtils();
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Task | null>(null);
  const tasks = trpc.intelligence.tasks.list.useQuery();
  const collections = trpc.intelligence.collections.list.useQuery();
  const refresh = () => { utils.intelligence.tasks.list.invalidate(); utils.intelligence.dashboard.invalidate(); };
  const create = trpc.intelligence.tasks.create.useMutation({
    onSuccess: () => { refresh(); setShowCreate(false); toast.success("Research task created"); },
    onError: errorToast,
  });
  const update = trpc.intelligence.tasks.update.useMutation({
    onSuccess: () => { refresh(); setEditingId(null); toast.success("Research task updated"); },
    onError: errorToast,
  });
  const remove = trpc.intelligence.tasks.remove.useMutation({
    onSuccess: () => { refresh(); toast.success("Research task deleted"); },
    onError: errorToast,
    onSettled: () => setPendingDelete(null),
  });
  const run = trpc.intelligence.tasks.runNow.useMutation({
    onSuccess: result => { refresh(); toast.success(`Pipeline complete — ${result.findingCount} findings analyzed.`); },
    onError: errorToast,
  });
  const pause = trpc.intelligence.tasks.pause.useMutation({ onSuccess: () => { refresh(); toast.success("Task paused"); }, onError: errorToast });
  const resume = trpc.intelligence.tasks.resume.useMutation({ onSuccess: () => { refresh(); toast.success("Task resumed"); }, onError: errorToast });
  const activate = trpc.intelligence.tasks.activateSchedule.useMutation({ onSuccess: () => { refresh(); toast.success("Schedule activated"); }, onError: errorToast });
  const collectionName = (id: number | null) => collections.data?.find(collection => collection.id === id)?.name;

  return <div className="animate-fade-up mx-auto max-w-[1280px] space-y-7 pb-12">
    <header className="flex flex-col justify-between gap-4 border-b border-neutral-200/70 pb-7 md:flex-row md:items-end">
      <div><p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-neutral-600">Research operations</p><h1 className="font-display text-3xl font-semibold tracking-[-0.035em] text-neutral-950">Research tasks</h1><p className="mt-2 text-sm text-neutral-500">Define a question once, then let Intelis keep watch over the sources that matter.</p></div>
      <Button onClick={() => { setEditingId(null); setShowCreate(value => !value); }} className="h-10 rounded-xl bg-neutral-950 text-white hover:bg-neutral-800"><Plus className="mr-2 h-4 w-4" /> New task</Button>
    </header>
    {showCreate && <TaskComposer collections={collections.data ?? []} busy={create.isPending} onCancel={() => setShowCreate(false)} onSubmit={values => create.mutate(values)} />}
    <div className="space-y-3">
      {tasks.isLoading ? <TaskRows /> : tasks.data?.length ? tasks.data.map(task => editingId === task.id
        ? <TaskComposer key={task.id} initial={task} collections={collections.data ?? []} busy={update.isPending} onCancel={() => setEditingId(null)} onSubmit={values => update.mutate({ id: task.id, values })} />
        : <Card key={task.id} className="border-neutral-200/80 bg-white shadow-[0_1px_2px_rgb(15_23_42/0.04)] dark:border-neutral-700 dark:bg-neutral-800"><CardContent className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center"><div className={`mt-1 h-2 w-2 shrink-0 rounded-full ${task.status === "active" ? "bg-neutral-500" : "bg-neutral-300"}`} /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="text-sm font-semibold text-neutral-800">{task.name}</h2><Badge className="rounded-full bg-neutral-50 text-[10px] font-medium text-neutral-700 hover:bg-neutral-50">{task.executionProfile === "high_throughput" ? "High throughput" : "Scheduled"}</Badge><Badge variant="outline" className="rounded-full border-neutral-200 text-[10px] font-medium text-neutral-500">{task.status}</Badge>{collectionName(task.collectionId) && <Badge variant="outline" className="rounded-full border-neutral-200 text-[10px] font-medium text-neutral-500"><FolderKanban className="mr-1 h-3 w-3" />{collectionName(task.collectionId)}</Badge>}</div><p className="mt-1.5 line-clamp-1 text-xs leading-5 text-neutral-500">{task.naturalLanguageRequest}</p><div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-neutral-400"><span className="flex items-center gap-1.5"><CalendarClock className="h-3.5 w-3.5" /> {parseSchedule(task.cronExpression) ? scheduleSummary(parseSchedule(task.cronExpression)!) : `${task.cronExpression} UTC`}</span><span>{task.sources.map(value => value.replace("_", " ")).join(" · ")}</span>{task.scheduleCronTaskUid ? <span className="text-neutral-600">Schedule active</span> : <button type="button" disabled={activate.isPending} onClick={() => activate.mutate({ id: task.id })} className="flex items-center gap-1 font-medium text-neutral-600 hover:text-neutral-700 disabled:opacity-60"><Zap className="h-3 w-3" />Activate schedule</button>}</div></div><div className="flex items-center gap-2"><Button size="sm" variant="outline" disabled={run.isPending} onClick={() => run.mutate({ id: task.id })} className="h-9 rounded-lg border-neutral-200 text-xs">{run.isPending && run.variables?.id === task.id ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Play className="mr-1.5 h-3.5 w-3.5" />} Run</Button>{task.status === "active" ? <Button size="icon" variant="ghost" aria-label="Pause task" disabled={pause.isPending} onClick={() => pause.mutate({ id: task.id })} className="h-9 w-9 rounded-lg text-neutral-400"><CirclePause className="h-4 w-4" /></Button> : <Button size="icon" variant="ghost" aria-label="Resume task" disabled={resume.isPending} onClick={() => resume.mutate({ id: task.id })} className="h-9 w-9 rounded-lg text-neutral-400"><Rocket className="h-4 w-4" /></Button>}<Button size="icon" variant="ghost" aria-label="Edit task" onClick={() => { setShowCreate(false); setEditingId(task.id); }} className="h-9 w-9 rounded-lg text-neutral-400 hover:bg-neutral-50 hover:text-neutral-700"><Pencil className="h-4 w-4" /></Button><Button size="icon" variant="ghost" aria-label="Delete task" onClick={() => setPendingDelete(task)} className="h-9 w-9 rounded-lg text-neutral-400 hover:bg-neutral-50 hover:text-neutral-600"><Trash2 className="h-4 w-4" /></Button></div></CardContent></Card>) : <div className="rounded-2xl border border-dashed border-neutral-200 py-24 text-center"><span className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-neutral-50 text-neutral-600"><Copy className="h-5 w-5" /></span><p className="mt-4 text-sm font-medium text-neutral-700">Start with a research question.</p><p className="mt-1 text-xs text-neutral-400">Your task determines what Intelis searches, evaluates, and reports.</p></div>}
    </div>
    <AlertDialog open={pendingDelete !== null} onOpenChange={open => { if (!open && !remove.isPending) setPendingDelete(null); }}>
      <AlertDialogContent>
        <AlertDialogHeader><AlertDialogTitle>Delete “{pendingDelete?.name}”?</AlertDialogTitle><AlertDialogDescription>The task and its schedule are removed. Findings and reports it already produced stay in your workspace.</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter><AlertDialogCancel disabled={remove.isPending}>Cancel</AlertDialogCancel><AlertDialogAction disabled={remove.isPending} onClick={event => { event.preventDefault(); if (pendingDelete) remove.mutate({ id: pendingDelete.id }); }} className="bg-neutral-600 text-white hover:bg-neutral-700">{remove.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Delete task</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>;
}

function TaskComposer({ initial, collections, onCancel, onSubmit, busy }: { initial?: Task; collections: Collection[]; busy: boolean; onCancel: () => void; onSubmit: (value: TaskValues) => void }) {
  const parsed = initial ? parseSchedule(initial.cronExpression) : defaultSchedule;
  const [name, setName] = useState(initial?.name ?? "");
  const [request, setRequest] = useState(initial?.naturalLanguageRequest ?? "");
  const [collectionId, setCollectionId] = useState<number | null>(initial?.collectionId ?? null);
  const [selectedSources, setSelectedSources] = useState<Source[]>((initial?.sources as Source[] | undefined) ?? ["web"]);
  const [urls, setUrls] = useState((initial?.sourceFilters.include ?? []).join(", "));
  const [keywords, setKeywords] = useState((initial?.keywords ?? []).join(", "));
  const [topics, setTopics] = useState((initial?.topics ?? []).join(", "));
  const [schedule, setSchedule] = useState<ScheduleState>(parsed ?? defaultSchedule);
  // Tasks whose cron the picker cannot represent keep their expression until the user picks a new cadence.
  const [keepRawCron, setKeepRawCron] = useState(Boolean(initial && !parsed));
  const [profile, setProfile] = useState<"scheduled" | "high_throughput">(initial?.executionProfile ?? "scheduled");
  const [emailEnabled, setEmailEnabled] = useState(initial?.emailEnabled ?? false);
  const [email, setEmail] = useState(initial?.deliveryEmail ?? "");
  const patch = (values: Partial<ScheduleState>) => { setKeepRawCron(false); setSchedule(current => ({ ...current, ...values })); };
  const cronExpression = keepRawCron && initial ? initial.cronExpression : scheduleCron(schedule);
  const { frequency, time, weekday, every, unit } = schedule;

  const submit = () => onSubmit({ name, naturalLanguageRequest: request, collectionId, sources: selectedSources, keywords: splitList(keywords), topics: splitList(topics), sourceFilters: { include: splitList(urls, /\n|,/), exclude: initial?.sourceFilters.exclude ?? [] }, cronExpression, executionProfile: profile, emailEnabled, deliveryEmail: email || undefined });

  return <Card className="border-neutral-100 bg-neutral-50/40 shadow-[0_8px_28px_rgb(0_0_0/0.10)]"><CardContent className="p-5 md:p-6"><div className="mb-5 flex items-center justify-between"><div><p className="text-sm font-semibold text-neutral-800">{initial ? `Edit “${initial.name}”` : "Define your intelligence brief"}</p><p className="mt-1 text-xs text-neutral-500">Choose when Intelis should refresh your research. All times are stored in UTC.</p></div><button onClick={onCancel} className="text-xs font-medium text-neutral-500 hover:text-neutral-800">Cancel</button></div><div className="grid gap-5 md:grid-cols-2"><Field label="Task name"><Input value={name} onChange={event => setName(event.target.value)} placeholder="Competitive landscape watch" className="bg-white dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200" /></Field><div><p className="mb-2 text-xs font-medium text-neutral-600">Schedule</p><div className="grid grid-cols-4 gap-1 rounded-xl border border-neutral-200 bg-white p-1 dark:border-neutral-700 dark:bg-neutral-800">{(["hourly", "daily", "weekly", "custom"] as Frequency[]).map(option => <button key={option} type="button" onClick={() => patch({ frequency: option })} className={`rounded-lg px-2 py-2 text-[11px] font-medium capitalize transition-colors ${!keepRawCron && frequency === option ? "bg-[#000000] text-white shadow-sm" : "text-neutral-500 hover:bg-neutral-50 dark:hover:bg-neutral-700"}`}>{option}</button>)}</div></div><div className="md:col-span-2 rounded-xl border border-neutral-200 bg-white dark:border-neutral-700 dark:bg-neutral-800/80 p-4">{keepRawCron && initial ? <p className="text-xs text-neutral-600">Keeping the current schedule <code className="rounded bg-neutral-100 px-1.5 py-0.5 dark:bg-neutral-700">{initial.cronExpression}</code> UTC. Pick a cadence above to replace it.</p> : <div className="flex flex-col gap-4 sm:flex-row sm:items-end">{frequency !== "custom" && <Field label={frequency === "hourly" ? "Minute past the hour" : "Time (UTC)"}><Input type={frequency === "hourly" ? "number" : "time"} min={frequency === "hourly" ? 0 : undefined} max={frequency === "hourly" ? 59 : undefined} value={frequency === "hourly" ? time.split(":")[1] : time} onChange={event => frequency === "hourly" ? patch({ time: `00:${String(Math.min(59, Math.max(0, Number(event.target.value) || 0))).padStart(2, "0")}` }) : patch({ time: event.target.value })} className="bg-white dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 sm:w-40" /></Field>}{frequency === "weekly" && <Field label="Day"><select value={weekday} onChange={event => patch({ weekday: event.target.value })} className="h-9 w-full rounded-lg border border-input bg-white dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 px-3 text-sm text-neutral-700 sm:w-40">{weekdays.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>}{frequency === "custom" && <><Field label="Repeat every"><Input type="number" min={1} value={every} onChange={event => patch({ every: event.target.value })} className="bg-white dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 sm:w-28" /></Field><Field label="Unit"><select value={unit} onChange={event => patch({ unit: event.target.value as CustomUnit })} className="h-9 w-full rounded-lg border border-input bg-white dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 px-3 text-sm text-neutral-700 sm:w-36"><option value="minutes">Minutes</option><option value="hours">Hours</option><option value="days">Days</option></select></Field>{unit !== "minutes" && <Field label="At (UTC)"><Input type="time" value={time} onChange={event => patch({ time: event.target.value })} className="bg-white dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 sm:w-40" /></Field>}</>}<div className="sm:ml-auto"><p className="text-[10px] font-semibold uppercase tracking-[0.13em] text-neutral-600">Next cadence</p><p className="mt-1 text-xs font-medium text-neutral-700">{scheduleSummary(schedule)}</p></div></div>}</div><div className="md:col-span-2"><Field label="What should Intelis research?"><Textarea value={request} onChange={event => setRequest(event.target.value)} placeholder="Monitor material developments, funding, partnerships, and strategic moves among..." className="min-h-24 bg-white dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200" /></Field></div><Field label="Source channels"><div className="flex flex-wrap gap-4 pt-2">{sources.map(source => <label key={source} className="flex items-center gap-2 text-xs capitalize text-neutral-600"><Checkbox checked={selectedSources.includes(source)} onCheckedChange={checked => setSelectedSources(current => checked ? [...current, source] : current.filter(value => value !== source))} />{source.replace("_", " ")}</label>)}</div></Field><Field label="Collection"><select value={collectionId ?? ""} onChange={event => setCollectionId(event.target.value ? Number(event.target.value) : null)} className="h-9 w-full rounded-lg border border-input bg-white px-3 text-sm text-neutral-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"><option value="">No collection</option>{collections.map(collection => <option key={collection.id} value={collection.id}>{collection.name}</option>)}</select></Field><Field label="Keywords (optional)"><Input value={keywords} onChange={event => setKeywords(event.target.value)} placeholder="market, partnership, launch" className="bg-white dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200" /></Field><Field label="Topics (optional)"><Input value={topics} onChange={event => setTopics(event.target.value)} placeholder="AI agents, enterprise software" className="bg-white dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200" /></Field><div className="md:col-span-2"><Field label="RSS feeds or web URLs"><Input value={urls} onChange={event => setUrls(event.target.value)} placeholder="https://example.com/feed.xml" className="bg-white dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200" /></Field></div><div className="md:col-span-2"><p className="mb-2 text-xs font-medium text-neutral-600">Execution profile</p><div className="grid gap-3 md:grid-cols-2"><ProfileButton selected={profile === "scheduled"} title="Scheduled" detail="Focused runs that gather and analyze a bounded set of sources." onClick={() => setProfile("scheduled")} /><ProfileButton selected={profile === "high_throughput"} title="High throughput" detail="Larger per-run discovery set for denser monitoring workflows." onClick={() => setProfile("high_throughput")} /></div></div><div className="md:col-span-2 flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white dark:border-neutral-700 dark:bg-neutral-800/70 p-4 sm:flex-row sm:items-center"><Switch checked={emailEnabled} onCheckedChange={setEmailEnabled} /><div className="flex-1"><p className="text-xs font-medium text-neutral-700">Email intelligence delivery</p><p className="mt-0.5 text-[11px] text-neutral-400">Send a report when this scheduled task completes or detects a change.</p></div>{emailEnabled && <Input value={email} onChange={event => setEmail(event.target.value)} placeholder="you@company.com" type="email" className="sm:max-w-64 bg-white dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200" />}</div></div><div className="mt-6 flex justify-end gap-2"><Button variant="outline" onClick={onCancel} className="rounded-lg">Cancel</Button><Button disabled={busy || !name.trim() || !request.trim() || !selectedSources.length} onClick={submit} className="rounded-lg bg-neutral-950 text-white hover:bg-neutral-800">{busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : initial ? <Pencil className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}{initial ? "Save changes" : "Create research task"}</Button></div></CardContent></Card>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="block"><span className="mb-2 block text-xs font-medium text-neutral-600">{label}</span>{children}</label>; }
function ProfileButton({ title, detail, selected, onClick }: { title: string; detail: string; selected: boolean; onClick: () => void }) { return <button type="button" onClick={onClick} className={`rounded-xl border p-4 text-left transition-colors ${selected ? "border-neutral-300 bg-neutral-50" : "border-neutral-200 bg-white hover:border-neutral-300 dark:border-neutral-700 dark:bg-neutral-800 dark:hover:border-neutral-600"}`}><div className="flex items-center justify-between"><p className="text-sm font-semibold text-neutral-700">{title}</p><span className={`h-3 w-3 rounded-full border-2 ${selected ? "border-neutral-600 bg-neutral-600 shadow-[0_0_0_3px_rgb(229_229_229)]" : "border-neutral-300"}`} /></div><p className="mt-1 text-xs leading-5 text-neutral-500">{detail}</p></button>; }
function TaskRows() { return <div className="space-y-3">{Array.from({ length: 3 }).map((_, index) => <div key={index} className="h-28 animate-pulse rounded-2xl bg-neutral-100" />)}</div>; }
