//! Fenêtres d'installation et de désinstallation de Relais.
//!
//! Le travail (fichiers, raccourcis, registre) reste fait par l'installateur NSIS de Tauri, lancé en
//! silence : les mises à jour automatiques et la page « Applications installées » de Windows ne changent
//! pas. Si la fenêtre ne peut pas s'ouvrir (WebView2 absent), on revient aux fenêtres NSIS classiques.

mod system;

use serde_json::{json, Value};
use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::Arc;
use system::*;
use tao::{
    dpi::{LogicalSize, PhysicalPosition},
    event::{Event, WindowEvent},
    event_loop::{ControlFlow, EventLoopBuilder},
    platform::{
        run_return::EventLoopExtRunReturn,
        windows::{IconExtWindows, WindowBuilderExtWindows},
    },
    window::{Icon, WindowBuilder},
};
use wry::{WebContext, WebViewBuilder, WebViewBuilderExtWindows};

/// Nom et identifiant de l'application (modifiables à la compilation pour tester sans toucher au vrai Relais).
pub const NAME: &str = match option_env!("RELAIS_NAME") {
    Some(v) => v,
    None => "Relais",
};
pub const ID: &str = match option_env!("RELAIS_ID") {
    Some(v) => v,
    None => "app.relais.overlays",
};

const PAGE: &str = include_str!("page.html");
const ICON: &str = include_str!("../../app-icon.svg");

enum Msg {
    Ipc(Value),
    Done(Result<(), String>),
}

/// Installe Relais. `payload` est l'installateur NSIS complet.
pub fn install(payload: &'static [u8], version: &str) {
    let tmp = temp_dir("setup");
    let nsis = tmp.join("relais-nsis.exe");
    let state = installed();
    let boot = json!({
        "mode": "install", "version": version, "lang": config_lang(),
        "installed": state.as_ref().map(|i| i.version.clone()),
        "dir": state.as_ref().map(|i| i.dir.clone()).unwrap_or_else(default_dir),
        // Une mise à jour propose les réglages actuels, une première installation les plus courants.
        "desktop": state.is_none() || desktop_shortcut().is_some_and(|p| p.exists()),
        "autostart": autostart_enabled(),
    });
    let file = nsis.clone();
    let work = move |m: &Value| -> Result<(), String> {
        std::fs::write(&file, payload).map_err(|e| e.to_string())?;
        run_hidden(Command::new(&file).arg("/S"))?;
        let app = installed().ok_or("Relais")?;
        if m["desktop"] == false {
            if let Some(p) = desktop_shortcut() {
                let _ = std::fs::remove_file(p);
            }
        }
        set_autostart(&app.exe(), m["autostart"] == true);
        save_lang(m["lang"].as_str().unwrap_or(""));
        Ok(())
    };
    // WebView2 manque : l'installateur classique s'en occupe (et l'installe).
    if !window(boot, &tmp, work) && std::fs::write(&nsis, payload).is_ok() {
        let _ = Command::new(&nsis).status();
    }
    clean_later(&tmp);
}

/// Traite `relais.exe --uninstall`. Renvoie false si l'app doit démarrer normalement.
pub fn uninstall_requested() -> bool {
    let args: Vec<_> = std::env::args_os().collect();
    match args.get(1).and_then(|a| a.to_str()) {
        // Relais ne peut pas effacer son propre fichier : la fenêtre tourne depuis une copie temporaire.
        Some("--uninstall") => {
            let Ok(me) = std::env::current_exe() else { return true };
            let dir = me.parent().map(Path::to_path_buf).unwrap_or_default();
            let copy = temp_dir("uninstall").join("relais-uninstall.exe");
            let ok = std::fs::copy(&me, &copy).is_ok() && Command::new(&copy).arg("--uninstall-window").arg(&dir).spawn().is_ok();
            if !ok {
                classic_uninstall(&dir);
            }
            true
        }
        Some("--uninstall-window") => {
            if let Some(dir) = args.get(2) {
                uninstall(PathBuf::from(dir));
            }
            true
        }
        _ => false,
    }
}

fn classic_uninstall(dir: &Path) {
    let _ = Command::new(dir.join("uninstall.exe")).arg("/CLASSIC").spawn();
}

