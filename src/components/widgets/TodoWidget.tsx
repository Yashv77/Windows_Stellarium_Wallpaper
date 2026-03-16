import React, { useState, useRef } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";

const STORAGE_KEY = "widget_todo";

interface TodoItem {
    id: string;
    text: string;
    done: boolean;
}

const TodoWidget: React.FC = () => {
    const saved = (() => {
        try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"); } catch { return null; }
    })();

    const [items, setItems] = useState<TodoItem[]>(saved?.items || []);
    const [draft, setDraft] = useState("");
    const inputRef = useRef<HTMLInputElement>(null);

    const save = (it: TodoItem[]) =>
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ items: it }));

    const addItem = () => {
        if (!draft.trim()) return;
        const item: TodoItem = { id: Date.now().toString(), text: draft.trim(), done: false };
        const updated = [...items, item];
        setItems(updated);
        setDraft("");
        save(updated);
    };

    const toggleItem = (id: string) => {
        const updated = items.map(it => it.id === id ? { ...it, done: !it.done } : it);
        setItems(updated);
        save(updated);
    };

    const deleteItem = (id: string) => {
        const updated = items.filter(it => it.id !== id);
        setItems(updated);
        save(updated);
    };

    const doneCount = items.filter(i => i.done).length;

    return (
        <div className="widget-glass" style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%" }}>
            {/* Header */}
            <div 
                className="widget-header" 
                onPointerDown={(e) => { e.buttons === 1 && getCurrentWindow().startDragging(); }}
                style={{ cursor: "grab" }}
            >
                <span className="widget-title">✅ To-Do</span>
                {items.length > 0 && (
                    <span style={{ fontSize: "10px", color: "rgba(255,255,255,0.35)", pointerEvents: "none" }}>
                        {doneCount}/{items.length}
                    </span>
                )}
            </div>

            {/* Progress bar */}
            {items.length > 0 && (
                <div style={{ padding: "0 12px" }}>
                    <div style={{
                        height: 2,
                        background: "rgba(255,255,255,0.08)",
                        borderRadius: 1,
                        marginTop: 6,
                    }}>
                        <div style={{
                            height: "100%",
                            width: `${(doneCount / items.length) * 100}%`,
                            background: "linear-gradient(90deg, #4ecca3, #44b3ff)",
                            borderRadius: 1,
                            transition: "width 0.3s ease",
                        }} />
                    </div>
                </div>
            )}

            {/* List */}
            <div style={{ flex: 1, overflowY: "auto", padding: "8px 10px", minHeight: 0 }}>
                {items.length === 0 && (
                    <div style={{ color: "rgba(255,255,255,0.25)", fontSize: 12, textAlign: "center", marginTop: 20 }}>
                        No tasks yet. Add one below!
                    </div>
                )}
                {items.map(item => (
                    <div key={item.id} style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 8,
                        padding: "5px 4px",
                        borderRadius: 8,
                        transition: "background 0.15s",
                    }}
                        onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,0.04)")}
                        onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                    >
                        <button
                            onClick={() => toggleItem(item.id)}
                            style={{
                                width: 16,
                                height: 16,
                                borderRadius: 4,
                                border: `1.5px solid ${item.done ? "#4ecca3" : "rgba(255,255,255,0.25)"}`,
                                background: item.done ? "#4ecca3" : "transparent",
                                cursor: "pointer",
                                flexShrink: 0,
                                marginTop: 2,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                transition: "all 0.2s",
                            }}
                        >
                            {item.done && (
                                <svg width="9" height="7" fill="none" stroke="#0a0a1e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <polyline points="1,3.5 3.5,6 8,1" />
                                </svg>
                            )}
                        </button>
                        <span style={{
                            flex: 1,
                            fontSize: 13,
                            lineHeight: 1.5,
                            color: item.done ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.85)",
                            textDecoration: item.done ? "line-through" : "none",
                            wordBreak: "break-word",
                            transition: "all 0.2s",
                        }}>
                            {item.text}
                        </span>
                        <button onClick={() => deleteItem(item.id)} style={{
                            background: "transparent",
                            border: "none",
                            color: "rgba(255,100,100,0.6)",
                            cursor: "pointer",
                            fontSize: 14,
                            lineHeight: 1,
                            padding: "2px 4px",
                            opacity: 0,
                            transition: "opacity 0.2s",
                        }}
                            onMouseEnter={e => (e.currentTarget.style.opacity = "1")}
                            onMouseLeave={e => (e.currentTarget.style.opacity = "0")}
                        >
                            ×
                        </button>
                    </div>
                ))}
            </div>

            {/* Input */}
            <div style={{
                padding: "8px 10px",
                borderTop: "1px solid rgba(255,255,255,0.06)",
                display: "flex",
                gap: 6,
            }}>
                <input
                    ref={inputRef}
                    value={draft}
                    onChange={e => setDraft(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && addItem()}
                    placeholder="Add a task..."
                    style={{
                        flex: 1,
                        background: "rgba(255,255,255,0.06)",
                        border: "1px solid rgba(255,255,255,0.1)",
                        borderRadius: 8,
                        color: "rgba(255,255,255,0.85)",
                        font: "400 12px Inter, sans-serif",
                        outline: "none",
                        padding: "5px 10px",
                    }}
                />
                <button
                    onClick={addItem}
                    style={{
                        background: "linear-gradient(135deg, #4ecca3, #44b3ff)",
                        border: "none",
                        borderRadius: 8,
                        color: "#0a0a1e",
                        cursor: "pointer",
                        font: "600 13px Inter, sans-serif",
                        padding: "5px 12px",
                    }}
                >
                    +
                </button>
            </div>
        </div>
    );
};

export default TodoWidget;
