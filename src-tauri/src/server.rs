//! Serveur local : sert l'éditeur, les widgets (sources navigateur OBS/Meld),
//! les médias et une API JSON. Les événements sont poussés en WebSocket sur /ws.

use crate::{config::{SbConfig, Widget}, se, state::{new_id, AppState}};
use axum::{
    body::Bytes,
    extract::{ws::{Message as WsMsg, WebSocket, WebSocketUpgrade}, DefaultBodyLimit, Path, Query, Request, State},
    http::{header, HeaderMap, StatusCode},
    middleware::{self, Next},
    response::{IntoResponse, Redirect, Response},
    routing::{get, post, put},
    Json, Router,
};
use rust_embed::RustEmbed;
use serde::Deserialize;
use serde_json::{json, Value};
use std::sync::Arc;
use tauri_plugin_autostart::ManagerExt;
use tokio::sync::broadcast::error::RecvError;
use tower_http::services::ServeDir;

type St = State<Arc<AppState>>;

#[derive(RustEmbed)]
#[folder = "../web/"]
struct Assets;

/// Pages de Relais (origine 127.0.0.1) : seuls les scripts fournis avec Relais s'exécutent, même si
/// un widget importé glisse du code dans un texte.
const PAGE_CSP: &str = "script-src 'self'; object-src 'none'; base-uri 'none'";
/// L'éditeur ne peut pas être affiché à l'intérieur d'une autre page.
const EDITOR_CSP: &str = "script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'";
/// Un média ouvert comme une page (un SVG, par exemple) ne peut rien exécuter.
const MEDIA_CSP: &str = "sandbox; default-src 'none'; img-src 'self' data:; media-src 'self'; font-src 'self' data:; style-src 'unsafe-inline'";

fn with_csp(mut r: Response, csp: &'static str) -> Response {
    r.headers_mut().insert(header::CONTENT_SECURITY_POLICY, header::HeaderValue::from_static(csp));
    r
}

fn asset(path: &str) -> Response {
    match Assets::get(path) {
        Some(f) => {
            let mime = mime_guess::from_path(path).first_or_octet_stream();
            let mut body = f.data.into_owned();
            // Les pages pointent vers leurs fichiers avec la version de Relais dans l'adresse :
            // un navigateur qui garde ses fichiers en cache (comme celui de Meld) charge
            // forcément ceux de la version en cours.
            let v = concat!("?v=", env!("CARGO_PKG_VERSION"));
            if path.ends_with(".html") {
                let html = String::from_utf8_lossy(&body)
                    .replace(".css\"", &format!(".css{v}\""))
                    .replace(".js\"", &format!(".js{v}\""));
                body = html.into_bytes();
            } else if path.starts_with("static/") && path.ends_with(".js") {
                // Même chose pour les modules importés par les widgets (import … from './x.js').
                let js = String::from_utf8_lossy(&body).replace(".js';", &format!(".js{v}';"));
                body = js.into_bytes();
            }
            (
                [(header::CONTENT_TYPE, mime.as_ref().to_string()), (header::CACHE_CONTROL, "no-store".to_string())],
                body,
            )
                .into_response()
        }
        None => StatusCode::NOT_FOUND.into_response(),
    }
}

/// Types de widgets intégrés ("custom" = code de l'utilisateur, servi à part).
const KINDS: &[&str] = &[
    "alerts", "chat", "goal", "eventlist", "label", "counter", "timer", "credits", "leaderboard", "giveaway", "poll",
    "wheel", "boss", "emotes", "ticker", "clock", "socials", "welcome", "ambience", "scene", "frame",
];

/// Page d'un widget intégré : une coquille vide et le script de son type.
fn builtin_page(kind: &str) -> Response {
    if !KINDS.contains(&kind) {
        return StatusCode::NOT_FOUND.into_response();
    }
    let v = env!("CARGO_PKG_VERSION");
    let html = format!(
        "<!doctype html>\n<html>\n<head>\n<meta charset=\"utf-8\">\n<title>Relais · {kind}</title>\n\
<link rel=\"stylesheet\" href=\"/static/fonts.css?v={v}\">\n<link rel=\"stylesheet\" href=\"/static/widget.css?v={v}\">\n</head>\n\
<body data-kind=\"{kind}\">\n<div id=\"root\"></div>\n<script type=\"module\" src=\"/static/{kind}.js?v={v}\"></script>\n</body>\n</html>"
    );
    let page = ([(header::CONTENT_TYPE, "text/html; charset=utf-8"), (header::CACHE_CONTROL, "no-store")], html).into_response();
    with_csp(page, PAGE_CSP)
}

