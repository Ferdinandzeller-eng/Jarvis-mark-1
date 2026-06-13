import { createFileRoute } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import { Send, Phone, PhoneOff, Volume2, VolumeX, Settings, X, ChevronRight, Zap } from "lucide-react";

export const Route = createFileRoute("/")({
  component: App,
});

// ─── Storage helpers ────────────────────────────────────────────────────────

const STORAGE_KEYS = {
  configured: "jarvis_configured",
  webhook: "jarvis_webhook",
  username: "jarvis_username",
};

function loadConfig() {
  return {
    configured: localStorage.getItem(STORAGE_KEYS.configured) === "true",
    webhook: localStorage.getItem(STORAGE_KEYS.webhook) ?? "",
    username: localStorage.getItem(STORAGE_KEYS.username) ?? "",
  };
}

function saveConfig(webhook: string, username: string) {
  localStorage.setItem(STORAGE_KEYS.configured, "true");
  localStorage.setItem(STORAGE_KEYS.webhook, webhook);
  localStorage.setItem(STORAGE_KEYS.username, username);
}

// ─── Types ──────────────────────────────────────────────────────────────────

type Msg = { role: "user" | "jarvis"; text: string };
type Screen = "onboarding" | "main";

// ─── Root ───────────────────────────────────────────────────────────────────

function App() {
  const cfg = loadConfig();
  const [screen, setScreen] = useState<Screen>(cfg.configured ? "main" : "onboarding");
  const [webhook, setWebhook] = useState(cfg.webhook);
  const [username, setUsername] = useState(cfg.username);

  function onSetupComplete(wh: string, name: string) {
    saveConfig(wh, name);
    setWebhook(wh);
    setUsername(name);
    setScreen("main");
  }

  function onSettingsSave(wh: string, name: string) {
    saveConfig(wh, name);
    setWebhook(wh);
    setUsername(name);
  }

  if (screen === "onboarding") {
    return <Onboarding onComplete={onSetupComplete} />;
  }

  return <Jarvis webhook={webhook} username={username} onSettingsSave={onSettingsSave} />;
}

// ─── Onboarding ─────────────────────────────────────────────────────────────

