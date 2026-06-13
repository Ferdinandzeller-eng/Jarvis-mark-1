import { createFileRoute } from "@tanstack/react-router";
import { useState, useRef, useEffect, useMemo } from "react";
import {
  Send, Phone, PhoneOff, Volume2, VolumeX, Settings, X,
  ChevronRight, Zap, PanelLeft, Plus, Cpu, Trash2,
} from "lucide-react";

export const Route = createFileRoute("/")({ component: App });

// ─── Types ───────────────────────────────────────────────────────────────────

type Action = { type: string; [k: string]: unknown };
type Msg = { role: "user" | "jarvis"; text: string; ts: string; actions?: Action[] };
type Session = { id: string; title: string; startedAt: string; messages: Msg[] };
type Screen = "onboarding" | "main";

// ─── Storage ──────────────────────────────────────────────────────────────────

const SK = {
  configured: "jarvis_configured",
  webhook: "jarvis_webhook",
  username: "jarvis_username",
  voice: "jarvis_voice",
  sessions: "jarvis_sessions_v2",
};

function loadConfig() {
  return {
    configured: localStorage.getItem(SK.configured) === "true",
    webhook: localStorage.getItem(SK.webhook) ?? "",
    username: localStorage.getItem(SK.username) ?? "",
    voice: localStorage.getItem(SK.voice) ?? "",
  };
}

function saveConfig(webhook: string, username: string, voice: string) {
  localStorage.setItem(SK.configured, "true");
  localStorage.setItem(SK.webhook, webhook);
  localStorage.setItem(SK.username, username);
  localStorage.setItem(SK.voice, voice);
}

function loadSessions(): Session[] {
  try { return JSON.parse(localStorage.getItem(SK.sessions) ?? "[]"); } catch { return []; }
}

function persistSessions(sessions: Session[]) {
  localStorage.setItem(SK.sessions, JSON.stringify(sessions.slice(0, 50)));
}

function mkSession(msgs: Msg[]): Session {
  return { id: crypto.randomUUID(), title: "Neues Gespräch", startedAt: new Date().toISOString(), messages: msgs };
}

function ts() { return new Date().toISOString(); }

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" });
}

// ─── PC Control bridge (Electron only) ───────────────────────────────────────

declare global {
  interface Window {
    jarvis?: { executeActions: (a: Action[]) => Promise<{ type: string; success: boolean; error?: string }[]>; platform: string };
  }
}

async function execActions(actions: Action[]): Promise<void> {
  if (!window.jarvis?.executeActions) return;
  await window.jarvis.executeActions(actions);
}

// ─── Response parsing ─────────────────────────────────────────────────────────

function extractReply(d: unknown): string {
  if (d == null) return "";
  if (typeof d === "string") return d;
  if (Array.isArray(d)) return extractReply(d[0]);
  if (typeof d === "object") {
    const o = d as Record<string, unknown>;
    return extractReply(o.reply ?? o.response ?? o.output ?? o.answer ?? o.text ?? o.message ?? o.content);
  }
  return String(d);
}

function extractActions(d: unknown): Action[] {
  if (d == null || typeof d !== "object" || Array.isArray(d)) return [];
  const o = d as Record<string, unknown>;
  return Array.isArray(o.actions) ? (o.actions as Action[]) : [];
}

// ─── App root ─────────────────────────────────────────────────────────────────

function App() {
  const cfg = loadConfig();
  const [screen, setScreen] = useState<Screen>(cfg.configured ? "main" : "onboarding");
  const [webhook, setWebhook] = useState(cfg.webhook);
  const [username, setUsername] = useState(cfg.username);
  const [voice, setVoice] = useState(cfg.voice);

  function onSetupComplete(wh: string, name: string, v: string) {
    saveConfig(wh, name, v);
    setWebhook(wh); setUsername(name); setVoice(v);
    setScreen("main");
  }

  function onSettingsSave(wh: string, name: string, v: string) {
    saveConfig(wh, name, v);
    setWebhook(wh); setUsername(name); setVoice(v);
  }

  if (screen === "onboarding") return <Onboarding onComplete={onSetupComplete} />;
  return <Jarvis webhook={webhook} username={username} voiceName={voice} onSettingsSave={onSettingsSave} />;
}

