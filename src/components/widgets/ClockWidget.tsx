import React, { useState, useEffect } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";

const ClockWidget: React.FC = () => {
    const [time, setTime] = useState(new Date());

    useEffect(() => {
        const t = setInterval(() => setTime(new Date()), 1000);
        return () => clearInterval(t);
    }, []);

    const hours = time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const seconds = time.toLocaleTimeString([], { second: "2-digit" });
    const date = time.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });

    return (
        <div className="widget-glass" style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%" }}>
            <div 
                className="widget-header" 
                onPointerDown={(e) => { e.buttons === 1 && getCurrentWindow().startDragging(); }}
                style={{ cursor: "grab" }}
            >
                <span className="widget-title">⏰ Clock</span>
            </div>
            <div style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: "12px 20px",
                gap: 4,
            }}>
                <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                    <span style={{
                        fontSize: "clamp(2rem, 5vw, 3.5rem)",
                        fontWeight: 700,
                        letterSpacing: "-0.02em",
                        lineHeight: 1,
                        color: "#fff",
                    }}>
                        {hours}
                    </span>
                    <span style={{
                        fontSize: "1.1rem",
                        fontWeight: 400,
                        color: "rgba(255,255,255,0.35)",
                    }}>
                        {seconds}
                    </span>
                </div>
                <div style={{
                    fontSize: "0.78rem",
                    color: "rgba(255,255,255,0.45)",
                    fontWeight: 400,
                    letterSpacing: "0.02em",
                }}>
                    {date}
                </div>
            </div>
        </div>
    );
};

export default ClockWidget;
