import { AIChatBox, type Message } from "@/components/AIChatBox";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { BookOpenText, History, Loader2, MessageSquarePlus, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

type Citation = { findingId: number; title: string; url: string };
const historyDate = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

export default function AskMode() {
  const utils = trpc.useUtils();
  const [messages, setMessages] = useState<Message[]>([]); const [citations, setCitations] = useState<Citation[]>([]); const [conversationId, setConversationId] = useState<number>();
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const conversations = trpc.intelligence.ask.conversations.useQuery();
  const ask = trpc.intelligence.ask.query.useMutation({ onSuccess: response => { setConversationId(response.conversationId); setMessages(current => [...current, { role: "assistant", content: response.answer }]); setCitations(response.citations); utils.intelligence.ask.conversations.invalidate(); }, onError: error => { setMessages(current => current.slice(0, -1)); toast.error(error.message); } });
  const removeConversation = trpc.intelligence.ask.removeConversation.useMutation({ onSuccess: (_, input) => { if (input.conversationId === conversationId) startNew(); utils.intelligence.ask.conversations.invalidate(); toast.success("Conversation deleted"); }, onError: error => toast.error(error.message) });
  const send = (question: string) => { setMessages(current => [...current, { role: "user", content: question }]); ask.mutate({ question, conversationId }); };
  const startNew = () => { setConversationId(undefined); setMessages([]); setCitations([]); };
  const openConversation = async (id: number) => {
    if (ask.isPending) return;
    setLoadingId(id);
    try {
      const history = await utils.intelligence.ask.history.fetch({ conversationId: id });
      setConversationId(id);
      setMessages(history.messages.map(message => ({ role: message.role, content: message.content })));
      setCitations([...history.messages].reverse().find(message => message.role === "assistant")?.citations ?? []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not open the conversation.");
    } finally {
      setLoadingId(null);
    }
  };

  return <div className="animate-fade-up mx-auto max-w-[1280px] space-y-7 pb-12"><header className="flex flex-col justify-between gap-4 border-b border-neutral-200/70 pb-7 md:flex-row md:items-end"><div><p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-neutral-600">Knowledge retrieval</p><h1 className="font-display text-3xl font-semibold tracking-[-0.035em] text-neutral-950">Ask Mode</h1><p className="mt-2 max-w-2xl text-sm text-neutral-500">Ask a question of your accumulated research. Every answer is constrained to the source records Intelis has collected.</p></div><Button variant="outline" disabled={!messages.length || ask.isPending} onClick={startNew} className="rounded-xl border-neutral-200 bg-white dark:border-neutral-700 dark:bg-neutral-800"><MessageSquarePlus className="mr-2 h-4 w-4 text-neutral-600" />New conversation</Button></header><div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_310px]"><AIChatBox messages={messages} onSendMessage={send} isLoading={ask.isPending} height="620px" placeholder="Ask about your research…" emptyStateMessage="Your research base is ready for a question." suggestedPrompts={["What are the most important changes in my research?", "Which entities are appearing across multiple sources?", "What evidence is strongest in the latest findings?"]} className="border-neutral-200/90 shadow-[0_6px_28px_rgb(15_23_42/0.06)]" /><aside className="space-y-4"><div className="rounded-2xl bg-[#000000] p-5 text-white"><Sparkles className="h-4 w-4 text-neutral-300" /><h2 className="mt-4 text-sm font-semibold">Grounded answers</h2><p className="mt-2 text-xs leading-5 text-neutral-300">Intelis selects research records first, then asks the model to answer only from that evidence.</p></div><div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-700 dark:bg-neutral-800"><div className="flex items-center gap-2"><BookOpenText className="h-4 w-4 text-neutral-600" /><h2 className="text-sm font-semibold text-neutral-800">Evidence cited</h2></div><div className="mt-4 space-y-3">{citations.length ? citations.map(citation => <a key={citation.findingId} href={citation.url} target={citation.url.startsWith("/") ? undefined : "_blank"} rel="noreferrer" className="block rounded-xl border border-neutral-100 p-3 transition-colors hover:bg-neutral-50 dark:border-neutral-700 dark:hover:bg-neutral-700/50"><p className="line-clamp-2 text-xs font-medium leading-5 text-neutral-700">{citation.title}</p><p className="mt-2 text-[10px] text-neutral-600">{citation.url.startsWith("/") ? "Open report →" : "Open source ↗"}</p></a>) : <p className="text-xs leading-5 text-neutral-400">Citations for the latest answer will appear here.</p>}</div></div><div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-700 dark:bg-neutral-800"><div className="flex items-center gap-2"><History className="h-4 w-4 text-neutral-600" /><h2 className="text-sm font-semibold text-neutral-800">Past conversations</h2></div><div className="mt-4 max-h-72 space-y-1 overflow-y-auto">{conversations.data?.length ? conversations.data.map(conversation => <div key={conversation.id} className={`group flex items-center gap-1 rounded-lg pr-1 ${conversation.id === conversationId ? "bg-neutral-50 dark:bg-neutral-500/10" : "hover:bg-neutral-50 dark:hover:bg-neutral-700/50"}`}><button type="button" disabled={ask.isPending} onClick={() => openConversation(conversation.id)} className="min-w-0 flex-1 px-3 py-2 text-left disabled:opacity-60"><p className="truncate text-xs font-medium text-neutral-700">{conversation.title}</p><p className="mt-0.5 text-[10px] text-neutral-400">{historyDate.format(new Date(conversation.updatedAt))}</p></button>{loadingId === conversation.id ? <Loader2 className="h-3.5 w-3.5 animate-spin text-neutral-400" /> : <Button size="icon" variant="ghost" aria-label={`Delete conversation ${conversation.title}`} disabled={removeConversation.isPending} onClick={() => removeConversation.mutate({ conversationId: conversation.id })} className="h-7 w-7 text-neutral-300 opacity-0 hover:text-neutral-600 focus-visible:opacity-100 group-hover:opacity-100"><Trash2 className="h-3.5 w-3.5" /></Button>}</div>) : <p className="text-xs leading-5 text-neutral-400">Your questions are saved here so you can pick up where you left off.</p>}</div></div></aside></div></div>;
}