function Onboarding({ onComplete }: { onComplete: (webhook: string, name: string) => void }) {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [name, setName] = useState("");
  const [webhook, setWebhook] = useState("");
  const [error, setError] = useState("");

  function validate() {
    if (!name.trim()) { setError("Bitte gib deinen Namen ein."); return false; }
    if (!webhook.trim() || !webhook.startsWith("http")) { setError("Bitte gib eine gültige Webhook-URL ein."); return false; }
    setError("");
    return true;
  }

  function finish() {
    if (!validate()) return;
    setStep(2);
    setTimeout(() => onComplete(webhook.trim(), name.trim()), 1500);
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-background text-foreground font-mono flex items-center justify-center">
      <GridBackdrop />
      <Scanlines />

      <div className="relative z-10 w-full max-w-md px-6">
        {step === 0 && (
          <div className="flex flex-col items-center gap-8 animate-in fade-in duration-700">
            <Orb size="sm" />
            <div className="text-center">
              <h1 className="text-4xl font-bold tracking-[0.4em] text-[var(--jarvis-cyan)]" style={{ textShadow: "0 0 20px var(--jarvis-cyan-glow)" }}>
                JARVIS
              </h1>
              <p className="mt-2 text-xs uppercase tracking-[0.3em] text-[var(--jarvis-cyan)]/60">
                Just A Rather Very Intelligent System
              </p>
            </div>
            <p className="text-center text-sm text-[var(--jarvis-cyan)]/70 leading-relaxed">
              Willkommen. Lass uns JARVIS in wenigen Sekunden einrichten.
            </p>
            <button
              onClick={() => setStep(1)}
              className="flex items-center gap-2 rounded border border-[var(--jarvis-cyan)]/60 px-6 py-3 text-sm uppercase tracking-widest text-[var(--jarvis-cyan)] hover:bg-[var(--jarvis-cyan)]/15 hover:shadow-[0_0_20px_var(--jarvis-cyan-glow)] transition"
            >
              Einrichten <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {step === 1 && (
          <div className="flex flex-col gap-6 animate-in fade-in duration-500">
            <div className="text-center">
              <p className="text-[0.65rem] uppercase tracking-widest text-[var(--jarvis-cyan)]/50">Schritt 1 / 1</p>
              <h2 className="mt-2 text-xl font-bold tracking-widest text-[var(--jarvis-cyan)]">Konfiguration</h2>
            </div>

            <div className="rounded-lg border border-[var(--jarvis-cyan)]/30 bg-[var(--jarvis-deep)]/60 p-6 backdrop-blur-sm flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <label className="text-[0.65rem] uppercase tracking-widest text-[var(--jarvis-cyan)]/60">Dein Name</label>
                <input
                  autoFocus
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="z.B. Ferdinand"
                  className="rounded border border-[var(--jarvis-cyan)]/40 bg-transparent px-4 py-2.5 text-sm text-foreground placeholder:text-[var(--jarvis-cyan)]/30 outline-none focus:border-[var(--jarvis-cyan)]/80 transition caret-[var(--jarvis-cyan)]"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-[0.65rem] uppercase tracking-widest text-[var(--jarvis-cyan)]/60">n8n Webhook URL</label>
                <input
                  type="url"
                  value={webhook}
                  onChange={(e) => setWebhook(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && finish()}
                  placeholder="https://deine-instanz.app.n8n.cloud/webhook/..."
                  className="rounded border border-[var(--jarvis-cyan)]/40 bg-transparent px-4 py-2.5 text-sm text-foreground placeholder:text-[var(--jarvis-cyan)]/30 outline-none focus:border-[var(--jarvis-cyan)]/80 transition caret-[var(--jarvis-cyan)]"
                />
              </div>

              {error && (
                <p className="text-xs text-red-400">{error}</p>
              )}

              <button
                onClick={finish}
                className="flex items-center justify-center gap-2 rounded border border-[var(--jarvis-cyan)]/60 py-3 text-sm uppercase tracking-widest text-[var(--jarvis-cyan)] hover:bg-[var(--jarvis-cyan)]/15 hover:shadow-[0_0_20px_var(--jarvis-cyan-glow)] transition"
              >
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

// ─── Settings Modal ──────────────────────────────────────────────────────────

function SettingsModal({
  webhook,
  username,
  onSave,
  onClose,
}: {
  webhook: string;
  username: string;
  onSave: (webhook: string, name: string) => void;
  onClose: () => void;
}) {
  const [wh, setWh] = useState(webhook);
  const [name, setName] = useState(username);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  function save() {
    if (!name.trim()) { setError("Name darf nicht leer sein."); return; }
    if (!wh.trim() || !wh.startsWith("http")) { setError("Ungültige Webhook-URL."); return; }
    onSave(wh.trim(), name.trim());
    setSaved(true);
    setTimeout(onClose, 800);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md rounded-lg border border-[var(--jarvis-cyan)]/40 bg-[var(--jarvis-deep)] p-6 shadow-2xl mx-4">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-sm uppercase tracking-widest text-[var(--jarvis-cyan)]">Einstellungen</h2>
          <button onClick={onClose} className="text-[var(--jarvis-cyan)]/50 hover:text-[var(--jarvis-cyan)] transition">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label className="text-[0.65rem] uppercase tracking-widest text-[var(--jarvis-cyan)]/60">Dein Name</label>
            <input
              autoFocus
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded border border-[var(--jarvis-cyan)]/40 bg-transparent px-4 py-2.5 text-sm text-foreground outline-none focus:border-[var(--jarvis-cyan)]/80 transition caret-[var(--jarvis-cyan)]"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-[0.65rem] uppercase tracking-widest text-[var(--jarvis-cyan)]/60">n8n Webhook URL</label>
            <input
              type="url"
              value={wh}
              onChange={(e) => setWh(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && save()}
              className="rounded border border-[var(--jarvis-cyan)]/40 bg-transparent px-4 py-2.5 text-sm text-foreground outline-none focus:border-[var(--jarvis-cyan)]/80 transition caret-[var(--jarvis-cyan)]"
            />
          </div>

          {error && <p className="text-xs text-red-400">{error}</p>}

          <button
            onClick={save}
            className={
              "flex items-center justify-center gap-2 rounded border py-2.5 text-xs uppercase tracking-widest transition " +
              (saved
                ? "border-green-400/60 text-green-400"
                : "border-[var(--jarvis-cyan)]/60 text-[var(--jarvis-cyan)] hover:bg-[var(--jarvis-cyan)]/15")
            }
          >
            {saved ? "Gespeichert ✓" : "Speichern"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main JARVIS UI ──────────────────────────────────────────────────────────

function Jarvis({
  webhook,
  username,
  onSettingsSave,
}: {
  webhook: string;
  username: string;
  onSettingsSave: (webhook: string, name: string) => void;
}) {
  const greeting = username ? `Systems online. Wie kann ich helfen, ${username}?` : "Systems online. How may I assist you?";

  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Msg[]>([{ role: "jarvis", text: greeting }]);
  const [thinking, setThinking] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, thinking]);

  const recognitionRef = useRef<any>(null);
  const [callActive, setCallActive] = useState(false);
  const callActiveRef = useRef(false);
  const speakingRef = useRef(false);
  const pendingEndCallRef = useRef(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const ttsEnabledRef = useRef(true);

  useEffect(() => { callActiveRef.current = callActive; }, [callActive]);
  useEffect(() => { ttsEnabledRef.current = ttsEnabled; }, [ttsEnabled]);

  const speak = (text: string) =>
    new Promise<void>((resolve) => {
      if (!text) return resolve();
      speakingRef.current = true;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "de-DE";
      utter.rate = 1;
      const done = () => { speakingRef.current = false; resolve(); };
      utter.onend = done;
      utter.onerror = done;
      window.speechSynthesis.speak(utter);
    });

  const extractReply = (d: unknown): string => {
    if (d == null) return "";
    if (typeof d === "string") return d;
    if (Array.isArray(d)) return extractReply(d[0]);
    if (typeof d === "object") {
      const o = d as Record<string, unknown>;
      return extractReply(o.reply ?? o.response ?? o.output ?? o.answer ?? o.text ?? o.message ?? o.content);
    }
    return String(d);
  };

  const normalizeSpeech = (text: string) =>
    text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ß/g, "ss").replace(/[^a-z0-9äöü\s]/gi, " ").replace(/\s+/g, " ").trim();

  const HANGUP_PHRASES = ["kannst dich ausschalten", "schalt dich aus", "schalte dich aus", "leg auf", "auflegen", "beende den anruf"];
  const GOODBYE_PHRASES = ["tschüss", "tschuess", "auf wiedersehen", "wiedersehen", "bis bald", "bis dann", "bis später", "ciao", "adieu", "servus", "goodbye", "bye bye", "see you", "gute nacht"];

  const shouldEndCall = (text: string) => {
    const n = normalizeSpeech(text);
    return [...HANGUP_PHRASES, ...GOODBYE_PHRASES].some((p) => n.includes(normalizeSpeech(p)));
  };

  const handleResponse = async (res: Response) => {
    const ct = res.headers.get("content-type") ?? "";
    const reply = (ct.includes("application/json") ? extractReply(await res.json()) : await res.text()) || "(keine Antwort)";
    setMessages((prev) => [...prev, { role: "jarvis", text: reply }]);
    const endAfter = pendingEndCallRef.current || shouldEndCall(reply);
    pendingEndCallRef.current = false;
    if (ttsEnabledRef.current) { stopRecognition(); await speak(reply); }
    if (endAfter) endCall();
    else if (callActiveRef.current) startRecognition();
  };

  const sendText = async (text: string) => {
    if (shouldEndCall(text)) pendingEndCallRef.current = true;
    setMessages((prev) => [...prev, { role: "user", text }]);
    setThinking(true);
    try {
      const res = await fetch(webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, username, timestamp: new Date().toISOString() }),
      });
      await handleResponse(res);
    } catch {
      setMessages((prev) => [...prev, { role: "jarvis", text: "Verbindung fehlgeschlagen. Webhook erreichbar?" }]);
      if (callActiveRef.current) startRecognition();
    } finally {
      setThinking(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    setInput("");
    await sendText(text);
  };

  const getSR = (): any => typeof window !== "undefined" ? ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null) : null;

  const startRecognition = () => {
    const SR = getSR();
    if (!SR) return;
    if (recognitionRef.current) { try { recognitionRef.current.stop(); } catch { /* noop */ } }
    const rec = new SR();
    rec.lang = "de-DE";
    rec.interimResults = true;
    rec.continuous = true;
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
        const text = buffer.trim();
        buffer = "";
        setInput("");
        try { rec.stop(); } catch { /* noop */ }
        void sendText(text);
      }
    };
    rec.onerror = (e: any) => console.error("Speech error:", e);
    rec.onend = () => {
      if (callActiveRef.current && !speakingRef.current && recognitionRef.current === rec) {
        try { rec.start(); } catch { /* noop */ }
      }
    };
    recognitionRef.current = rec;
    try { rec.start(); } catch { /* noop */ }
  };

  const stopRecognition = () => {
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    if (rec) { try { rec.stop(); } catch { /* noop */ } }
  };

  const startCall = () => {
    if (!getSR()) {
      setMessages((prev) => [...prev, { role: "jarvis", text: "Spracherkennung wird in diesem Browser nicht unterstützt." }]);
      return;
    }
    setCallActive(true);
    callActiveRef.current = true;
    startRecognition();
  };

  const endCall = () => {
    setCallActive(false);
    callActiveRef.current = false;
    stopRecognition();
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-background text-foreground font-mono">
      <GridBackdrop />
      <Scanlines />

      {showSettings && (
        <SettingsModal
          webhook={webhook}
          username={username}
          onSave={onSettingsSave}
          onClose={() => setShowSettings(false)}
        />
      )}

      <div className="relative z-10 mx-auto flex min-h-screen max-w-4xl flex-col px-6 py-8">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-[var(--jarvis-cyan)]/30 pb-4 text-xs uppercase tracking-[0.3em]">
          <span className="text-[var(--jarvis-cyan)]">// J.A.R.V.I.S</span>
          <span className="text-[var(--jarvis-cyan)]/60">SYS · 99.7%</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => { if (ttsEnabled) window.speechSynthesis.cancel(); setTtsEnabled((v) => !v); }}
              title={ttsEnabled ? "Stimme aus" : "Stimme an"}
              className="flex items-center gap-1.5 rounded border border-[var(--jarvis-cyan)]/60 px-2 py-1 text-[var(--jarvis-cyan)] hover:bg-[var(--jarvis-cyan)]/15 transition"
            >
              {ttsEnabled ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
              <span className="hidden sm:inline">{ttsEnabled ? "Voice on" : "Voice off"}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              title="Einstellungen"
              className="flex items-center gap-1.5 rounded border border-[var(--jarvis-cyan)]/60 px-2 py-1 text-[var(--jarvis-cyan)] hover:bg-[var(--jarvis-cyan)]/15 transition"
            >
              <Settings className="h-3 w-3" />
            </button>
          </div>
        </header>

        {/* Orb */}
        <div className="relative flex flex-col items-center py-10">
          <Orb size="lg" pulse={callActive} />
          <h1 className="mt-6 text-3xl font-bold tracking-[0.4em] text-[var(--jarvis-cyan)]" style={{ textShadow: "0 0 20px var(--jarvis-cyan-glow)" }}>
            JARVIS
          </h1>
          <p className="mt-2 text-xs uppercase tracking-[0.3em] text-[var(--jarvis-cyan)]/60">
            Just A Rather Very Intelligent System
          </p>
        </div>

        {/* Console */}
        <section className="flex-1 rounded-lg border border-[var(--jarvis-cyan)]/40 bg-[var(--jarvis-deep)]/60 p-4 backdrop-blur-sm" style={{ boxShadow: "inset 0 0 30px oklch(0.5 0.15 220 / 0.15)" }}>
          <div className="mb-3 flex items-center gap-2 border-b border-[var(--jarvis-cyan)]/20 pb-2 text-[0.65rem] uppercase tracking-widest text-[var(--jarvis-cyan)]/60">
            <span className="h-2 w-2 rounded-full bg-[var(--jarvis-cyan)] animate-pulse" />
            Live Console
          </div>
          <div className="h-80 space-y-3 overflow-y-auto pr-2 text-sm">
            {messages.map((m, i) => (
              <div key={i} className={m.role === "user" ? "text-right" : "text-left"}>
                <span className="text-[0.65rem] uppercase tracking-widest text-[var(--jarvis-cyan)]/50">
                  {m.role === "user" ? `» ${username || "USER"}` : "» JARVIS"}
                </span>
                <p className={
                  m.role === "user"
                    ? "mt-1 inline-block rounded border border-[var(--jarvis-cyan)]/40 bg-[var(--jarvis-cyan)]/10 px-3 py-2 text-foreground"
                    : "mt-1 text-[var(--jarvis-cyan)]"
                } style={m.role === "jarvis" ? { textShadow: "0 0 8px var(--jarvis-cyan-glow)" } : undefined}>
                  {m.text}
                </p>
              </div>
            ))}
            {thinking && (
              <div className="text-left text-[var(--jarvis-cyan)]/70">
                <span className="text-[0.65rem] uppercase tracking-widest text-[var(--jarvis-cyan)]/50">» JARVIS</span>
                <p className="mt-1">analyzing<span className="animate-pulse">...</span></p>
              </div>
            )}
            <div ref={endRef} />
          </div>
        </section>

        {/* Input */}
        <form onSubmit={submit} className="mt-4 flex items-center gap-2 rounded-lg border border-[var(--jarvis-cyan)]/50 bg-[var(--jarvis-deep)]/80 px-4 py-3 backdrop-blur" style={{ boxShadow: "0 0 20px oklch(0.6 0.15 220 / 0.25)" }}>
          <span className="text-[var(--jarvis-cyan)] text-sm">›</span>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Befehl eingeben..."
            autoFocus
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-[var(--jarvis-cyan)]/40 outline-none caret-[var(--jarvis-cyan)]"
          />
          <button
            type="button"
            onClick={callActive ? endCall : startCall}
            title={callActive ? "Anruf beenden" : "Sprachanruf starten"}
            className={
              "flex items-center gap-2 rounded border px-3 py-1.5 text-xs uppercase tracking-widest transition " +
              (callActive
                ? "border-red-400/70 text-red-300 bg-red-500/10 animate-pulse"
                : "border-[var(--jarvis-cyan)]/60 text-[var(--jarvis-cyan)] hover:bg-[var(--jarvis-cyan)]/15 hover:shadow-[0_0_15px_var(--jarvis-cyan-glow)]")
            }
          >
            {callActive ? <><PhoneOff className="h-3 w-3" /> Auflegen</> : <Phone className="h-3 w-3" />}
          </button>
          <button
            type="submit"
            className="flex items-center gap-2 rounded border border-[var(--jarvis-cyan)]/60 px-3 py-1.5 text-xs uppercase tracking-widest text-[var(--jarvis-cyan)] transition hover:bg-[var(--jarvis-cyan)]/15 hover:shadow-[0_0_15px_var(--jarvis-cyan-glow)]"
          >
            Senden <Send className="h-3 w-3" />
          </button>
        </form>
      </div>
    </main>
  );
}

// ─── Shared Visual Components ────────────────────────────────────────────────

function GridBackdrop() {
  return (
    <div
      className="pointer-events-none absolute inset-0 opacity-30"
      style={{
        backgroundImage: "linear-gradient(var(--jarvis-cyan) 1px, transparent 1px), linear-gradient(90deg, var(--jarvis-cyan) 1px, transparent 1px)",
        backgroundSize: "60px 60px",
        maskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
      }}
    />
  );
}

function Scanlines() {
  return (
    <div className="pointer-events-none absolute inset-0 opacity-[0.06]" style={{
      backgroundImage: "repeating-linear-gradient(0deg, var(--jarvis-cyan) 0 1px, transparent 1px 3px)"
    }} />
  );
}

function Orb({ size, pulse }: { size: "sm" | "lg"; pulse?: boolean }) {
  const dim = size === "lg" ? { outer: "h-48 w-48", r1: "inset-0", r2: "inset-3", r3: "inset-8", r4: "inset-12", r5: "inset-[4.5rem]" } : { outer: "h-28 w-28", r1: "inset-0", r2: "inset-2", r3: "inset-5", r4: "inset-8", r5: "inset-[2.75rem]" };
  return (
    <div className={`relative ${dim.outer}`}>
      <div className={`absolute ${dim.r1} rounded-full animate-[spin_18s_linear_infinite] border border-[var(--jarvis-cyan)]/40`} />
      <div className={`absolute ${dim.r2} rounded-full animate-[spin_12s_linear_infinite_reverse] border border-dashed border-[var(--jarvis-cyan)]/60`} />
      <div className={`absolute ${dim.r3} rounded-full animate-[spin_8s_linear_infinite] border-2 border-[var(--jarvis-cyan)]/70`} />
      <div className={`absolute ${dim.r4} rounded-full ${pulse ? "animate-pulse" : "animate-pulse"}`} style={{ background: "var(--gradient-core)", boxShadow: "var(--shadow-glow)" }} />
      <div className={`absolute ${dim.r5} rounded-full bg-[var(--jarvis-cyan)] blur-md ${pulse ? "opacity-100" : "opacity-80"}`} />
    </div>
  );
}
