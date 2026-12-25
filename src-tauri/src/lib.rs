mod config;
mod events;
mod sb;
mod se;
mod server;
mod state;
mod stats;
mod update;

use state::AppState;
use std::sync::Arc;
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Manager, Runtime, WebviewUrl, WebviewWindowBuilder,
};
use tokio::sync::{broadcast, Notify, RwLock};

/// Barre de titre Windows 11 à la couleur de l'interface (sans effet sur les versions plus anciennes).
/// Les couleurs sont celles de `--window` et `--text` dans style.css.
#[cfg(windows)]
fn tint_title_bar<R: Runtime>(window: &tauri::Window<R>, theme: tauri::Theme) {
    #[link(name = "dwmapi")]
    unsafe extern "system" {
        fn DwmSetWindowAttribute(hwnd: *mut std::ffi::c_void, attribute: u32, value: *const u32, size: u32) -> i32;
    }
    const CAPTION_COLOR: u32 = 35;
    const TEXT_COLOR: u32 = 36;
    let Ok(hwnd) = window.hwnd() else { return };
    // Couleurs au format 0x00BBGGRR.
    let (caption, text) = if theme == tauri::Theme::Dark { (0x0014_0B0D_u32, 0x00FB_F2F5_u32) } else { (0x00F1_E6E9, 0x0026_171B) };
    for (attribute, value) in [(CAPTION_COLOR, caption), (TEXT_COLOR, text)] {
        // SAFETY : la fenêtre existe, et Windows ne lit que les 4 octets de `value`.
        unsafe { DwmSetWindowAttribute(hwnd.0.cast(), attribute, &raw const value, 4) };
    }
}

/// Met en pause ou relance les aperçus animés de l'interface (fenêtre cachée pendant un live).
fn sleep_previews<R: Runtime>(window: &tauri::WebviewWindow<R>, on: bool) {
    let _ = window.eval(format!("window.relaisSleep?.({on})"));
}

fn show_main<R: Runtime>(app: &AppHandle<R>) {
    if let Some(w) = app.get_webview_window("main") {
        sleep_previews(&w, false);
        let _ = w.show();
        let _ = w.unminimize();
        let _ = w.set_focus();
    }
}

