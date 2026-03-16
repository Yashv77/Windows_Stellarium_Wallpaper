import React, { useEffect, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import ClockWidget from "./components/widgets/ClockWidget";
import StickyNoteWidget from "./components/widgets/StickyNoteWidget";
import TodoWidget from "./components/widgets/TodoWidget";
import "./index.css";

const App: React.FC = () => {
    const [label, setLabel] = useState<string | null>(null);

    useEffect(() => {
        setLabel(getCurrentWindow().label);
    }, []);

    if (!label) return null;

    return (
        <div style={{
            width: "100vw",
            height: "100vh",
            background: "transparent",
            overflow: "hidden",
        }}>
            {label === "clock" && <ClockWidget />}
            {label === "sticky" && <StickyNoteWidget />}
            {label === "todo" && <TodoWidget />}
        </div>
    );
};

export default App;