// ─── Onboarding ───────────────────────────────────────────────────────────────

function Onboarding({ onComplete }: { onComplete: (wh: string, name: string, voice: string) => void }) {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [name, setName] = useState("");
  const [webhook, setWebhook] = useState("");
  const [error, setError] = useState("");

  function validate() {
    if (!name.trim()) { setError("Bitte gib deinen Namen ein."); return false; }
    if (!webhook.trim() || !webhook.startsWith("http")) { setError("Bitte gib eine gültige Webhook-URL ein."); return false; }
    setError(""); return true;
  }

  function finish() {
    if (!validate()) return;
    setStep(2);
    setTimeout(() => onComplete(webhook.trim(), name.trim(), ""), 1500);
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-background text-foreground font-mono flex items-center justify-center">
      <GridBackdrop /><Scanlines />
      <div className="relative z-10 w-full max-w-md px-6">

        {step === 0 && (
          <div className="flex flex-col items-center gap-8 animate-in fade-in duration-700">
            <Orb size="sm" />
            <div className="text-center">
              <h1 className="text-4xl font-bold tracking-[0.4em] text-[var(--jarvis-cyan)]" style={{ textShadow: "0 0 20px var(--jarvis-cyan-glow)" }}>
                JARVIS
              </h1>
              <p className="mt-2 text-xs uppercase tracking-[0.3em] text-[var(--jarvis-cyan)]/60">
                Just A Rather Very Intelligent System · v2
              </p>
            </div>
            <p className="text-center text-sm text-[var(--jarvis-cyan)]/70 leading-relaxed">
              Willkommen. Lass uns JARVIS in wenigen Sekunden einrichten.
            </p>
            <button onClick={() => setStep(1)} className={btnCls}>
              Einrichten <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {step === 1 && (
          <div className="flex flex-col gap-6 animate-in fade-in duration-500">
            <div className="text-center">
              <p className="text-[0.65rem] uppercase tracking-widest text-[var(--jarvis-cyan)]/50">Konfiguration</p>
              <h2 className="mt-2 text-xl font-bold tracking-widest text-[var(--jarvis-cyan)]">Setup</h2>
            </div>
            <div className="rounded-lg border border-[var(--jarvis-cyan)]/30 bg-[var(--jarvis-deep)]/60 p-6 backdrop-blur-sm flex flex-col gap-5">
              <Field label="Dein Name">
                <input autoFocus type="text" value={name} onChange={e => setName(e.target.value)} placeholder="z.B. Ferdinand" className={inputCls} />
              </Field>
              <Field label="n8n Webhook URL">
                <input type="url" value={webhook} onChange={e => setWebhook(e.target.value)} onKeyDown={e => e.key === "Enter" && finish()} placeholder="https://..." className={inputCls} />
              </Field>
              {error && <p className="text-xs text-red-400">{error}</p>}
              <button onClick={finish} className={btnCls}>
                <Zap className="h-4 w-4" /> Systeme starten
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="flex flex-col items-center gap-6 animate-in fade-in duration-500">
            <Orb size="sm" pulse />
            <p className="text-sm uppercase tracking-[0.3em] text-[var(--jarvis-cyan)]">
              Systeme werden hochgefahren<span className="animate-pulse">...</span>
            </p>
          </div>
        )}
      </div>
    </main>
  );
}

// ─── Settings Modal ────────────────────────────────────────────────────────────

function SettingsModal({ webhook, username, voiceName, onSave, onClose }: {
  webhook: string; username: string; voiceName: string;
  onSave: (wh: string, name: string, voice: string) => void;
  onClose: () => void;
}) {
  const [wh, setWh] = useState(webhook);
  const [name, setName] = useState(username);
  const [voice, setVoice] = useState(voiceName);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const load = () => {
      const v = window.speechSynthesis?.getVoices() ?? [];
      if (v.length) setVoices(v);
    };
    load();
    window.speechSynthesis?.addEventListener("voiceschanged", load);
    return () => window.speechSynthesis?.removeEventListener("voiceschanged", load);
  }, []);

  function save() {
    if (!name.trim()) { setError("Name darf nicht leer sein."); return; }
    if (!wh.trim() || !wh.startsWith("http")) { setError("Ungültige Webhook-URL."); return; }
    onSave(wh.trim(), name.trim(), voice);
    setSaved(true);
    setTimeout(onClose, 800);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md rounded-lg border border-[var(--jarvis-cyan)]/40 bg-[var(--jarvis-deep)] p-6 shadow-2xl mx-4">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-sm uppercase tracking-widest text-[var(--jarvis-cyan)]">Einstellungen</h2>
          <button onClick={onClose} className="text-[var(--jarvis-cyan)]/50 hover:text-[var(--jarvis-cyan)] transition"><X className="h-4 w-4" /></button>
        </div>
        <div className="flex flex-col gap-5">
          <Field label="Dein Name">
            <input autoFocus type="text" value={name} onChange={e => setName(e.target.value)} className={inputCls} />
          </Field>
          <Field label="n8n Webhook URL">
            <input type="url" value={wh} onChange={e => setWh(e.target.value)} onKeyDown={e => e.key === "Enter" && save()} className={inputCls} />
          </Field>
          {voices.length > 0 && (
            <Field label="TTS-Stimme">
              <select value={voice} onChange={e => setVoice(e.target.value)} className={inputCls + " cursor-pointer"}>
                <option value="">Standard</option>
                {voices.map(v => (
                  <option key={v.name} value={v.name}>{v.name} ({v.lang})</option>
                ))}
              </select>
            </Field>
          )}
          {error && <p className="text-xs text-red-400">{error}</p>}
          <button onClick={save} className={
            "flex items-center justify-center gap-2 rounded border py-2.5 text-xs uppercase tracking-widest transition " +
            (saved ? "border-green-400/60 text-green-400" : "border-[var(--jarvis-cyan)]/60 text-[var(--jarvis-cyan)] hover:bg-[var(--jarvis-cyan)]/15")
          }>
            {saved ? "Gespeichert ✓" : "Speichern"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────

function Sidebar({ sessions, activeId, onSelect, onNew, onDelete, onClose }: {
  sessions: Session[]; activeId: string;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <aside className="w-60 flex-shrink-0 flex flex-col border-r border-[var(--jarvis-cyan)]/20 bg-[var(--jarvis-deep)]/90 backdrop-blur">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--jarvis-cyan)]/20">
        <span className="text-[0.6rem] uppercase tracking-widest text-[var(--jarvis-cyan)]/50">Verlauf</span>
        <div className="flex items-center gap-1">
          <button onClick={onNew} title="Neues Gespräch" className="p-1 text-[var(--jarvis-cyan)]/50 hover:text-[var(--jarvis-cyan)] transition">
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button onClick={onClose} title="Schließen" className="p-1 text-[var(--jarvis-cyan)]/50 hover:text-[var(--jarvis-cyan)] transition">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto py-1">
        {sessions.length === 0 && (
          <p className="px-4 py-4 text-xs text-[var(--jarvis-cyan)]/30 text-center">Noch keine Gespräche.</p>
        )}
        {sessions.map(s => (
          <div key={s.id} className={
            "group flex items-start gap-1 border-b border-[var(--jarvis-cyan)]/10 transition " +
            (s.id === activeId ? "bg-[var(--jarvis-cyan)]/15" : "hover:bg-[var(--jarvis-cyan)]/8")
          }>
            <button onClick={() => onSelect(s.id)} className="flex-1 text-left px-3 py-2.5 min-w-0">
              <p className={
                "truncate text-xs font-medium " +
                (s.id === activeId ? "text-[var(--jarvis-cyan)]" : "text-[var(--jarvis-cyan)]/60")
              }>{s.title}</p>
              <p className="mt-0.5 text-[0.58rem] text-[var(--jarvis-cyan)]/35">{fmtDate(s.startedAt)}</p>
            </button>
            <button onClick={() => onDelete(s.id)} className="p-2 opacity-0 group-hover:opacity-100 text-[var(--jarvis-cyan)]/30 hover:text-red-400 transition mt-1">
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>
    </aside>
  );
}

// ─── Main JARVIS ──────────────────────────────────────────────────────────────

function Jarvis({ webhook, username, voiceName, onSettingsSave }: {
  webhook: string; username: string; voiceName: string;
  onSettingsSave: (wh: string, name: string, voice: string) => void;
}) {
  const greeting = useMemo<Msg>(() => ({
    role: "jarvis",
    text: username ? `Systems online. Wie kann ich helfen, ${username}?` : "Systems online. How may I assist you?",
    ts: ts(),
  }), []);

  // ── Session state ──
  const initRef = useRef<{ session: Session; sessions: Session[] } | null>(null);
  if (!initRef.current) {
    const session = mkSession([greeting]);
    initRef.current = { session, sessions: [session, ...loadSessions()] };
  }

  const [sessions, setSessions] = useState<Session[]>(initRef.current.sessions);
  const [activeId, setActiveId] = useState<string>(initRef.current.session.id);

  const activeSession = sessions.find(s => s.id === activeId);
  const messages: Msg[] = activeSession?.messages ?? [greeting];

  function mutateMsgs(updater: (prev: Msg[]) => Msg[]) {
    setSessions(prev => {
      const next = prev.map(s => {
        if (s.id !== activeId) return s;
        const msgs = updater(s.messages);
        const userMsgs = msgs.filter(m => m.role === "user");
        const title = userMsgs.length > 0 ? userMsgs[0].text.slice(0, 45) : s.title;
        return { ...s, messages: msgs, title };
      });
      persistSessions(next);
      return next;
    });
  }

  function startNewSession() {
    const s = mkSession([greeting]);
    setSessions(prev => {
      const next = [s, ...prev];
      persistSessions(next);
      return next;
    });
    setActiveId(s.id);
  }

  function deleteSession(id: string) {
    setSessions(prev => {
      const next = prev.filter(s => s.id !== id);
      persistSessions(next);
      if (id === activeId && next.length > 0) setActiveId(next[0].id);
      else if (next.length === 0) startNewSession();
      return next;
    });
  }

  // ── UI state ──
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const ttsRef = useRef(true);
  useEffect(() => { ttsRef.current = ttsEnabled; }, [ttsEnabled]);

  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, thinking, executing]);

  // ── Speech recognition ──
  const recRef = useRef<any>(null);
  const [callActive, setCallActive] = useState(false);
  const callRef = useRef(false);
  const speakingRef = useRef(false);
  const pendingEndRef = useRef(false);
  useEffect(() => { callRef.current = callActive; }, [callActive]);

  // ── TTS ──
  function getVoice() {
    if (!voiceName) return null;
    return window.speechSynthesis?.getVoices().find(v => v.name === voiceName) ?? null;
  }

  function speak(text: string): Promise<void> {
    return new Promise((resolve) => {
      if (!text) return resolve();
      speakingRef.current = true;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "de-DE";
      utter.rate = 1;
      const v = getVoice();
      if (v) utter.voice = v;
      const done = () => { speakingRef.current = false; resolve(); };
      utter.onend = done; utter.onerror = done;
      window.speechSynthesis.speak(utter);
    });
  }

  // ── Hangup detection ──
  const norm = (t: string) =>
    t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ß/g, "ss").replace(/[^a-z0-9äöü\s]/gi, " ").replace(/\s+/g, " ").trim();

  const HANGUP = ["kannst dich ausschalten", "schalt dich aus", "schalte dich aus", "leg auf", "auflegen", "beende den anruf"];
  const GOODBYE = ["tschüss", "tschuess", "auf wiedersehen", "wiedersehen", "bis bald", "bis dann", "bis später", "ciao", "adieu", "servus", "goodbye", "bye bye", "see you", "gute nacht"];
  const isHangup = (t: string) => [...HANGUP, ...GOODBYE].some(p => norm(t).includes(norm(p)));

  // ── Message handling ──
  async function handleResponse(res: Response) {
    const ct = res.headers.get("content-type") ?? "";
    let data: unknown;
    let reply: string;
    let actions: Action[] = [];

    if (ct.includes("application/json")) {
      data = await res.json();
      reply = extractReply(data) || "(keine Antwort)";
      actions = extractActions(data);
    } else {
      reply = (await res.text()) || "(keine Antwort)";
    }

    mutateMsgs(prev => [...prev, { role: "jarvis", text: reply, ts: ts(), actions: actions.length ? actions : undefined }]);

    const endAfter = pendingEndRef.current || isHangup(reply);
    pendingEndRef.current = false;

    if (ttsRef.current) { stopRec(); await speak(reply); }

    if (actions.length > 0 && window.jarvis) {
      setExecuting(true);
      try { await execActions(actions); } finally { setExecuting(false); }
    }

    if (endAfter) endCall();
    else if (callRef.current) startRec();
  }

  async function sendText(text: string) {
    if (isHangup(text)) pendingEndRef.current = true;
    mutateMsgs(prev => [...prev, { role: "user", text, ts: ts() }]);
    setThinking(true);
    try {
      const res = await fetch(webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, username, timestamp: new Date().toISOString() }),
      });
      await handleResponse(res);
    } catch {
      mutateMsgs(prev => [...prev, { role: "jarvis", text: "Verbindung fehlgeschlagen. Webhook erreichbar?", ts: ts() }]);
      if (callRef.current) startRec();
    } finally { setThinking(false); }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    setInput("");
    await sendText(text);
  }

  // ── Voice recognition ──
  const getSR = (): any =>
    typeof window !== "undefined" ? ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null) : null;

  function startRec() {
    const SR = getSR(); if (!SR) return;
    if (recRef.current) { try { recRef.current.stop(); } catch { /* noop */ } }
    const rec = new SR();
    rec.lang = "de-DE"; rec.interimResults = true; rec.continuous = true;
    let buffer = "";
    rec.onresult = (event: any) => {
      let interim = "", finalChunk = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const r = event.results[i];
        if (r.isFinal) finalChunk += r[0].transcript;
        else interim += r[0].transcript;
      }
      if (finalChunk) buffer += finalChunk;
      setInput((buffer + interim).trim());
      if (finalChunk.trim()) {
        const text = buffer.trim(); buffer = ""; setInput("");
        try { rec.stop(); } catch { /* noop */ }
        void sendText(text);
      }
    };
    rec.onerror = (e: any) => console.error("Speech error:", e);
    rec.onend = () => {
      if (callRef.current && !speakingRef.current && recRef.current === rec) {
        try { rec.start(); } catch { /* noop */ }
      }
    };
    recRef.current = rec;
    try { rec.start(); } catch { /* noop */ }
  }

  function stopRec() {
    const rec = recRef.current;
    recRef.current = null;
    if (rec) { try { rec.stop(); } catch { /* noop */ } }
  }

  function startCall() {
    if (!getSR()) {
      mutateMsgs(prev => [...prev, { role: "jarvis", text: "Spracherkennung wird in diesem Browser nicht unterstützt.", ts: ts() }]);
      return;
    }
    setCallActive(true); callRef.current = true; startRec();
  }

  function endCall() { setCallActive(false); callRef.current = false; stopRec(); }

  const hasPCControl = !!window.jarvis?.executeActions;

  return (
    <main className="relative min-h-screen overflow-hidden bg-background text-foreground font-mono flex">
      <GridBackdrop /><Scanlines />

      {showSettings && (
        <SettingsModal
          webhook={webhook} username={username} voiceName={voiceName}
          onSave={onSettingsSave} onClose={() => setShowSettings(false)}
        />
      )}

      {showSidebar && (
        <div className="relative z-20 h-screen">
          <Sidebar
            sessions={sessions} activeId={activeId}
            onSelect={id => setActiveId(id)}
            onNew={startNewSession}
            onDelete={deleteSession}
            onClose={() => setShowSidebar(false)}
          />
        </div>
      )}

      {/* Main column */}
      <div className="relative z-10 flex flex-1 flex-col max-w-4xl mx-auto px-6 py-8 min-h-screen">

        {/* Header */}
        <header className="flex items-center justify-between border-b border-[var(--jarvis-cyan)]/30 pb-4 text-xs uppercase tracking-[0.3em]">
          <div className="flex items-center gap-3">
            <button onClick={() => setShowSidebar(v => !v)} className="p-1 text-[var(--jarvis-cyan)]/50 hover:text-[var(--jarvis-cyan)] transition">
              <PanelLeft className="h-3.5 w-3.5" />
            </button>
            <span className="text-[var(--jarvis-cyan)]">// J.A.R.V.I.S <span className="text-[var(--jarvis-cyan)]/40">v2</span></span>
          </div>

          <div className="flex items-center gap-4 text-[var(--jarvis-cyan)]/50">
            <span>SYS · 99.7%</span>
            {hasPCControl && (
              <span className="flex items-center gap-1 text-green-400/70">
                <Cpu className="h-3 w-3" /> PC-Steuerung aktiv
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => { if (ttsEnabled) window.speechSynthesis.cancel(); setTtsEnabled(v => !v); }}
              className="flex items-center gap-1.5 rounded border border-[var(--jarvis-cyan)]/50 px-2 py-1 text-[var(--jarvis-cyan)] hover:bg-[var(--jarvis-cyan)]/15 transition"
            >
              {ttsEnabled ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
              <span className="hidden sm:inline text-[0.65rem]">{ttsEnabled ? "Voice on" : "Voice off"}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="flex items-center gap-1.5 rounded border border-[var(--jarvis-cyan)]/50 px-2 py-1 text-[var(--jarvis-cyan)] hover:bg-[var(--jarvis-cyan)]/15 transition"
            >
              <Settings className="h-3 w-3" />
            </button>
          </div>
        </header>

        {/* Orb */}
        <div className="flex flex-col items-center py-7">
          <Orb size="lg" pulse={callActive || executing} />
          <h1 className="mt-5 text-3xl font-bold tracking-[0.4em] text-[var(--jarvis-cyan)]" style={{ textShadow: "0 0 20px var(--jarvis-cyan-glow)" }}>
            JARVIS
          </h1>
          <p className="mt-1 text-xs uppercase tracking-[0.3em] text-[var(--jarvis-cyan)]/50">
            Just A Rather Very Intelligent System
          </p>
        </div>

        {/* Console */}
        <section className="flex-1 rounded-lg border border-[var(--jarvis-cyan)]/40 bg-[var(--jarvis-deep)]/60 p-4 backdrop-blur-sm" style={{ boxShadow: "inset 0 0 30px oklch(0.5 0.15 220 / 0.15)" }}>
          <div className="mb-3 flex items-center gap-2 border-b border-[var(--jarvis-cyan)]/20 pb-2 text-[0.6rem] uppercase tracking-widest text-[var(--jarvis-cyan)]/50">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--jarvis-cyan)] animate-pulse" />
            Live Console
            <span className="ml-auto">{messages.filter(m => m.role === "user").length} Nachrichten</span>
          </div>

          <div className="h-72 space-y-4 overflow-y-auto pr-1 text-sm">
            {messages.map((m, i) => (
              <div key={i} className={m.role === "user" ? "text-right" : "text-left"}>
                <div className="text-[0.58rem] uppercase tracking-widest text-[var(--jarvis-cyan)]/35 mb-1">
                  {m.role === "user" ? `» ${username || "USER"}` : "» JARVIS"} · {fmtTime(m.ts)}
                </div>
                <p
                  className={
                    m.role === "user"
                      ? "inline-block rounded-lg border border-[var(--jarvis-cyan)]/40 bg-[var(--jarvis-cyan)]/10 px-3 py-2 text-foreground max-w-[80%] text-left"
                      : "text-[var(--jarvis-cyan)] max-w-[90%]"
                  }
                  style={m.role === "jarvis" ? { textShadow: "0 0 8px var(--jarvis-cyan-glow)" } : undefined}
                >
                  {m.text}
                </p>
                {m.actions && m.actions.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1 justify-end">
                    {m.actions.map((a, ai) => (
                      <span key={ai} className="flex items-center gap-1 rounded-full border border-[var(--jarvis-cyan)]/25 bg-[var(--jarvis-cyan)]/5 px-2 py-0.5 text-[0.58rem] text-[var(--jarvis-cyan)]/50">
                        <Cpu className="h-2.5 w-2.5" /> {a.type}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {thinking && (
              <div className="text-left">
                <div className="text-[0.58rem] uppercase tracking-widest text-[var(--jarvis-cyan)]/35 mb-1">» JARVIS</div>
                <p className="text-[var(--jarvis-cyan)]/60">analyzing<span className="animate-pulse">...</span></p>
              </div>
            )}

            {executing && (
              <div className="flex items-center gap-2 rounded-lg border border-green-400/30 bg-green-400/5 px-3 py-2 text-xs text-green-400/80">
                <Cpu className="h-3.5 w-3.5 animate-pulse" />
                <span>PC-Steuerung wird ausgeführt<span className="animate-pulse">...</span></span>
              </div>
            )}

            <div ref={endRef} />
          </div>
        </section>

        {/* Input */}
        <form onSubmit={submit} className="mt-4 flex items-center gap-2 rounded-lg border border-[var(--jarvis-cyan)]/50 bg-[var(--jarvis-deep)]/80 px-4 py-3 backdrop-blur" style={{ boxShadow: "0 0 20px oklch(0.6 0.15 220 / 0.2)" }}>
          <span className="text-[var(--jarvis-cyan)] select-none">›</span>
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder={callActive ? "Spracherkennung aktiv..." : "Befehl eingeben..."}
            autoFocus
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-[var(--jarvis-cyan)]/35 outline-none caret-[var(--jarvis-cyan)]"
          />
          <button
            type="button"
            onClick={callActive ? endCall : startCall}
            className={
              "flex items-center gap-2 rounded border px-3 py-1.5 text-xs uppercase tracking-widest transition " +
              (callActive
                ? "border-red-400/70 text-red-300 bg-red-500/10 animate-pulse"
                : "border-[var(--jarvis-cyan)]/50 text-[var(--jarvis-cyan)] hover:bg-[var(--jarvis-cyan)]/15 hover:shadow-[0_0_15px_var(--jarvis-cyan-glow)]")
            }
          >
            {callActive ? <><PhoneOff className="h-3 w-3" /> Auflegen</> : <Phone className="h-3 w-3" />}
          </button>
          <button
            type="submit"
            className="flex items-center gap-2 rounded border border-[var(--jarvis-cyan)]/50 px-3 py-1.5 text-xs uppercase tracking-widest text-[var(--jarvis-cyan)] transition hover:bg-[var(--jarvis-cyan)]/15 hover:shadow-[0_0_15px_var(--jarvis-cyan-glow)]"
          >
            Senden <Send className="h-3 w-3" />
          </button>
        </form>

        {/* PC Control hint */}
        {hasPCControl && (
          <p className="mt-2 text-center text-[0.58rem] uppercase tracking-widest text-[var(--jarvis-cyan)]/25">
            n8n kann actions: [{`{type:"move",x,y}`} | {`{type:"click"}`} | {`{type:"type",text}`} | {`{type:"key",key}`} | {`{type:"scroll",amount}`} | {`{type:"sleep",ms}`}] zurückgeben
          </p>
        )}
      </div>
    </main>
  );
}

// ─── Shared helpers ───────────────────────────────────────────────────────────

const inputCls =
  "w-full rounded border border-[var(--jarvis-cyan)]/40 bg-transparent px-4 py-2.5 text-sm text-foreground placeholder:text-[var(--jarvis-cyan)]/30 outline-none focus:border-[var(--jarvis-cyan)]/80 transition caret-[var(--jarvis-cyan)]";

const btnCls =
  "flex items-center justify-center gap-2 rounded border border-[var(--jarvis-cyan)]/60 px-6 py-3 text-sm uppercase tracking-widest text-[var(--jarvis-cyan)] hover:bg-[var(--jarvis-cyan)]/15 hover:shadow-[0_0_20px_var(--jarvis-cyan-glow)] transition";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-[0.65rem] uppercase tracking-widest text-[var(--jarvis-cyan)]/60">{label}</label>
      {children}
    </div>
  );
}

// ─── Visual components ────────────────────────────────────────────────────────

function GridBackdrop() {
  return (
    <div
      className="pointer-events-none absolute inset-0 opacity-25"
      style={{
        backgroundImage:
          "linear-gradient(var(--jarvis-cyan) 1px, transparent 1px), linear-gradient(90deg, var(--jarvis-cyan) 1px, transparent 1px)",
        backgroundSize: "60px 60px",
        maskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
      }}
    />
  );
}

function Scanlines() {
  return (
    <div
      className="pointer-events-none absolute inset-0 opacity-[0.05]"
      style={{ backgroundImage: "repeating-linear-gradient(0deg, var(--jarvis-cyan) 0 1px, transparent 1px 3px)" }}
    />
  );
}

function Orb({ size, pulse }: { size: "sm" | "lg"; pulse?: boolean }) {
  const d =
    size === "lg"
      ? { outer: "h-40 w-40", r1: "inset-0", r2: "inset-3", r3: "inset-8", r4: "inset-12", r5: "inset-[4rem]" }
      : { outer: "h-24 w-24", r1: "inset-0", r2: "inset-2", r3: "inset-5", r4: "inset-8", r5: "inset-[2.5rem]" };
  return (
    <div className={`relative ${d.outer}`}>
      <div className={`absolute ${d.r1} rounded-full animate-[spin_18s_linear_infinite] border border-[var(--jarvis-cyan)]/35`} />
      <div className={`absolute ${d.r2} rounded-full animate-[spin_12s_linear_infinite_reverse] border border-dashed border-[var(--jarvis-cyan)]/55`} />
      <div className={`absolute ${d.r3} rounded-full animate-[spin_8s_linear_infinite] border-2 border-[var(--jarvis-cyan)]/65`} />
      <div className={`absolute ${d.r4} rounded-full animate-pulse`} style={{ background: "var(--gradient-core)", boxShadow: "var(--shadow-glow)" }} />
      <div className={`absolute ${d.r5} rounded-full bg-[var(--jarvis-cyan)] blur-md ${pulse ? "opacity-100" : "opacity-75"}`} />
    </div>
  );
}
