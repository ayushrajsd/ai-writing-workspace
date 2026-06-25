"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

type ChatMessage = { role: "user" | "assistant"; content: string };
type EditorAction = "summarize" | "expand" | "shorten" | "fix-grammar";

const starter = `AI-assisted writing workspace\n\nSelect any part of this document, then choose Summarize, Expand, Shorten, or Fix Grammar. You can also ask the assistant for ideas and insert its answers into this editor.`;
const actionLabels: Record<EditorAction, string> = {
  summarize: "Summarize",
  expand: "Expand",
  shorten: "Shorten",
  "fix-grammar": "Fix Grammar",
};

export default function Home() {
  const [documentText, setDocumentText] = useState(starter);
  const [selection, setSelection] = useState({ start: 0, end: 0, text: "" });
  const [actionResult, setActionResult] = useState("");
  const [actionLoading, setActionLoading] = useState<EditorAction | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [error, setError] = useState("");
  const [savedAt, setSavedAt] = useState("");
  const [stats, setStats] = useState({ requests: 0, words: 0 });
  const editorRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const savedDoc = localStorage.getItem("ai-workspace-document");
    const savedChat = localStorage.getItem("ai-workspace-chat");
    if (savedDoc) setDocumentText(savedDoc);
    if (savedChat) setChatMessages(JSON.parse(savedChat));
  }, []);

  useEffect(() => {
    localStorage.setItem("ai-workspace-document", documentText);
    setSavedAt(new Date().toLocaleTimeString());
  }, [documentText]);

  useEffect(() => {
    localStorage.setItem("ai-workspace-chat", JSON.stringify(chatMessages));
  }, [chatMessages]);

  const captureSelection = () => {
    const node = editorRef.current;
    if (!node) return;
    const start = node.selectionStart;
    const end = node.selectionEnd;
    setSelection({ start, end, text: documentText.slice(start, end) });
  };

  const runEditorAction = async (action: EditorAction) => {
    setError("");
    setActionResult("");
    if (!selection.text.trim()) {
      setError("Select text in the editor before running an AI action.");
      return;
    }
    setActionLoading(action);
    try {
      const response = await fetch(`/api/editor/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: selection.text }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Editor action failed.");
      setActionResult(data.result);
      updateStats(data.result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Editor action failed.");
    } finally {
      setActionLoading(null);
    }
  };

  const replaceSelection = () => {
    if (!actionResult) return;
    setDocumentText(`${documentText.slice(0, selection.start)}${actionResult}${documentText.slice(selection.end)}`);
    setActionResult("");
    setSelection({ start: 0, end: 0, text: "" });
  };

  const insertIntoEditor = (content: string) => {
    setDocumentText((current) => `${current.trim()}\n\n${content}`.trim());
  };

  const submitChat = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!chatInput.trim() || chatLoading) return;
    setError("");
    const nextMessages: ChatMessage[] = [...chatMessages, { role: "user", content: chatInput.trim() }];
    setChatMessages(nextMessages);
    setChatInput("");
    setChatLoading(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Chat request failed.");
      setChatMessages([...nextMessages, { role: "assistant", content: data.content }]);
      updateStats(data.content);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chat request failed.");
      setChatMessages(nextMessages);
    } finally {
      setChatLoading(false);
    }
  };

  const updateStats = (content: string) => {
    setStats((current) => ({
      requests: current.requests + 1,
      words: current.words + content.split(/\s+/).filter(Boolean).length,
    }));
  };

  return (
    <main className="shell">
      <section className="hero">
        <div>
          <p className="eyebrow">AI Writing Workspace</p>
          <h1>Draft, transform, and insert AI content without losing context.</h1>
        </div>
        <div className="stats">
          <span>{stats.requests} AI requests</span>
          <span>{stats.words} generated words</span>
          <span>Saved {savedAt || "locally"}</span>
        </div>
      </section>

      {error && <div className="error">{error}</div>}

      <div className="workspace">
        <section className="panel editorPanel">
          <div className="panelHeader">
            <div>
              <h2>Editor</h2>
              <p>{selection.text ? `${selection.text.length} characters selected` : "Select text to unlock AI actions"}</p>
            </div>
            <button onClick={() => setDocumentText(starter)}>Reset</button>
          </div>

          <textarea
            ref={editorRef}
            value={documentText}
            onChange={(event) => setDocumentText(event.target.value)}
            onSelect={captureSelection}
            onKeyUp={captureSelection}
            aria-label="Document editor"
          />

          <div className="actions">
            {(Object.keys(actionLabels) as EditorAction[]).map((action) => (
              <button key={action} disabled={!selection.text || Boolean(actionLoading)} onClick={() => runEditorAction(action)}>
                {actionLoading === action ? "Working..." : actionLabels[action]}
              </button>
            ))}
          </div>

          {actionResult && (
            <div className="resultCard">
              <h3>AI result</h3>
              <p>{actionResult}</p>
              <button onClick={replaceSelection}>Replace selected text</button>
            </div>
          )}
        </section>

        <aside className="panel chatPanel">
          <div className="panelHeader">
            <div>
              <h2>Assistant</h2>
              <p>Brainstorm, rewrite, and generate content.</p>
            </div>
            <button onClick={() => setChatMessages([])}>Clear</button>
          </div>

          <div className="messages">
            {chatMessages.length === 0 && <p className="empty">Ask for an outline, rewrite, social post, or title ideas.</p>}
            {chatMessages.map((message, index) => (
              <article key={`${message.role}-${index}`} className={`message ${message.role}`}>
                <strong>{message.role === "user" ? "You" : "AI"}</strong>
                <p>{message.content}</p>
                {message.role === "assistant" && <button onClick={() => insertIntoEditor(message.content)}>Insert into Editor</button>}
              </article>
            ))}
            {chatLoading && <div className="message assistant">Thinking...</div>}
          </div>

          <form onSubmit={submitChat} className="chatForm">
            <textarea
              value={chatInput}
              onChange={(event) => setChatInput(event.target.value)}
              onKeyDown={(event) => {
                if ((event.metaKey || event.ctrlKey) && event.key === "Enter") submitChat();
              }}
              placeholder="Ask the assistant... (Cmd/Ctrl + Enter)"
            />
            <button disabled={chatLoading || !chatInput.trim()}>{chatLoading ? "Sending..." : "Send"}</button>
          </form>
        </aside>
      </div>
    </main>
  );
}