fn uninstall(dir: PathBuf) {
    let exe = dir.join("uninstall.exe");
    if !exe.exists() {
        return;
    }
    let tmp = std::env::current_exe().ok().and_then(|p| p.parent().map(Path::to_path_buf)).unwrap_or_else(std::env::temp_dir);
    let boot = json!({ "mode": "uninstall", "lang": config_lang() });
    let d = dir.clone();
    let work = move |m: &Value| -> Result<(), String> {
        silent_uninstall(&exe, &d, m["data"] == true)?;
        if d.join("relais.exe").exists() {
            return Err("relais.exe".into());
        }
        // Le désinstallateur ne peut pas s'effacer lui-même. Le dossier ne part que s'il est vide.
        let _ = std::fs::remove_file(&exe);
        let _ = std::fs::remove_dir(&d);
        Ok(())
    };
    if !window(boot, &tmp, work) {
        classic_uninstall(&dir);
    }
    clean_later(&tmp);
}

/// Affiche la fenêtre jusqu'à sa fermeture. Renvoie false si elle n'a pas pu s'ouvrir.
fn window<F>(boot: Value, tmp: &Path, work: F) -> bool
where
    F: Fn(&Value) -> Result<(), String> + Send + Sync + 'static,
{
    let mut events = EventLoopBuilder::<Msg>::with_user_event().build();
    let proxy = events.create_proxy();
    let icon = Icon::from_resource(32512, None).ok();
    let Ok(win) = WindowBuilder::new()
        .with_title(NAME)
        .with_inner_size(LogicalSize::new(800.0, 560.0))
        .with_resizable(false)
        .with_maximizable(false)
        .with_decorations(false)
        .with_undecorated_shadow(true)
        .with_window_icon(icon.clone())
        .with_taskbar_icon(icon)
        .with_visible(false)
        .build(&events)
    else {
        return false;
    };
    if let Some(m) = win.current_monitor() {
        let (screen, size, at) = (m.size(), win.outer_size(), m.position());
        win.set_outer_position(PhysicalPosition::new(
            at.x + (screen.width as i32 - size.width as i32) / 2,
            at.y + (screen.height as i32 - size.height as i32) / 2,
        ));
    }
    round_corners(&win);

    let mut ctx = WebContext::new(Some(tmp.join("webview")));
    let ipc = proxy.clone();
    let view = WebViewBuilder::new_with_web_context(&mut ctx)
        .with_initialization_script(format!("window.BOOT = {boot};"))
        .with_html(PAGE.replace("<!--ICON-->", ICON).replace("__NAME__", NAME))
        .with_browser_accelerator_keys(false)
        .with_ipc_handler(move |r| {
            if let Ok(v) = serde_json::from_str(r.body()) {
                let _ = ipc.send_event(Msg::Ipc(v));
            }
        })
        .build(&win);
    let Ok(view) = view else { return false };

    let work = Arc::new(work);
    let mut busy = false;
    events.run_return(|event, _, flow| {
        *flow = ControlFlow::Wait;
        match event {
            Event::UserEvent(Msg::Ipc(m)) => match m["cmd"].as_str().unwrap_or("") {
                "ready" => {
                    win.set_visible(true);
                    win.set_focus();
                    let _ = view.focus();
                }
                "drag" => {
                    let _ = win.drag_window();
                }
                "min" => win.set_minimized(true),
                "title" => win.set_title(m["title"].as_str().unwrap_or(NAME)),
                "run" if !busy => {
                    busy = true;
                    let (work, proxy) = (work.clone(), proxy.clone());
                    std::thread::spawn(move || {
                        let _ = proxy.send_event(Msg::Done(work(&m)));
                    });
                }
                "open" => {
                    if let Some(i) = installed() {
                        let _ = Command::new(i.exe()).current_dir(&i.dir).spawn();
                    }
                    *flow = ControlFlow::Exit;
                }
                "close" if !busy => *flow = ControlFlow::Exit,
                _ => {}
            },
            Event::UserEvent(Msg::Done(r)) => {
                busy = false;
                let out = json!({ "ok": r.is_ok(), "error": r.err() });
                let _ = view.evaluate_script(&format!("finished({out})"));
            }
            // Alt+F4 : jamais au milieu de l'installation.
            Event::WindowEvent { event: WindowEvent::CloseRequested, .. } if !busy => *flow = ControlFlow::Exit,
            _ => {}
        }
    });
    true
}