pub async fn serve(listener: tokio::net::TcpListener, state: Arc<AppState>) {
    let media = ServeDir::new(&state.media_dir);
    let app = Router::new()
        .route("/", get(|| async { with_csp(asset("editor/index.html"), EDITOR_CSP) }))
        .route("/editor/{*path}", get(|Path(p): Path<String>| async move { with_csp(asset(&format!("editor/{p}")), EDITOR_CSP) }))
        .route("/static/{*path}", get(|Path(p): Path<String>| async move { asset(&format!("static/{p}")) }))
        .route("/w/{id}", get(widget_page))
        // Démonstration animée d'un widget (bibliothèque, thèmes) : aucun réglage enregistré.
        .route("/demo/{kind}", get(|Path(k): Path<String>| async move { builtin_page(&k) }))
        .route("/ws", get(ws_handler))
        .route("/api/status", get(status))
        .route("/api/update", get(update_status).post(update_check))
        .route("/api/update/install", post(update_install))
        .route("/api/sb", get(sb_get).put(sb_put))
        .route("/api/widgets", get(widgets_list).post(widget_create))
        .route("/api/widgets/{id}", get(widget_get).put(widget_update).delete(widget_delete))
        .route("/api/test", post(test_event))
        .route("/api/control", post(control))
        .route("/api/state", get(state_get))
        .route("/api/state/preview-reset", post(preview_reset))
        .route("/api/widgets/{id}/export", post(widget_export))
        .route("/api/open-data", post(open_data))
        .route("/api/media", get(media_list))
        .route("/api/media/{name}", post(media_upload).delete(media_delete))
        .route("/api/autostart", get(autostart_get).put(autostart_put))
        .route("/api/lang", put(lang_put))
        .route("/api/channel", put(channel_put))
        .route("/api/people", get(people_get))
        .route("/api/import/zip", post(import_zip))
        .route("/api/se/button", post(se_button))
        .nest_service("/media", media)
        .layer(DefaultBodyLimit::max(512 * 1024 * 1024))
        .layer(middleware::from_fn_with_state(state.clone(), guard))
        .with_state(state);
    if let Err(e) = axum::serve(listener, app).await {
        eprintln!("serveur arrêté : {e}");
    }
}

/// L'API n'est accessible qu'à l'éditeur (http://127.0.0.1:PORT).
///
/// Les widgets importés (code écrit par des tiers) sont servis sur une autre origine,
/// http://localhost:PORT : leur code ne peut donc ni lire ni modifier les réglages de
/// Relais (mot de passe Streamer.bot compris). Ils n'ont accès qu'au flux d'événements.
async fn guard(State(st): St, req: Request, next: Next) -> Response {
    let editor = format!("127.0.0.1:{}", st.port);
    let (host, origin, path) = {
        let head = |h: header::HeaderName| req.headers().get(h).and_then(|v| v.to_str().ok()).map(str::to_string);
        (head(header::HOST).unwrap_or_default(), head(header::ORIGIN), req.uri().path().to_string())
    };
    if path.starts_with("/api/") {
        let origin_ok = origin.as_deref().is_none_or(|o| o == format!("http://{editor}"));
        if host != editor || !origin_ok {
            return StatusCode::FORBIDDEN.into_response();
        }
    } else if path == "/ws" {
        let ok = origin.as_deref().is_none_or(|o| {
            o == format!("http://{editor}") || o == format!("http://localhost:{}", st.port)
        });
        if !ok {
            return StatusCode::FORBIDDEN.into_response();
        }
    }
    let media = path.starts_with("/media");
    let mut res = next.run(req).await;
    res.headers_mut().insert(header::X_CONTENT_TYPE_OPTIONS, header::HeaderValue::from_static("nosniff"));
    if media { with_csp(res, MEDIA_CSP) } else { res }
}

