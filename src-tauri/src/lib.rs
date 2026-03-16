use tauri::{Manager, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_wallpaper::{AttachRequest, WallpaperExt};
use tauri_plugin_autostart::MacosLauncher;
use tauri_plugin_autostart::ManagerExt;
use std::sync::Mutex;
use rdev::{listen, EventType, Button};
use windows_sys::Win32::Foundation::{HWND, LPARAM, POINT, RECT};
use windows_sys::Win32::UI::WindowsAndMessaging::{
    EnumChildWindows, GetClassNameW, PostMessageW, GetWindowRect,
    WM_LBUTTONDOWN, WM_LBUTTONUP, WM_MOUSEMOVE, WM_RBUTTONDOWN, WM_RBUTTONUP,
};
use windows_sys::Win32::Graphics::Gdi::ScreenToClient;

lazy_static::lazy_static! {
    static ref STELL_WEBVIEW: Mutex<isize> = Mutex::new(0);
    static ref LAST_X: Mutex<i32> = Mutex::new(0);
    static ref LAST_Y: Mutex<i32> = Mutex::new(0);
}

extern "system" fn enum_child_proc(hwnd: HWND, lparam: LPARAM) -> i32 {
    let mut class_name = [0u16; 256];
    unsafe {
        GetClassNameW(hwnd, class_name.as_mut_ptr(), 256);
        let name = String::from_utf16_lossy(&class_name);
        if name.starts_with("Chrome_RenderWidgetHostHWND") {
            *(lparam as *mut HWND) = hwnd;
            return 0; // stop
        }
    }
    1
}

unsafe fn find_render_widget(parent: HWND) -> HWND {
    let mut target_hwnd: HWND = 0 as HWND;
    EnumChildWindows(parent, Some(enum_child_proc), &mut target_hwnd as *mut HWND as LPARAM);
    target_hwnd
}

#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_autostart::init(MacosLauncher::LaunchAgent, Some(vec![])))
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_wallpaper::init())
        .setup(|app| {
            // Enable auto-start on boot
            let _ = app.autolaunch().enable();

            let handle = app.handle().clone();

            // ──────────────────────────────────────────────────────────────
            // WINDOW 1: Stellarium — WALLPAPER LAYER (behind desktop icons)
            // Uses tauri-plugin-wallpaper's attach() to parent it under
            // the WorkerW layer, exactly like Lively Wallpaper does.
            // We load stellarium-web.org and inject CSS + JS to:
            //   1. Auto-dismiss the cookie banner
            //   2. Hide all toolbar/nav UI elements
            //   3. Enter fullscreen sky mode
            // The WebView2 engine renders Stellarium's WebGL natively,
            // so pan/zoom/rotate all work via the normal mouse events that
            // the WorkerW layer receives.
            // ──────────────────────────────────────────────────────────────
            let init_script = r#"
                // Auto-dismiss cookies and hide all UI chrome
                function hideUI() {
                    if (!document.head) return;
                    if (document.getElementById('stellarium-wallpaper-styles')) return;

                    const style = document.createElement('style');
                    style.id = 'stellarium-wallpaper-styles';
                    style.textContent = `
                        /* Hide all Stellarium UI elements */
                        .v-navigation-drawer,
                        .v-app-bar,
                        .v-toolbar,
                        .bottom-bar,
                        .v-snack,
                        .v-dialog__content {
                            display: none !important;
                            visibility: hidden !important;
                            opacity: 0 !important;
                            pointer-events: none !important;
                        }

                        /* Ensure the main container spacing is reset to fill the screen */
                        .v-main {
                            padding: 0 !important;
                            margin: 0 !important;
                        }

                        /* Ensure the application wrapper does not offset the canvas */
                        #app, .v-application--wrap, .v-content__wrap {
                            padding: 0 !important;
                            margin: 0 !important;
                        }

                        /* Make the body/canvas fill the entire screen */
                        html, body {
                            margin: 0 !important;
                            padding: 0 !important;
                            overflow: hidden !important;
                            background: #000 !important;
                        }
                        canvas {
                            width: 100vw !important;
                            height: 100vh !important;
                            margin: 0 !important;
                            padding: 0 !important;
                        }
                    `;
                    document.head.appendChild(style);
                }

                function clickAcceptButtons() {
                    const patterns = ['agree', 'accept', 'consent', 'i understand', 'ok', 'got it', 'allow', 'continue'];
                    const allElements = document.querySelectorAll('button, a, [role="button"]');
                    allElements.forEach(el => {
                        const text = (el.innerText || el.textContent || '').toLowerCase().trim();
                        if (patterns.some(p => text.includes(p))) {
                            try { el.click(); } catch(e) {}
                        }
                    });
                }

                // Run immediately (if possible)
                hideUI();

                // Run on DOM ready
                if (document.readyState === 'loading') {
                    document.addEventListener('DOMContentLoaded', () => { hideUI(); clickAcceptButtons(); });
                } else {
                    hideUI();
                    clickAcceptButtons();
                }

                // Run repeatedly as the page loads more content
                // (cookie banners often load late via JS)
                [500, 1000, 1500, 2000, 3000, 5000].forEach(ms => {
                    setTimeout(() => { hideUI(); clickAcceptButtons(); }, ms);
                });

                // Use MutationObserver to catch dynamically injected banners
                const observer = new MutationObserver(() => {
                    hideUI();
                    clickAcceptButtons();
                });
                observer.observe(document.documentElement, {
                    childList: true,
                    subtree: true
                });
            "#;

            let stellarium_win = WebviewWindowBuilder::new(
                app,
                "stellarium",
                WebviewUrl::External("https://stellarium-web.org/".parse().unwrap()),
            )
            .title("Stellarium Wallpaper")
            .fullscreen(true)
            .decorations(false)
            .transparent(false)
            .skip_taskbar(true)
            .initialization_script(init_script)
            .build()?;

            // Attach the Stellarium window into the WorkerW wallpaper layer
            // This is the same technique Lively Wallpaper / Wallpaper Engine use.
            // The window sits BEHIND desktop icons.
            handle.wallpaper().attach(AttachRequest::new("stellarium"))?;

            // Setup input forwarding to Stellarium because WorkerW does not naturally receive mouse inputs behind desktop icons.
            let s_hwnd: HWND = unsafe { std::mem::transmute(stellarium_win.hwnd().unwrap().0) };
            let s_hwnd_isize = s_hwnd as isize;

            std::thread::spawn(move || {
                for _ in 0..10 {
                    std::thread::sleep(std::time::Duration::from_millis(1500));
                    let sw = unsafe { find_render_widget(s_hwnd_isize as HWND) };
                    if sw != 0 as HWND {
                        *STELL_WEBVIEW.lock().unwrap() = sw as isize;
                        break;
                    }
                }
            });

            // ──────────────────────────────────────────────────────────────
            // WINDOWS 2,3,4: Widgets (Clock, Sticky, Todo) are defined in 
            // tauri.conf.json natively with transparent, frameless, skipTaskbar 
            // and alwaysOnBottom properties. They sit perfectly just above 
            // desktop icons and directly receive mouse inputs!
            // ──────────────────────────────────────────────────────────────
            let clock_win = app.get_webview_window("clock").unwrap();
            let sticky_win = app.get_webview_window("sticky").unwrap();
            let todo_win = app.get_webview_window("todo").unwrap();

            let clock_hwnd = clock_win.hwnd().unwrap().0 as isize;
            let sticky_hwnd = sticky_win.hwnd().unwrap().0 as isize;
            let todo_hwnd = todo_win.hwnd().unwrap().0 as isize;

            let widget_hwnds = vec![clock_hwnd, sticky_hwnd, todo_hwnd];

            std::thread::spawn(move || {
                if let Err(error) = listen(move |event| {
                    let mut lx = LAST_X.lock().unwrap();
                    let mut ly = LAST_Y.lock().unwrap();

                    let (msg, wparam) = match event.event_type {
                        EventType::MouseMove { x, y } => {
                            *lx = x as i32;
                            *ly = y as i32;
                            (WM_MOUSEMOVE, 0)
                        }
                        EventType::ButtonPress(Button::Left) => (WM_LBUTTONDOWN, 1),
                        EventType::ButtonRelease(Button::Left) => (WM_LBUTTONUP, 0),
                        EventType::ButtonPress(Button::Right) => (WM_RBUTTONDOWN, 2),
                        EventType::ButtonRelease(Button::Right) => (WM_RBUTTONUP, 0),
                        _ => return,
                    };

                    let x_val = *lx;
                    let y_val = *ly;

                    // 1) Verify mouse is NOT hovering over any widget
                    let mut over_widget = false;
                    for &w in &widget_hwnds {
                        let mut rect: RECT = unsafe { std::mem::zeroed() };
                        if unsafe { GetWindowRect(w as HWND, &mut rect) } != 0 {
                            if x_val >= rect.left && x_val <= rect.right && y_val >= rect.top && y_val <= rect.bottom {
                                over_widget = true;
                                break;
                            }
                        }
                    }

                    if over_widget {
                        return; // Do NOT forward to Stellarium! Let native window handle its own interactions.
                    }

                    // 2) Coordinate translation to Client Area for Stellarium
                    let sw = *STELL_WEBVIEW.lock().unwrap() as HWND;
                    if sw != 0 as HWND {
                        let mut pt = POINT { x: x_val, y: y_val };
                        unsafe { ScreenToClient(sw, &mut pt) };
                        let lparam = ((pt.y as u32) << 16) | ((pt.x as u32) & 0xFFFF);
                        unsafe { PostMessageW(sw, msg, wparam as _, lparam as _) };
                    }
                }) {
                    println!("Error: {:?}", error);
                }
            });

            drop(stellarium_win);
            Ok(())
        })
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::Resized(_) = event {
                // Force widget windows to stay open during Win+D Show Desktop
                if window.label() != "stellarium" {
                    if window.is_minimized().unwrap_or(false) {
                        let _ = window.unminimize();
                    }
                }
            }
        })
        .invoke_handler(tauri::generate_handler![greet])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
