import React from "react";
import ClockWidget from "./widgets/ClockWidget";
import StickyNoteWidget from "./widgets/StickyNoteWidget";
import TodoWidget from "./widgets/TodoWidget";

const WidgetManager: React.FC = () => {
    return (
        <div style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            // parent is pointer-events: none; individual widgets re-enable it
            pointerEvents: "none",
            zIndex: 10,
        }}>
            <ClockWidget />
            <StickyNoteWidget />
            <TodoWidget />
        </div>
    );
};

export default WidgetManager;