#[derive(Deserialize)]
struct PageQuery {
    preview: Option<u8>,
}

const FONT_EXT: &[&str] = &["ttf", "otf", "woff", "woff2"];

fn ext_of(name: &str) -> String {
    name.rsplit_once('.').map(|(_, e)| e.to_lowercase()).unwrap_or_default()
}

async fn widget_page(State(st): St, Path(id): Path<String>, Query(q): Query<PageQuery>, headers: HeaderMap) -> Response {
    let Some(w) = st.cfg.read().await.widgets.iter().find(|w| w.id == id).cloned() else {
        return (StatusCode::NOT_FOUND, "Widget introuvable : vérifie l'URL dans Relais. / Widget not found: check the URL in Relais.").into_response();
    };
    let preview = q.preview == Some(1);
    let host = headers.get(header::HOST).and_then(|v| v.to_str().ok()).unwrap_or_default();
    let custom = w.kind == "custom";
    // Widgets importés sur localhost, widgets intégrés sur 127.0.0.1 (voir `guard`).
    if custom != host.starts_with("localhost:") {
        let target = if custom { "localhost" } else { "127.0.0.1" };
        let qs = if preview { "?preview=1" } else { "" };
        return Redirect::temporary(&format!("http://{target}:{}/w/{id}{qs}", st.port)).into_response();
    }
    if !custom {
        return builtin_page(&w.kind);
    }
    let state = if preview { st.preview.read().await.to_json() } else { st.store.read().await.to_json() };
    let kv = json!(st.store.read().await.kv);
    let counter_names: serde_json::Map<String, Value> = st
        .cfg
        .read()
        .await
        .widgets
        .iter()
        .filter(|w| w.kind == "counter")
        .map(|w| (w.id.clone(), json!(w.name)))
        .collect();
    let info = st.sb_status.read().await.get("info").cloned().unwrap_or(Value::Null);
    let pick = |k: &str| info.get(k).and_then(Value::as_str).map(str::to_string);
    let display = pick("broadcaster").or_else(|| pick("broadcasterLogin")).unwrap_or_default();
    let login = pick("broadcasterLogin").unwrap_or_else(|| display.to_lowercase());
    let mut fonts = Vec::new();
    if let Ok(mut dir) = tokio::fs::read_dir(&st.media_dir).await {
        while let Ok(Some(e)) = dir.next_entry().await {
            let name = e.file_name().to_string_lossy().to_string();
            if FONT_EXT.contains(&ext_of(&name).as_str()) {
                fonts.push(name);
            }
        }
    }
    let html = se::render(
        &w,
        se::Ctx {
            preview,
            state,
            kv,
            counter_names: Value::Object(counter_names),
            channel: json!({ "username": login, "displayName": display, "providerId": "", "id": "", "avatar": "", "provider": "twitch" }),
            fonts,
        },
    );
    ([(header::CONTENT_TYPE, "text/html; charset=utf-8"), (header::CACHE_CONTROL, "no-store")], html).into_response()
}

async fn ws_handler(ws: WebSocketUpgrade, State(st): St) -> Response {
    ws.on_upgrade(move |sock| ws_client(sock, st))
}

/// Messages envoyés par les widgets : pour l'instant, SE_API.store.set().
async fn ws_incoming(st: &Arc<AppState>, text: &str) {
    let Ok(v) = serde_json::from_str::<Value>(text) else { return };
    if v.get("type").and_then(Value::as_str) != Some("kv_set") {
        return;
    }
    let Some(key) = v.get("key").and_then(Value::as_str) else { return };
    let value = v.get("value").cloned().unwrap_or(Value::Null);
    let valid_key = !key.is_empty() && key.len() <= 100 && key.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '_' | '-' | '.'));
    if !valid_key || value.to_string().len() > 256 * 1024 {
        return;
    }
    let mut real = st.store.write().await;
    if real.kv.len() >= 1000 && !real.kv.contains_key(key) {
        return;
    }
    real.kv.insert(key.to_string(), value.clone());
    real.changed = true;
    drop(real);
    st.broadcast(json!({ "type": "kv", "key": key, "value": value }));
}

