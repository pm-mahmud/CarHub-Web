import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, MessageCircle, Send } from "lucide-react";
import toast from "react-hot-toast";
import { http, imageUrl, errorMessage } from "../api";
import { useAuth } from "../context/AuthContext";
import { shortPrice, timeAgo } from "../lib/format";
import { Avatar, Spinner } from "../components/ui";

const POLL_MS = 5000;

// Inbox + chat. URL: /messages?car=<carId>&with=<userId>
// "with" na thakle seller er shathe conversation khole (buyer "Message seller" chaple).
function Messages() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const carId = params.get("car");
  const withUser = params.get("with");

  const [conversations, setConversations] = useState(null);
  const [thread, setThread] = useState(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  const loadConversations = useCallback(async () => {
    try {
      const res = await http.get("/messages/conversations");
      setConversations(res.data);
    } catch (err) {
      toast.error(errorMessage(err, "Failed to load messages"));
      setConversations([]);
    }
  }, []);

  const loadThread = useCallback(async () => {
    if (!carId) return;
    try {
      const res = await http.get("/messages/thread", {
        params: { carId, withUser: withUser || undefined },
      });
      setThread(res.data);
    } catch (err) {
      toast.error(errorMessage(err, "Failed to load conversation"));
      setParams({});
    }
  }, [carId, withUser, setParams]);

  useEffect(() => {
    loadConversations();
    const t = setInterval(loadConversations, POLL_MS * 3);
    return () => clearInterval(t);
  }, [loadConversations]);

  useEffect(() => {
    setThread(null);
    loadThread();
    const t = setInterval(loadThread, POLL_MS);
    return () => clearInterval(t);
  }, [loadThread]);

  const msgCount = thread?.messages.length ?? 0;
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [msgCount]);

  const send = async (e) => {
    e.preventDefault();
    const body = draft.trim();
    if (!body || !thread) return;
    setSending(true);
    try {
      await http.post("/messages", { carId: thread.car.id, toUserId: thread.other.id, body });
      setDraft("");
      await Promise.all([loadThread(), loadConversations()]);
    } catch (err) {
      toast.error(errorMessage(err, "Failed to send message"));
    } finally {
      setSending(false);
    }
  };

  const isActive = (c) =>
    String(c.car_id) === carId &&
    (withUser ? String(c.other_id) === withUser : c.other_id === c.seller_id);

  const iAmSeller = thread && thread.car.user_id === user.id;
  const canSend = thread && (!iAmSeller || thread.messages.length > 0);

  return (
    <div className="container-page py-6">
      <h1 className="section-title mb-5">Messages</h1>

      <div className="card grid h-[calc(100vh-12rem)] min-h-[480px] overflow-hidden md:grid-cols-[320px_1fr]">
        {/* Conversation list */}
        <aside className={`min-h-0 overflow-y-auto border-r border-cream-200 scroll-thin ${carId ? "hidden md:block" : ""}`}>
          {!conversations ? (
            <Spinner />
          ) : conversations.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">
              <MessageCircle className="mx-auto mb-3 h-10 w-10 text-gold-500" />
              No conversations yet. Open a car and press <b>Message seller</b>.
            </div>
          ) : (
            conversations.map((c) => (
              <Link
                key={`${c.car_id}-${c.other_id}`}
                to={`/messages?car=${c.car_id}&with=${c.other_id}`}
                className={`flex gap-3 border-b border-cream-200 p-4 transition hover:bg-cream-50 ${
                  isActive(c) ? "bg-cream-100" : ""
                }`}
              >
                <img src={imageUrl(c.car_image)} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold">{c.other_name}</span>
                    <span className="shrink-0 text-[11px] text-slate-400">{timeAgo(c.last_at)}</span>
                  </div>
                  <p className="truncate text-xs font-medium text-gold-600">{c.car_name}</p>
                  <div className="flex items-center justify-between gap-2">
                    <p className={`truncate text-xs ${c.unread ? "font-semibold text-ink" : "text-slate-500"}`}>
                      {c.last_sender_id === user.id ? "You: " : ""}
                      {c.last_body}
                    </p>
                    {c.unread > 0 && (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white">
                        {c.unread}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            ))
          )}
        </aside>

        {/* Thread */}
        <section className={`flex min-h-0 flex-col ${carId ? "" : "hidden md:flex"}`}>
          {!carId ? (
            <div className="m-auto text-center text-slate-500">
              <MessageCircle className="mx-auto mb-3 h-12 w-12 text-gold-300" />
              Select a conversation
            </div>
          ) : !thread ? (
            <Spinner className="m-auto" />
          ) : (
            <>
              <header className="flex items-center gap-3 border-b border-cream-200 p-3">
                <button className="btn-icon md:hidden" onClick={() => setParams({})} aria-label="Back to conversations">
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <Avatar name={thread.other.username} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{thread.other.username}</p>
                  <p className="truncate text-xs text-slate-500">
                    {iAmSeller ? "Interested buyer" : "Seller"}
                  </p>
                </div>
                <Link to={`/cars/${thread.car.id}`} className="hidden items-center gap-2 rounded-xl border border-gold-300 p-1.5 pr-3 hover:shadow-soft sm:flex">
                  <img src={imageUrl(thread.car.image)} alt="" className="h-9 w-12 rounded-lg object-cover" />
                  <div className="text-left">
                    <p className="max-w-40 truncate text-xs font-bold">{thread.car.name}</p>
                    <p className="text-xs text-brand">
                      {shortPrice(thread.car.price)} {thread.car.sold ? "· Sold" : ""}
                    </p>
                  </div>
                </Link>
              </header>

              <div className="flex-1 space-y-3 overflow-y-auto bg-cream-50 p-4 scroll-thin">
                {thread.messages.length === 0 && (
                  <p className="mt-10 text-center text-sm text-slate-500">
                    Say hi to {thread.other.username} about <b>{thread.car.name}</b> 👋
                  </p>
                )}
                {thread.messages.map((m) => {
                  const mine = m.sender_id === user.id;
                  return (
                    <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                        mine ? "rounded-br-md bg-brand text-white" : "rounded-bl-md border border-cream-200 bg-white"
                      }`}>
                        <p className="whitespace-pre-wrap break-words">{m.body}</p>
                        <p className={`mt-1 text-[10px] ${mine ? "text-blue-100" : "text-slate-400"}`}>
                          {timeAgo(m.created_at)}
                          {mine && m.read_at ? " · Seen" : ""}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              {canSend ? (
                <form onSubmit={send} className="flex items-end gap-2 border-t border-cream-200 p-3">
                  <textarea
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) send(e);
                    }}
                    maxLength={2000}
                    rows={1}
                    placeholder="Write a message… (Enter to send)"
                    className="input max-h-32 flex-1 resize-none"
                  />
                  <button type="submit" disabled={sending || !draft.trim()} className="btn btn-primary h-11 w-11 p-0" aria-label="Send">
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              ) : (
                <p className="border-t border-cream-200 p-4 text-center text-sm text-slate-500">
                  Buyers start the conversation — you can reply once they message you.
                </p>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default Messages;
