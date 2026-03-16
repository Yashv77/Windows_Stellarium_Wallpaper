import React, { useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";

const STORAGE_KEY = "widget_sticky";

interface Note {
    id: string;
    text: string;
    color: string;
}

const COLORS = ["#f9e4b7", "#c8f7c5", "#c5d9f7", "#f7c5e0", "#e5c5f7"];

const StickyNoteWidget: React.FC = () => {
    const saved = (() => {
        try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"); } catch { return null; }
    })();

    const [notes, setNotes] = useState<Note[]>(saved?.notes || [
        { id: "1", text: "Welcome to your sticky notes! ✨\n\nClick to edit.", color: COLORS[0] }
    ]);
    const [activeNote, setActiveNote] = useState<string>(notes[0]?.id || "");

    const save = (n: Note[]) =>
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ notes: n }));

    const addNote = () => {
        const color = COLORS[Math.floor(Math.random() * COLORS.length)];
        const n: Note = { id: Date.now().toString(), text: "", color };
        const updated = [...notes, n];
        setNotes(updated);
        setActiveNote(n.id);
        save(updated);
    };

    const deleteNote = (id: string) => {
        const updated = notes.filter(n => n.id !== id);
        setNotes(updated);
        setActiveNote(updated[0]?.id || "");
        save(updated);
    };

    const updateText = (id: string, text: string) => {
        const updated = notes.map(n => n.id === id ? { ...n, text } : n);
        setNotes(updated);
        save(updated);
    };

    const activeData = notes.find(n => n.id === activeNote);

    return (
        <div className="widget-glass" style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%" }}>
            {/* Header */}
            <div 
                className="widget-header" 
                onPointerDown={(e) => { e.buttons === 1 && getCurrentWindow().startDragging(); }}
                style={{ cursor: "grab" }}
            >
                <span className="widget-title">📝 Sticky Notes</span>
                <button
                    title="New note"
                    onClick={addNote}
                    style={{
                        background: "rgba(255,255,255,0.1)",
                        border: "none",
                        borderRadius: "6px",
                        color: "rgba(255,255,255,0.7)",
                        cursor: "pointer",
                        font: "500 13px Inter, sans-serif",
                        padding: "2px 8px",
                    }}
                >
                    +
                </button>
            </div>

            {/* Note tabs */}
            {notes.length > 1 && (
                <div style={{
                    display: "flex",
                    gap: 4,
                    padding: "6px 10px 0",
                    overflowX: "auto",
                    flexShrink: 0,
                }}>
                    {notes.map((n, i) => (
                        <button key={n.id} onClick={() => setActiveNote(n.id)} style={{
                            background: n.id === activeNote ? n.color + "33" : "transparent",
                            border: `1px solid ${n.color}60`,
                            borderRadius: "6px",
                            color: "rgba(255,255,255,0.7)",
                            cursor: "pointer",
                            font: "500 11px Inter, sans-serif",
                            padding: "2px 8px",
                            flexShrink: 0,
                        }}>
                            {i + 1}
                        </button>
                    ))}
                </div>
            )}

            {/* Active note area */}
            {activeData && (
                <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: "10px", gap: 6, minHeight: 0 }}>
                    <textarea
                        value={activeData.text}
                        onChange={e => updateText(activeData.id, e.target.value)}
                        placeholder="Type your note..."
                        style={{
                            flex: 1,
                            background: "transparent",
                            border: "none",
                            outline: "none",
                            resize: "none",
                            color: "rgba(255,255,255,0.85)",
                            font: "400 13px/1.6 Inter, sans-serif",
                            width: "100%",
                        }}
                    />
                    {notes.length > 1 && (
                        <button onClick={() => deleteNote(activeData.id)} style={{
                            alignSelf: "flex-end",
                            background: "rgba(255,80,80,0.15)",
                            border: "1px solid rgba(255,80,80,0.3)",
                            borderRadius: "6px",
                            color: "rgba(255,120,120,0.9)",
                            cursor: "pointer",
                            font: "500 11px Inter, sans-serif",
                            padding: "3px 10px",
                        }}>
                            Delete
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};

export default StickyNoteWidget;