async fn ws_client(mut sock: WebSocket, st: Arc<AppState>) {
    let mut rx = st.tx.subscribe();
    // Version de Relais : une page de widget ouverte avant une mise à jour se recharge
    // (OBS et Meld gardent les sources ouvertes, avec l'ancien code et l'ancien style).
    let hello = json!({ "type": "hello", "version": env!("CARGO_PKG_VERSION") }).to_string();
    if sock.send(WsMsg::Text(hello.into())).await.is_err() {
        return;
    }
    loop {
        tokio::select! {
            m = rx.recv() => match m {
                Ok(text) => if sock.send(WsMsg::Text(text.into())).await.is_err() { break },
                Err(RecvError::Lagged(_)) => continue,
                Err(_) => break,
            },
            m = sock.recv() => match m {
                Some(Ok(WsMsg::Close(_))) | None | Some(Err(_)) => break,
                Some(Ok(WsMsg::Text(t))) => ws_incoming(&st, t.as_str()).await,
                _ => {}
            },
        }
    }
}

async fn update_status(State(st): St) -> Json<Value> {
    Json(crate::update::last(&st).await)
}

async fn update_check(State(st): St) -> Json<Value> {
    Json(crate::update::check(&st).await)
}


async fn update_install(State(st): St) -> Json<Value> {
    // L'installation ferme Relais : on répond tout de suite et on lance en tâche de fond.
    tauri::async_runtime::spawn(async move {
        let _ = crate::update::install(st).await;
    });
    Json(json!({ "ok": true }))
}

#[derive(Deserialize)]
struct LangBody {
    lang: String,
}

async fn lang_put(State(st): St, Json(b): Json<LangBody>) -> Json<Value> {
    let lang = if matches!(b.lang.as_str(), "en" | "fr") { b.lang } else { String::new() };
    st.cfg.write().await.lang = lang.clone();
    st.save().await;
    // Le menu de la zone de notification suit la langue.
    let eff = crate::config::effective_lang(&lang);
    crate::config::set_text_lang(eff);
    if let (Some(tray), Ok(menu)) = (st.app.tray_by_id("main"), crate::tray_menu(&st.app, eff)) {
        let _ = tray.set_menu(Some(menu));
    }
    Json(json!({ "lang": lang, "effective": eff }))
}

/// Installation automatique et canal (stable ou bêta). Un changement de canal cherche tout de suite.
async fn channel_put(State(st): St, Json(b): Json<Value>) -> Json<Value> {
    let channel = b.get("channel").and_then(Value::as_str);
    {
        let mut cfg = st.cfg.write().await;
        if let Some(c) = channel {
            cfg.channel = if c == "beta" { "beta" } else { "stable" }.into();
        }
        if let Some(a) = b.get("autoUpdate").and_then(Value::as_bool) {
            cfg.auto_update = a;
        }
    }
    st.save().await;
    if channel.is_none() {
        return Json(crate::update::last(&st).await);
    }
    Json(crate::update::check(&st).await)
}

/// Participants de la session (générique de fin, classements).
async fn people_get(State(st): St, Query(q): Query<StateQuery>) -> Json<Vec<crate::stats::Person>> {
    let store = if q.preview == Some(1) { &st.preview } else { &st.store };
    Json(store.read().await.people.values().cloned().collect())
}

async fn status(State(st): St) -> Json<Value> {
    Json(json!({
        "sb": *st.sb_status.read().await,
        "port": st.port,
        "configuredPort": st.cfg.read().await.port,
        "lang": st.cfg.read().await.lang,
        "channel": st.cfg.read().await.channel,
        "autoUpdate": st.cfg.read().await.auto_update,
        "version": env!("CARGO_PKG_VERSION"),
        "mediaDir": st.media_dir,
    }))
}

async fn sb_get(State(st): St) -> Json<SbConfig> {
    Json(st.cfg.read().await.sb.clone())
}

async fn sb_put(State(st): St, Json(sb): Json<SbConfig>) -> StatusCode {
    st.cfg.write().await.sb = sb;
    st.save().await;
    st.sb_reconnect.notify_one();
    StatusCode::NO_CONTENT
}