/// Menu de l'icône de la zone de notification, dans la langue de l'interface.
pub(crate) fn tray_menu<R: Runtime>(app: &AppHandle<R>, lang: &str) -> tauri::Result<Menu<R>> {
    let (open, quit) = if lang == "fr" { ("Ouvrir Relais", "Quitter") } else { ("Open Relais", "Quit") };
    let open = MenuItem::with_id(app, "open", open, true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", quit, true, None::<&str>)?;
    Menu::with_items(app, &[&open, &quit])
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| show_main(app)))
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            Some(vec!["--minimized"]),
        ))
        .plugin(tauri_plugin_updater::Builder::new().build())
        .setup(|app| {
            let data_dir = app.path().app_data_dir()?;
            let media_dir = data_dir.join("media");
            std::fs::create_dir_all(&media_dir)?;
            let cfg_path = data_dir.join("config.json");
            let mut cfg = config::Config::load(&cfg_path);
            let lang = config::effective_lang(&cfg.lang);
            config::set_text_lang(lang);
            cfg.translate_new_alerts(lang);
            let store_path = data_dir.join("state.json");
            let store = stats::Store::load(&store_path);

            // Port fixe pour que les URLs collées dans OBS/Meld restent valables ;
            // repli sur un port libre si celui-ci est déjà pris.
            let wanted_port = cfg.port;
            let listener = tauri::async_runtime::block_on(async move {
                match tokio::net::TcpListener::bind(("127.0.0.1", wanted_port)).await {
                    Ok(l) => Ok(l),
                    Err(_) => tokio::net::TcpListener::bind(("127.0.0.1", 0)).await,
                }
            })?;
            let port = listener.local_addr()?.port();

            let (tx, _) = broadcast::channel(512);
            let state = Arc::new(AppState {
                cfg: RwLock::new(cfg),
                cfg_path,
                media_dir,
                port,
                tx,
                sb_status: RwLock::new(serde_json::json!({ "state": "connecting" })),
                sb_reconnect: Notify::new(),
                app: app.handle().clone(),
                preview: RwLock::new(store.clone()),
                store: RwLock::new(store),
                store_path,
                flushing: Default::default(),
                updates: Default::default(),
            });
            app.manage(state.clone());
            tauri::async_runtime::spawn(server::serve(listener, state.clone()));
            // « localhost » peut se résoudre en IPv6 : on écoute aussi sur [::1] (sans échec bloquant).
            if let Ok(l6) = tauri::async_runtime::block_on(tokio::net::TcpListener::bind(("::1", port))) {
                tauri::async_runtime::spawn(server::serve(l6, state.clone()));
            }
            // Vérifie les mises à jour quelques secondes après le lancement.
            let st2 = state.clone();
            tauri::async_runtime::spawn(async move {
                tokio::time::sleep(std::time::Duration::from_secs(8)).await;
                let found = update::check(&st2).await;
                // Seulement au lancement : Relais ne redémarre jamais tout seul en plein live.
                if found["state"] == "available" && st2.cfg.read().await.auto_update {
                    let _ = update::install(st2).await;
                }
            });
            // Enregistre au plus toutes les 2 s, et toutes les 20 s quand il n'y a que du chat.
            let st3 = state.clone();
            tauri::async_runtime::spawn(async move {
                let mut tick = 0u64;
                loop {
                    tick = tick.wrapping_add(1);
                    tokio::time::sleep(std::time::Duration::from_secs(2)).await;
                    st3.flush(tick.is_multiple_of(10)).await;
                }
            });
            tauri::async_runtime::spawn(sb::run(state));

            // Après une mise à jour, la fenêtre revient comme elle était.
            let minimized = update::was_visible(&data_dir).map_or_else(|| std::env::args().any(|a| a == "--minimized"), |v| !v);
            let url: tauri::Url = format!("http://127.0.0.1:{port}/").parse()?;
            // Lancé réduit : les aperçus attendent la première ouverture de la fenêtre.
            let boot = if minimized { "if (!sessionStorage.relaisWoke) window.relaisAsleep = true;" } else { "" };
            let window = WebviewWindowBuilder::new(app, "main", WebviewUrl::External(url))
                .initialization_script(boot)
                .title("Relais")
                .inner_size(1320.0, 840.0)
                .min_inner_size(1000.0, 640.0)
                .visible(!minimized)
                .background_color(tauri::window::Color(13, 11, 20, 255))
                .build()?;
            #[cfg(windows)]
            tint_title_bar(&window.as_ref().window(), window.theme().unwrap_or(tauri::Theme::Dark));

            let menu = tray_menu(app.handle(), lang)?;
            let mut tray = TrayIconBuilder::with_id("main")
                .tooltip("Relais")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, e| match e.id.as_ref() {
                    "open" => show_main(app),
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, e| {
                    if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = e {
                        show_main(tray.app_handle());
                    }
                });
            if let Some(icon) = app.default_window_icon() {
                tray = tray.icon(icon.clone());
            }
            tray.build(app)?;
            Ok(())
        })
        .on_window_event(|window, event| {
            // Fermer la fenêtre la cache : Relais continue de tourner pour les widgets.
            match event {
                tauri::WindowEvent::CloseRequested { api, .. } => {
                    api.prevent_close();
                    let _ = window.hide();
                    if let Some(w) = window.get_webview_window("main") {
                        sleep_previews(&w, true);
                    }
                }
                #[cfg(windows)]
                tauri::WindowEvent::ThemeChanged(theme) => tint_title_bar(window, *theme),
                _ => {}
            }
        })
        .build(tauri::generate_context!())
        .expect("impossible de lancer Relais")
        .run(|app, e| {
            if let tauri::RunEvent::Exit = e {
                if let Some(st) = app.try_state::<Arc<AppState>>() {
                    tauri::async_runtime::block_on(st.flush(true));
                }
            }
        });
}
