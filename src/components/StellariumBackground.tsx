import React from "react";

const StellariumBackground: React.FC = () => {
    return (
        <div style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            zIndex: 0,
            overflow: "hidden", // Crucial for clipping
            pointerEvents: "auto",
        }}>
            <iframe
                src="https://stellarium-web.org/"
                style={{
                    position: "absolute",
                    top: "-70px",       // Hides the top Stellarium navbar
                    bottom: "-70px",    // Hides the bottom Stellarium toolbar
                    left: 0,
                    right: 0,
                    width: "100%",
                    height: "calc(100% + 140px)",
                    border: "none",
                }}
                title="Stellarium Interactive Sky"
            />
            {/* Block clicks at the very edges so user can't interact with partially hidden UI (like search menus) */}
            <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "15px", zIndex: 10, background: "transparent" }} />
            <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: "15px", zIndex: 10, background: "transparent" }} />
        </div>
    );
};

export default StellariumBackground;