async fn widgets_list(State(st): St) -> Json<Vec<Widget>> {
    Json(st.cfg.read().await.widgets.clone())
}

#[derive(Deserialize)]
struct NewWidget {
    kind: String,
    name: Option<String>,
    settings: Option<Value>,
}

async fn widget_create(State(st): St, Json(body): Json<NewWidget>) -> Result<Json<Widget>, StatusCode> {
    if body.kind != "custom" && !KINDS.contains(&body.kind.as_str()) {
        return Err(StatusCode::BAD_REQUEST);
    }
    let w = Widget {
        id: new_id(),
        name: body.name.filter(|n| !n.trim().is_empty()).unwrap_or_else(|| body.kind.clone()),
        kind: body.kind,
        settings: body.settings.unwrap_or_else(|| json!({})),
    };
    st.cfg.write().await.widgets.push(w.clone());
    st.save().await;
    Ok(Json(w))
}

async fn widget_get(State(st): St, Path(id): Path<String>) -> Result<Json<Widget>, StatusCode> {
    st.cfg.read().await.widgets.iter().find(|w| w.id == id).cloned().map(Json).ok_or(StatusCode::NOT_FOUND)
}

async fn widget_update(State(st): St, Path(id): Path<String>, Json(body): Json<Value>) -> StatusCode {
    {
        let mut cfg = st.cfg.write().await;
        let Some(w) = cfg.widgets.iter_mut().find(|w| w.id == id) else { return StatusCode::NOT_FOUND };
        if let Some(name) = body.get("name").and_then(Value::as_str) {
            w.name = name.to_string();
        }
        if let Some(settings) = body.get("settings") {
            w.settings = settings.clone();
        }
    }
    let saved = st.save().await;
    st.broadcast(json!({ "type": "config", "id": id }));
    if saved { StatusCode::NO_CONTENT } else { StatusCode::INTERNAL_SERVER_ERROR }
}

async fn widget_delete(State(st): St, Path(id): Path<String>) -> StatusCode {
    let widgets = {
        let mut cfg = st.cfg.write().await;
        cfg.widgets.retain(|w| w.id != id);
        cfg.widgets.clone()
    };
    st.save().await;
    let mut real = st.store.write().await;
    real.prune(&widgets);
    real.changed = true;
    drop(real);
    st.preview.write().await.prune(&widgets);
    StatusCode::NO_CONTENT
}

/// Écrit le widget (réglages + médias utilisés, en base64) dans Téléchargements\Relais.
async fn widget_export(State(st): St, Path(id): Path<String>, Json(body): Json<Value>) -> Result<Json<Value>, StatusCode> {
    use tauri::Manager;
    let w = st.cfg.read().await.widgets.iter().find(|w| w.id == id).cloned().ok_or(StatusCode::NOT_FOUND)?;
    let dir = st.app.path().download_dir().map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?.join("Relais");
    tokio::fs::create_dir_all(&dir).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    let base = clean_name(&w.name).unwrap_or_else(|| "widget".into());
    let path = dir.join(format!("{base}.relais.json"));
    let data = json!({ "relais": 1, "widget": { "kind": w.kind, "name": w.name, "settings": w.settings }, "media": body.get("media").cloned().unwrap_or(json!({})) });
    tokio::fs::write(&path, serde_json::to_vec_pretty(&data).unwrap_or_default()).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    let _ = std::process::Command::new("explorer").arg(format!("/select,{}", path.display())).spawn();
    Ok(Json(json!({ "path": path })))
}

async fn open_data(State(st): St) -> StatusCode {
    let dir = st.media_dir.parent().map(|p| p.to_path_buf()).unwrap_or_else(|| st.media_dir.clone());
    let _ = std::process::Command::new("explorer").arg(dir).spawn();
    StatusCode::NO_CONTENT
}

#[derive(Deserialize)]
struct StateQuery {
    preview: Option<u8>,
}

