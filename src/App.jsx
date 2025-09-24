import React, { useEffect, useState, useRef } from "react";

function markdownToHtml(md) {
  if (!md) return "";
  let s = md
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  s = s.replace(/`([^`]+)`/g, (m, g1) => `<code class="bg-slate-100 px-1 rounded">${g1}</code>`);
  s = s.replace(/\*\*(.*?)\*\*/g, (m, g1) => `<strong>${g1}</strong>`);
  s = s.replace(/\*(.*?)\*/g, (m, g1) => `<em>${g1}</em>`);
  s = s.replace(/\[([^\]]+)\]\(([^\)]+)\)/g, (m, g1, g2) => `<a href="${g2}" target="_blank" rel="noreferrer" class="text-sky-600 underline">${g1}</a>`);
  s = s.replace(/^### (.*)$/gim, (m, g1) => `<h3 class="text-lg font-semibold mt-3 mb-1">${g1}</h3>`);
  s = s.replace(/^## (.*)$/gim, (m, g1) => `<h2 class="text-xl font-bold mt-4 mb-2">${g1}</h2>`);
  s = s.replace(/^# (.*)$/gim, (m, g1) => `<h1 class="text-2xl font-bold mt-6 mb-3">${g1}</h1>`);
  s = s.replace(/(^|\n)(?:- .*\n?){1,}/g, (block) => {
    const items = block
      .trim()
      .split(/\n/)
      .map((line) => line.replace(/^\-\s+/, ""));
    return "\n<ul class=\"list-disc list-inside ml-4 mb-2\">" + items.map((it) => `<li>${it}</li>`).join("") + "</ul>";
  });
  const blocks = s.split(/\n\n+/).map((b) => b.trim()).filter(Boolean);
  const html = blocks.map((b) => {
    if (/^<h[1-3]>/.test(b) || /^<ul>/.test(b)) return b;
    return `<p class=\"mb-2 leading-relaxed\">${b.replace(/\n/g, '<br/>')}</p>`;
  }).join('');
  return html;
}

const STORAGE_KEY = "notes_app_v1";

export default function App() {
  const [notes, setNotes] = useState([]);
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState(null);
  const [showPreview, setShowPreview] = useState(true);
  const titleRef = useRef(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setNotes(JSON.parse(raw));
    } catch (e) {
      console.error("Failed to load notes:", e);
    }
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch((err) => console.warn("SW registration failed", err));
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    } catch (e) {
      console.error("Failed to save notes:", e);
    }
  }, [notes]);

  const createNote = () => {
    const id = Date.now().toString();
    const newNote = { id, title: "Untitled", content: "", updated: new Date().toISOString() };
    setNotes((prev) => [newNote, ...prev]);
    setActiveId(id);
    setTimeout(() => titleRef.current && titleRef.current.focus(), 50);
  };

  const updateNote = (id, fields) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, ...fields, updated: new Date().toISOString() } : n)));
  };

  const deleteNote = (id) => {
    if (!confirm("Xóa ghi chú này?")) return;
    setNotes((prev) => prev.filter((n) => n.id !== id));
    if (activeId === id) setActiveId(null);
  };

  const activeNote = notes.find((n) => n.id === activeId) || null;

  const filteredNotes = notes.filter((n) => {
    if (!query) return true;
    const q = query.toLowerCase();
    return (n.title && n.title.toLowerCase().includes(q)) || (n.content && n.content.toLowerCase().includes(q));
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 to-slate-200 p-6">
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
        <aside className="md:col-span-1">
          <div className="bg-white rounded-2xl p-4 shadow-md flex flex-col h-[80vh] border border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold text-slate-700">📒 Ghi chú</h2>
              <button className="px-3 py-1 rounded-lg bg-sky-500 text-white hover:bg-sky-600" onClick={createNote}>+ Mới</button>
            </div>

            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="🔍 Tìm kiếm..." className="mb-3 rounded-md p-2 border border-slate-300 focus:ring focus:ring-sky-200" />

            <div className="overflow-auto flex-1 pr-1">
              {filteredNotes.length === 0 ? (
                <p className="text-sm text-slate-500 italic">Không có ghi chú.</p>
              ) : (
                <ul className="space-y-2">
                  {filteredNotes.map((n) => (
                    <li key={n.id} className={`p-3 rounded-xl cursor-pointer border transition ${n.id === activeId ? 'bg-sky-50 border-sky-300' : 'bg-white border-slate-200 hover:bg-slate-50'}`} onClick={() => setActiveId(n.id)}>
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-medium text-slate-700">{n.title || 'Untitled'}</div>
                          <div className="text-xs text-slate-500">{new Date(n.updated).toLocaleString()}</div>
                        </div>
                        <button title="Xóa" onClick={(e) => { e.stopPropagation(); deleteNote(n.id); }} className="text-xs px-2 py-1 rounded bg-red-100 text-red-600 hover:bg-red-200">Xóa</button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </aside>

        <main className="md:col-span-2">
          <div className="bg-white rounded-2xl p-4 shadow-md h-[80vh] flex flex-col border border-slate-200">
            {activeNote ? (
              <>
                <input ref={titleRef} value={activeNote.title} onChange={(e) => updateNote(activeNote.id, { title: e.target.value })} className="mb-3 p-2 rounded-md border border-slate-300 text-lg font-semibold w-full focus:ring focus:ring-sky-200" />

                <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 overflow-hidden">
                  <textarea value={activeNote.content} onChange={(e) => updateNote(activeNote.id, { content: e.target.value })} className="w-full h-full min-h-[300px] resize-none p-3 border border-slate-300 rounded-md font-mono text-sm focus:ring focus:ring-sky-200" placeholder="✍️ Viết ghi chú bằng Markdown..."></textarea>

                  <div className={`p-3 border border-slate-200 rounded-md overflow-auto bg-slate-50 prose max-w-none ${!showPreview ? 'hidden md:block' : ''}`}>
                    <div dangerouslySetInnerHTML={{ __html: markdownToHtml(activeNote.content) }} />
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-500 italic">
                <p>Chọn một ghi chú hoặc tạo mới để bắt đầu.</p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
