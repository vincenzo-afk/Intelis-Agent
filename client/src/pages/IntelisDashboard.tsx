import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { exportFindingsCsv, exportFindingsPdf } from "@/lib/researchExport";
import { trpc } from "@/lib/trpc";
import TaskScheduleBoard from "@/components/TaskScheduleBoard";
import { ArrowUpRight, BrainCircuit, CalendarClock, CheckCircle2, FileDown, FileSearch, Play, Radar, Sparkles, TableProperties } from "lucide-react";
import { useLocation } from "wouter";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

const dateFormat = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export default function IntelisDashboard() {
  const [, navigate] = useLocation();
  const dashboard = trpc.intelligence.dashboard.useQuery();
  const runNow = trpc.intelligence.tasks.runNow.useMutation({ onSuccess: result => { dashboard.refetch(); toast.success(`Pipeline complete — ${result.findingCount} findings analyzed.`); }, onError: error => toast.error(error.message) });
  const data = dashboard.data;

  const metrics = data?.metrics ?? { activeTasks: 0, totalFindings: 0, averageQuality: 0, successfulRuns: 0, totalRuns: 0, totalTasks: 0 };
  const cards = [
    { label: "Active research", value: metrics.activeTasks, detail: `${metrics.totalTasks} configured tasks`, icon: Radar, tint: "bg-neutral-500/10 text-neutral-600" },
    { label: "Knowledge signals", value: metrics.totalFindings, detail: "analyzed source records", icon: FileSearch, tint: "bg-neutral-500/10 text-neutral-600" },
    { label: "Source quality", value: `${metrics.averageQuality}%`, detail: "average intelligence score", icon: Sparkles, tint: "bg-neutral-500/10 text-neutral-600" },
    { label: "Pipeline health", value: `${metrics.successfulRuns}/${metrics.totalRuns}`, detail: "completed research runs", icon: CheckCircle2, tint: "bg-neutral-500/10 text-neutral-600" },
  ];

  if (dashboard.isLoading) return <DashboardSkeleton />;

  return <div className="animate-fade-up mx-auto max-w-[1440px] space-y-8 px-1 pb-12">
    <header className="flex flex-col justify-between gap-5 border-b border-neutral-200/70 pb-7 md:flex-row md:items-end">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-neutral-600">Intelligence overview</p>
        <h1 className="font-display text-3xl font-semibold tracking-[-0.035em] text-neutral-950 md:text-4xl">Your research, in focus.</h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-neutral-500">A living view of the questions you are monitoring, the sources arriving, and the changes worth your attention.</p>
        {dashboard.error && <p className="mt-3 text-xs font-medium text-neutral-600">The overview could not refresh. Your existing intelligence remains available in the workspace.</p>}
      </div>
      <Button onClick={() => navigate("/research")} className="h-10 rounded-xl bg-neutral-950 px-4 text-white shadow-sm hover:bg-neutral-800"><BrainCircuit className="mr-2 h-4 w-4" /> New research task</Button>
    </header>

    <section className="stagger grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ label, value, detail, icon: Icon, tint }) => <Card key={label} className="border-neutral-200/80 bg-white shadow-[0_1px_2px_rgb(15_23_42/0.04)]"><CardContent className="flex items-start justify-between p-5"><div><p className="text-xs font-medium text-neutral-500">{label}</p><p className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-neutral-950">{value}</p><p className="mt-2 text-xs text-neutral-400">{detail}</p></div><span className={`grid h-9 w-9 place-items-center rounded-xl ${tint}`}><Icon className="h-4 w-4" /></span></CardContent></Card>)}
    </section>

    <ResearchRequest />

    <AttentionPanel tasks={data?.tasks ?? []} runs={data?.runs ?? []} onOpen={() => navigate("/research")} />

    <TaskScheduleBoard />

    <section className="grid gap-6 xl:grid-cols-[1.45fr_0.9fr]">
      <Card className="overflow-hidden border-neutral-200/80 bg-white shadow-[0_1px_2px_rgb(15_23_42/0.04)]"><CardHeader className="flex-row items-center justify-between border-b border-neutral-100 px-6 py-5"><div><CardTitle className="text-base font-semibold text-neutral-900">Active research</CardTitle><p className="mt-1 text-xs text-neutral-500">Run on demand or review the next scheduled window.</p></div><button onClick={() => navigate("/research")} className="text-xs font-medium text-neutral-600 hover:text-neutral-700">Manage all</button></CardHeader><CardContent className="p-0">
        {data?.tasks.length ? <div className="divide-y divide-neutral-100">{data.tasks.slice(0, 5).map(task => <div key={task.id} className="group flex items-center gap-4 px-6 py-4"><span className={`h-2 w-2 shrink-0 rounded-full ${task.status === "active" ? "bg-neutral-500" : "bg-neutral-300"}`} /><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-neutral-800">{task.name}</p><p className="mt-1 truncate text-xs text-neutral-500">{task.cronExpression} UTC · {task.executionProfile === "high_throughput" ? "High throughput" : "Scheduled"}</p></div><Badge variant="secondary" className="hidden rounded-full bg-neutral-100 px-2.5 text-[10px] font-medium text-neutral-500 sm:inline-flex">{task.sources.join(" · ")}</Badge><Button variant="ghost" size="icon" aria-label={`Run ${task.name}`} disabled={runNow.isPending} onClick={() => runNow.mutate({ id: task.id })} className="h-8 w-8 rounded-lg text-neutral-400 hover:bg-neutral-50 hover:text-neutral-700"><Play className="h-3.5 w-3.5" /></Button></div>)}</div> : <EmptyPanel icon={Radar} title="No research tasks yet" detail="Create a task to begin continuously collecting intelligence." action="Create a task" onAction={() => navigate("/research")} />}
      </CardContent></Card>

      <Card className="border-neutral-200/80 bg-[#000000] text-white shadow-[0_12px_30px_rgb(15_23_42/0.12)]"><CardHeader className="pb-3"><div className="flex items-center justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-neutral-300">Ask mode</p><CardTitle className="mt-2 text-xl font-semibold tracking-[-0.02em] text-white">Your private research desk.</CardTitle></div><span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10"><Sparkles className="h-4 w-4 text-neutral-200" /></span></div></CardHeader><CardContent><p className="text-sm leading-6 text-neutral-300">Interrogate the intelligence already gathered, trace each answer to its evidence, and keep the conversation grounded in your own knowledge base.</p><Button onClick={() => navigate("/ask")} variant="secondary" className="mt-5 rounded-xl bg-white text-neutral-900 hover:bg-neutral-50">Open Ask Mode <ArrowUpRight className="ml-2 h-4 w-4" /></Button></CardContent></Card>
    </section>

    <section className="grid gap-6 xl:grid-cols-[1.2fr_1.15fr_0.9fr]">
      <Card className="border-neutral-200/80 bg-white"><CardHeader className="pb-2"><CardTitle className="text-base text-neutral-900">Emerging signals</CardTitle></CardHeader><CardContent className="space-y-4">{data?.trends.length ? data.trends.slice(0, 4).map(trend => <div key={trend.id}><div className="flex items-center justify-between gap-3"><p className="truncate text-sm font-medium text-neutral-700">{trend.label}</p><span className="text-xs font-semibold text-neutral-600">+{trend.momentum}</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-neutral-100"><div style={{ width: `${trend.momentum}%` }} className="h-full rounded-full bg-gradient-to-r from-neutral-900 to-neutral-500" /></div><p className="mt-1.5 line-clamp-1 text-xs text-neutral-400">{trend.findingCount} new signals · {trend.status}</p></div>) : <p className="py-7 text-center text-sm text-neutral-400">Trends surface after recurring research runs.</p>}</CardContent></Card>
      <Card className="border-neutral-200/80 bg-white"><CardHeader className="flex-row items-center justify-between gap-3 pb-2"><CardTitle className="text-base text-neutral-900">Latest intelligence</CardTitle><div className="flex items-center gap-1.5"><Button variant="ghost" size="sm" disabled={!data?.findings.length} onClick={() => { if (data?.findings.length) void exportFindingsPdf(data.findings); }} className="h-7 px-1.5 text-[11px] font-medium text-neutral-700 hover:bg-neutral-50 hover:text-neutral-800"><FileDown className="mr-1 h-3.5 w-3.5" />PDF</Button><Button variant="ghost" size="sm" disabled={!data?.findings.length} onClick={() => { if (data?.findings.length) exportFindingsCsv(data.findings); }} className="h-7 px-1.5 text-[11px] font-medium text-neutral-700 hover:bg-neutral-50 hover:text-neutral-800"><TableProperties className="mr-1 h-3.5 w-3.5" />CSV</Button><button onClick={() => navigate("/reports")} className="ml-1 text-xs font-medium text-neutral-600">Reports</button></div></CardHeader><CardContent className="space-y-3">{data?.findings.length ? data.findings.slice(0, 3).map(finding => <a key={finding.id} href={finding.sourceUrl} target="_blank" rel="noreferrer" className="block rounded-xl p-3 transition-colors hover:bg-neutral-50"><div className="flex items-start justify-between gap-3"><p className="line-clamp-2 text-sm font-medium leading-5 text-neutral-700">{finding.title}</p><span className="shrink-0 text-xs font-semibold text-neutral-600">{finding.qualityScore}</span></div><p className="mt-1.5 line-clamp-1 text-xs text-neutral-400">{finding.sourceName} · {finding.category}</p></a>) : <p className="py-7 text-center text-sm text-neutral-400">Findings will appear when a task completes.</p>}</CardContent></Card>
      <Card className="border-neutral-200/80 bg-white"><CardHeader className="flex-row items-center justify-between pb-2"><CardTitle className="text-base text-neutral-900">Run history</CardTitle><CalendarClock className="h-4 w-4 text-neutral-400" /></CardHeader><CardContent className="space-y-3">{data?.runs.length ? data.runs.slice(0, 4).map(run => <div key={run.id} className="flex gap-3"><span className={`mt-1.5 h-2 w-2 rounded-full ${run.status === "completed" ? "bg-neutral-500" : run.status === "failed" ? "bg-neutral-500" : "bg-neutral-400"}`} /><div className="min-w-0"><p className="text-xs font-medium capitalize text-neutral-700">{run.status} · {run.findingCount} findings</p><p className="mt-1 text-[11px] text-neutral-400">{dateFormat.format(new Date(run.createdAt))}</p></div></div>) : <p className="py-7 text-center text-sm text-neutral-400">No pipeline history yet.</p>}</CardContent></Card>
    </section>
  </div>;
}

function ResearchRequest() {
  const [query, setQuery] = useState("");
  const [email, setEmail] = useState("");
  const utils = trpc.useUtils();
  const request = trpc.intelligence.research.request.useMutation({
    onSuccess: result => {
      toast.success(`Research finished. The report was sent to ${result.email}.`);
      setQuery("");
      utils.intelligence.dashboard.invalidate();
    },
    onError: error => toast.error(error.message),
  });
  const ready = query.trim().length >= 12 && /^\S+@\S+\.\S+$/.test(email.trim());
  return <section className="animate-fade-up rounded-2xl border border-black bg-white p-6 shadow-[0_8px_30px_rgb(0_0_0/0.08)]">
    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">Ask Intelis to research</p>
    <h2 className="mt-2 font-display text-2xl tracking-[-0.03em] text-black">Tell us what to look into.</h2>
    <p className="mt-1 text-sm text-neutral-500">Intelis searches the web, analyses the sources and emails you a report. Takes a few minutes.</p>
    <form className="mt-5 grid gap-3 md:grid-cols-[1fr_260px]" onSubmit={event => { event.preventDefault(); if (ready && !request.isPending) request.mutate({ query: query.trim(), email: email.trim() }); }}>
      <textarea value={query} onChange={event => setQuery(event.target.value)} disabled={request.isPending} placeholder="e.g. Latest open-weight language model releases and how they compare on benchmarks" className="focus-ring min-h-24 rounded-xl border border-neutral-300 bg-white p-3 text-sm text-black placeholder:text-neutral-400 transition-colors focus:border-black disabled:opacity-60" />
      <div className="flex flex-col gap-3">
        <input type="email" value={email} onChange={event => setEmail(event.target.value)} disabled={request.isPending} placeholder="you@example.com" className="focus-ring h-11 rounded-xl border border-neutral-300 bg-white px-3 text-sm text-black placeholder:text-neutral-400 transition-colors focus:border-black disabled:opacity-60" />
        <button type="submit" disabled={!ready || request.isPending} className="focus-ring flex h-11 items-center justify-center gap-2 rounded-xl bg-black text-sm font-medium text-white transition-all hover:bg-neutral-800 hover:shadow-lg active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40">{request.isPending ? <><Loader2 className="h-4 w-4 animate-spin" />Researching…</> : "Research and email me"}</button>
      </div>
    </form>
    {request.isPending && <div className="mt-4 h-1 overflow-hidden rounded-full bg-neutral-100"><div className="shimmer h-full w-full" /></div>}
  </section>;
}

function AttentionPanel({ tasks, runs, onOpen }: { tasks: { id: number; name: string; status: string; scheduleCronTaskUid: string | null }[]; runs: { id: number; status: string; createdAt: Date | string }[]; onOpen: () => void }) {
  const items: { text: string; tone: "warn" | "info" }[] = [];
  const unscheduled = tasks.filter(task => task.status === "active" && !task.scheduleCronTaskUid);
  if (unscheduled.length) items.push({ text: `${unscheduled.length} active ${unscheduled.length === 1 ? "task has" : "tasks have"} no schedule yet — activate to run automatically.`, tone: "warn" });
  const failed = runs.filter(run => run.status === "failed");
  if (failed.length) items.push({ text: `${failed.length} recent ${failed.length === 1 ? "pipeline run failed" : "pipeline runs failed"} — open the task and run it again.`, tone: "warn" });
  const paused = tasks.filter(task => task.status === "paused");
  if (paused.length) items.push({ text: `${paused.length} ${paused.length === 1 ? "task is" : "tasks are"} paused and not collecting intelligence.`, tone: "info" });
  if (!items.length) return null;
  return <section className="animate-fade-up rounded-2xl border border-black bg-white p-5 shadow-[0_6px_24px_rgb(0_0_0/0.06)]"><div className="flex items-center justify-between gap-4"><div className="flex items-center gap-3"><span className="live-dot grid h-2.5 w-2.5 rounded-full bg-black" /><p className="text-sm font-semibold text-black">Needs your attention</p></div><button onClick={onOpen} className="text-xs font-medium text-neutral-600 hover:text-black">Review tasks →</button></div><ul className="mt-3 space-y-2">{items.map(item => <li key={item.text} className={`text-sm ${item.tone === "warn" ? "text-black" : "text-neutral-500"}`}>• {item.text}</li>)}</ul></section>;
}

function EmptyPanel({ icon: Icon, title, detail, action, onAction }: { icon: typeof Radar; title: string; detail: string; action: string; onAction: () => void }) {
  return <div className="flex min-h-56 flex-col items-center justify-center px-6 text-center"><span className="grid h-10 w-10 place-items-center rounded-xl bg-neutral-50 text-neutral-600"><Icon className="h-5 w-5" /></span><p className="mt-3 text-sm font-medium text-neutral-700">{title}</p><p className="mt-1 max-w-sm text-xs leading-5 text-neutral-400">{detail}</p><Button variant="outline" size="sm" onClick={onAction} className="mt-4 rounded-lg border-neutral-200 text-xs">{action}</Button></div>;
}

function DashboardSkeleton() { return <div className="animate-fade-up mx-auto max-w-[1440px] space-y-6"><Skeleton className="h-28 w-full rounded-2xl" /><div className="grid gap-3 sm:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}</div><div className="grid gap-6 xl:grid-cols-2"><Skeleton className="h-80 rounded-2xl" /><Skeleton className="h-80 rounded-2xl" /></div></div>; }