async fn state_get(State(st): St, axum::extract::Query(q): axum::extract::Query<StateQuery>) -> Json<Value> {
    if q.preview.unwrap_or(0) == 1 {
        Json(st.preview.read().await.to_json())
    } else {
        Json(st.store.read().await.to_json())
    }
}

async fn preview_reset(State(st): St) -> StatusCode {
    let real = st.store.read().await.clone();
    *st.preview.write().await = real;
    st.broadcast_states().await;
    StatusCode::NO_CONTENT
}

/// Contrôles manuels (compteur +1, minuteur, objectif, nouvelle session…) : agissent sur l'état réel.
async fn control(State(st): St, Json(mut ev): Json<Value>) -> StatusCode {
    if let Some(o) = ev.as_object_mut() {
        o.entry("id").or_insert_with(|| Value::String(new_id()));
    }
    st.ingest(ev, false).await;
    StatusCode::NO_CONTENT
}

/// Envoie un faux événement aux widgets (bouton « Tester ») : il n'affecte que l'état d'aperçu.
async fn test_event(State(st): St, Json(mut ev): Json<Value>) -> StatusCode {
    if let Some(o) = ev.as_object_mut() {
        o.entry("id").or_insert_with(|| Value::String(new_id()));
        o.insert("test".into(), Value::Bool(true));
    }
    st.ingest(ev, true).await;
    StatusCode::NO_CONTENT
}

fn clean_name(name: &str) -> Option<String> {
    let n: String = name
        .chars()
        .map(|c| if c.is_alphanumeric() || matches!(c, '.' | '-' | '_') { c } else { '_' })
        .collect();
    (!n.is_empty() && !n.starts_with('.') && n.len() <= 120).then_some(n)
}

/// Nom de fichier dans une adresse : un fichier déposé à la main dans le dossier peut contenir des espaces, des #…
fn url_name(name: &str) -> String {
    name.chars()
        .map(|c| if c.is_ascii() && !c.is_ascii_alphanumeric() && !matches!(c, '.' | '-' | '_') { format!("%{:02X}", c as u32) } else { c.to_string() })
        .collect()
}

async fn media_list(State(st): St) -> Json<Vec<Value>> {
    let mut out = Vec::new();
    if let Ok(mut dir) = tokio::fs::read_dir(&st.media_dir).await {
        while let Ok(Some(e)) = dir.next_entry().await {
            let Ok(meta) = e.metadata().await else { continue };
            if !meta.is_file() {
                continue;
            }
            let name = e.file_name().to_string_lossy().to_string();
            out.push(json!({ "name": name, "url": format!("/media/{}", url_name(&name)), "size": meta.len() }));
        }
    }
    out.sort_by(|a, b| a["name"].as_str().cmp(&b["name"].as_str()));
    Json(out)
}

/// Nom libre dans la médiathèque (ajoute -1, -2… en cas de doublon).
fn unique_name(dir: &std::path::Path, name: &str) -> String {
    let (stem, ext) = match name.rsplit_once('.') {
        Some((s, e)) => (s.to_string(), format!(".{e}")),
        None => (name.to_string(), String::new()),
    };
    let mut final_name = name.to_string();
    let mut i = 1;
    while dir.join(&final_name).exists() {
        final_name = format!("{stem}-{i}{ext}");
        i += 1;
    }
    final_name
}

async fn media_upload(State(st): St, Path(name): Path<String>, body: Bytes) -> Result<Json<Value>, StatusCode> {
    let name = clean_name(&name).ok_or(StatusCode::BAD_REQUEST)?;
    let final_name = unique_name(&st.media_dir, &name);
    tokio::fs::write(st.media_dir.join(&final_name), &body).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    Ok(Json(json!({ "name": final_name, "url": format!("/media/{final_name}") })))
}

async fn media_delete(State(st): St, Path(name): Path<String>) -> StatusCode {
    // Un nom simple, jamais un chemin.
    if name.is_empty() || name.starts_with('.') || name.contains(['/', '\\', ':']) {
        return StatusCode::BAD_REQUEST;
    }
    match tokio::fs::remove_file(st.media_dir.join(name)).await {
        Ok(()) => StatusCode::NO_CONTENT,
        Err(_) => StatusCode::NOT_FOUND,
    }
}

