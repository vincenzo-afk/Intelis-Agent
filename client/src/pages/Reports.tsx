import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { exportReportPdf, exportReportsCsv } from "@/lib/researchExport";
import { trpc } from "@/lib/trpc";
import { ChevronDown, FileDown, FileText, Inbox, Loader2, TableProperties } from "lucide-react";
import { useEffect, useState } from "react";
import { Streamdown } from "streamdown";
import { toast } from "sonner";

const reportTypes = ["all", "summary", "digest", "alert"] as const;
type ReportFilter = (typeof reportTypes)[number];

const formatDate = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });

export default function Reports() {
  const reports = trpc.intelligence.reports.list.useQuery();
  const [exportingId, setExportingId] = useState<number | null>(null);
  const [filter, setFilter] = useState<ReportFilter>("all");
  const [expanded, setExpanded] = useState<Set<number>>(() => new Set());
  const allItems = reports.data ?? [];
  const items = filter === "all" ? allItems : allItems.filter(report => report.reportType === filter);
  const toggleExpanded = (id: number) => setExpanded(current => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; });

  // Ask Mode cites reports as /reports#report-<id>: open and scroll to that report once loaded.
  useEffect(() => {
    const id = Number(/^#report-(\d+)$/.exec(window.location.hash)?.[1]);
    if (!id || !allItems.some(report => report.id === id)) return;
    setFilter("all");
    setExpanded(current => new Set(current).add(id));
    requestAnimationFrame(() => document.getElementById(`report-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }, [allItems.length]);
  const exportPdf = async (report: typeof items[number]) => {
    setExportingId(report.id);
    try {
      await exportReportPdf(report);
      toast.success("PDF export is ready.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create the PDF export.");
    } finally {
      setExportingId(null);
    }
  };

  return <div className="animate-fade-up mx-auto max-w-[1100px] space-y-7 pb-12">
    <header className="flex flex-col justify-between gap-5 border-b border-neutral-200/70 pb-7 md:flex-row md:items-end">
      <div><p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-neutral-600">Delivery archive</p><h1 className="font-display text-3xl font-semibold tracking-[-0.035em] text-neutral-950">Intelligence reports</h1><p className="mt-2 text-sm text-neutral-500">Structured summaries, digests, and alerts produced by completed research runs.</p></div>
      <div className="flex flex-wrap items-center gap-2"><div role="tablist" aria-label="Filter reports by type" className="flex gap-1 rounded-xl border border-neutral-200 bg-white p-1 dark:border-neutral-700 dark:bg-neutral-800">{reportTypes.map(type => <button key={type} type="button" role="tab" aria-selected={filter === type} onClick={() => setFilter(type)} className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${filter === type ? "bg-[#000000] text-white" : "text-neutral-500 hover:bg-neutral-50 dark:hover:bg-neutral-700"}`}>{type}</button>)}</div><Button variant="outline" disabled={!items.length} onClick={() => { exportReportsCsv(items); toast.success("Research-result CSV export is ready."); }} className="rounded-xl border-neutral-200 bg-white dark:border-neutral-700 dark:bg-neutral-800"><TableProperties className="mr-2 h-4 w-4 text-neutral-600" /> Export {filter === "all" ? "all" : filter} CSV</Button></div>
    </header>
    <div className="space-y-3">{items.length ? items.map(report => <Card key={report.id} id={`report-${report.id}`} className="scroll-mt-6 border-neutral-200/80 bg-white dark:border-neutral-700 dark:bg-neutral-800"><CardContent className="p-5"><div className="flex items-start gap-4"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-neutral-50 text-neutral-600"><FileText className="h-4 w-4" /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex flex-wrap items-center gap-2"><h2 className="text-sm font-semibold text-neutral-800">{report.title}</h2><Badge className="rounded-full bg-neutral-100 text-[10px] font-medium capitalize text-neutral-500 hover:bg-neutral-100">{report.reportType}</Badge></div><Button size="sm" variant="outline" disabled={exportingId === report.id} onClick={() => exportPdf(report)} className="h-8 shrink-0 rounded-lg border-neutral-200 text-xs"><>{exportingId === report.id ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <FileDown className="mr-1.5 h-3.5 w-3.5" />}</>PDF</Button></div>{expanded.has(report.id) ? <div className="mt-3 text-sm leading-6 text-neutral-700 dark:text-neutral-200"><Streamdown>{report.content}</Streamdown></div> : <p className="mt-2 line-clamp-3 whitespace-pre-line text-xs leading-5 text-neutral-500">{report.content}</p>}<div className="mt-3 flex items-center justify-between gap-3"><p className="text-[11px] text-neutral-400">{formatDate.format(new Date(report.createdAt))}</p><button type="button" aria-expanded={expanded.has(report.id)} onClick={() => toggleExpanded(report.id)} className="flex items-center gap-1 text-xs font-medium text-neutral-600 hover:text-neutral-700">{expanded.has(report.id) ? "Collapse" : "Read full report"}<ChevronDown className={`h-3.5 w-3.5 transition-transform ${expanded.has(report.id) ? "rotate-180" : ""}`} /></button></div></div></div></CardContent></Card>) : <div className="rounded-2xl border border-dashed border-neutral-200 py-24 text-center"><Inbox className="mx-auto h-6 w-6 text-neutral-300" /><p className="mt-4 text-sm font-medium text-neutral-600">{filter === "all" ? "No reports have been generated." : `No ${filter} reports yet.`}</p><p className="mt-1 text-xs text-neutral-400">Completed runs will format and deliver reports here.</p></div>}</div>
  </div>;
}
