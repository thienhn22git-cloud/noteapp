import React, { useState, useEffect } from "react";
import "./App.css";

function App() {
  const [notes, setNotes] = useState([]);
  const [currentNote, setCurrentNote] = useState("");
  const [preview, setPreview] = useState("");
  const [darkMode, setDarkMode] = useState(false);

  // Load notes từ localStorage
  useEffect(() => {
    const saved = localStorage.getItem("notes");
    if (saved) setNotes(JSON.parse(saved));

    const savedTheme = localStorage.getItem("darkMode");
    if (savedTheme) setDarkMode(JSON.parse(savedTheme));
  }, []);

  // Lưu notes và theme
  useEffect(() => {
    localStorage.setItem("notes", JSON.stringify(notes));
  }, [notes]);

  useEffect(() => {
    localStorage.setItem("darkMode", JSON.stringify(darkMode));
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [darkMode]);

  const saveNote = () => {
    if (!currentNote.trim()) return;
    const newNote = {
      id: Date.now(),
      content: currentNote,
    };
    setNotes([newNote, ...notes]);
    setCurrentNote("");
    setPreview("");
  };

  const renderMarkdown = (text) => {
    return text
      .replace(/^# (.*$)/gim, "<h1>$1</h1>")
      .replace(/^## (.*$)/gim, "<h2>$1</h2>")
      .replace(/^### (.*$)/gim, "<h3>$1</h3>")
      .replace(/\*\*(.*?)\*\*/gim, "<b>$1</b>")
      .replace(/\*(.*?)\*/gim, "<i>$1</i>")
      .replace(/`(.*?)`/gim, "<code>$1</code>")
      .replace(/^- (.*$)/gim, "<li>$1</li>")
      .replace(/\n$/gim, "<br/>");
  };

  const handlePreview = (e) => {
    const val = e.target.value;
    setCurrentNote(val);
    setPreview(renderMarkdown(val));
  };

  const exportNotes = () => {
    const blob = new Blob([JSON.stringify(notes, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "notes.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const importNotes = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const imported = JSON.parse(ev.target.result);
        if (Array.isArray(imported)) {
          setNotes(imported);
        }
      } catch (err) {
        alert("Invalid JSON file");
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="app">
      <header>
        <h1>📝 Notes App</h1>
      </header>

      <div className="controls">
        <button onClick={saveNote}>Save Note</button>
        <button onClick={() => setCurrentNote("")}>Clear</button>
        <button onClick={() => setDarkMode(!darkMode)}>
          {darkMode ? "Light Mode" : "Dark Mode"}
        </button>
        <button onClick={exportNotes}>Export Notes</button>
        <label>
          <input
            type="file"
            accept="application/json"
            style={{ display: "none" }}
            onChange={importNotes}
          />
          <button>Import Notes</button>
        </label>
      </div>

      <div className="main">
        <textarea
          value={currentNote}
          onChange={handlePreview}
          placeholder="Write your note with Markdown..."
        />
        <div
          className="preview"
          dangerouslySetInnerHTML={{ __html: preview }}
        />
      </div>

      <div className="note-list">
        <h2>Saved Notes</h2>
        {notes.map((note) => (
          <div
            key={note.id}
            className="note-item"
            dangerouslySetInnerHTML={{ __html: renderMarkdown(note.content) }}
          />
        ))}
      </div>
    </div>
  );
}

export default App;