async fn autostart_get(State(st): St) -> Json<Value> {
    let enabled = st.app.autolaunch().is_enabled().unwrap_or(false);
    Json(json!({ "enabled": enabled }))
}

async fn autostart_put(State(st): St, Json(body): Json<Value>) -> StatusCode {
    let al = st.app.autolaunch();
    let res = if body.get("enabled").and_then(Value::as_bool).unwrap_or(false) { al.enable() } else { al.disable() };
    if res.is_ok() { StatusCode::NO_CONTENT } else { StatusCode::INTERNAL_SERVER_ERROR }
}

const TEXT_EXT: &[&str] = &["html", "htm", "css", "js", "json", "txt", "md", "ini"];
const MEDIA_EXT: &[&str] = &[
    "png", "jpg", "jpeg", "gif", "webp", "svg", "apng", "avif", "mp3", "ogg", "wav", "m4a", "webm", "mp4",
    "ttf", "otf", "woff", "woff2",
];

/// Décompresse un widget (.zip) : renvoie les fichiers texte et range les médias dans la médiathèque.
fn unzip(bytes: &[u8], media_dir: &std::path::Path) -> Result<Value, String> {
    use std::io::Read;
    let mut ar = zip::ZipArchive::new(std::io::Cursor::new(bytes)).map_err(|_| "Ce fichier n'est pas un .zip valide.".to_string())?;
    let (mut texts, mut media) = (Vec::new(), Vec::new());
    // On compte ce qui est vraiment décompressé : la taille annoncée par l'archive peut mentir.
    const MAX: u64 = 400 * 1024 * 1024;
    let mut left = MAX;
    let too_big = || "Archive trop volumineuse (400 Mo maximum).".to_string();
    for i in 0..ar.len().min(3000) {
        let Ok(mut f) = ar.by_index(i) else { continue };
        if f.is_dir() {
            continue;
        }
        let path = f.name().replace('\\', "/");
        if path.contains("__MACOSX") || path.ends_with(".DS_Store") {
            continue;
        }
        let file = path.rsplit('/').next().unwrap_or(&path).to_string();
        let ext = ext_of(&file);
        if f.size() > left {
            return Err(too_big());
        }
        if TEXT_EXT.contains(&ext.as_str()) && f.size() < 8 * 1024 * 1024 {
            let mut buf = Vec::new();
            f.by_ref().take(left + 1).read_to_end(&mut buf).map_err(|e| e.to_string())?;
            left = left.checked_sub(buf.len() as u64).ok_or_else(too_big)?;
            let text = String::from_utf8_lossy(&buf).trim_start_matches('\u{feff}').to_string();
            texts.push(json!({ "path": path, "text": text }));
        } else if MEDIA_EXT.contains(&ext.as_str()) {
            let Some(clean) = clean_name(&file) else { continue };
            let mut buf = Vec::new();
            f.by_ref().take(left + 1).read_to_end(&mut buf).map_err(|e| e.to_string())?;
            left = left.checked_sub(buf.len() as u64).ok_or_else(too_big)?;
            let name = unique_name(media_dir, &clean);
            std::fs::write(media_dir.join(&name), &buf).map_err(|e| e.to_string())?;
            media.push(json!({ "path": path, "url": format!("/media/{name}") }));
        }
    }
    Ok(json!({ "texts": texts, "media": media }))
}

async fn import_zip(State(st): St, body: Bytes) -> Response {
    let dir = st.media_dir.clone();
    match tokio::task::spawn_blocking(move || unzip(&body, &dir)).await {
        Ok(Ok(v)) => Json(v).into_response(),
        Ok(Err(e)) => (StatusCode::BAD_REQUEST, e).into_response(),
        Err(_) => StatusCode::INTERNAL_SERVER_ERROR.into_response(),
    }
}

/// Bouton d'un champ « button » cliqué dans l'éditeur : relayé au widget (listener widget-button).
async fn se_button(State(st): St, Json(b): Json<Value>) -> StatusCode {
    st.broadcast(json!({ "type": "se_button", "id": b.get("id"), "field": b.get("field"), "value": b.get("value") }));
    StatusCode::NO_CONTENT
}
