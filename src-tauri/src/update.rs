//! Mises à jour automatiques via GitHub Releases (plugin updater de Tauri).
//!
//! Le flux : `check()` interroge `latest.json` sur la dernière release, garde la mise à jour
//! trouvée, et l'éditeur propose « Installer ». `install()` télécharge l'installateur signé,
//! vérifie sa signature puis le lance en mode silencieux : les widgets et réglages
//! (dans %APPDATA%) ne sont pas touchés, et Relais redémarre tout seul.

use crate::state::AppState;
use serde_json::{json, Value};
use std::sync::Arc;
use tauri::Manager;
use tauri_plugin_updater::{Update, UpdaterExt};
use tokio::sync::Mutex;

#[derive(Default)]
pub struct Updates {
    pending: Mutex<Option<Update>>,
    /// Dernier résultat connu (renvoyé sans requête réseau).
    last: Mutex<Value>,
    busy: Mutex<()>,
}

/// Dernière version stable (la release « Latest » de GitHub).
const STABLE: &str = "https://github.com/lhinari/Relais/releases/latest/download/latest.json";
/// Dernière version toutes canaux confondus : fichier remplacé par scripts/release.ps1 à chaque publication.
const BETA: &str = "https://github.com/lhinari/Relais/releases/download/beta-channel/latest.json";

/// Adresses interrogées, dans l'ordre. Sans fichier bêta, on retombe sur la version stable.
fn endpoints(channel: &str) -> &'static [&'static str] {
    if channel == "beta" { &[BETA, STABLE] } else { &[STABLE] }
}

fn updater(st: &AppState, channel: &str) -> tauri_plugin_updater::Result<tauri_plugin_updater::Updater> {
    let mut b = st.app.updater_builder().endpoints(endpoints(channel).iter().filter_map(|u| u.parse().ok()).collect())?;
    // Pour tester sans publier : RELAIS_UPDATE_URL=http://.../latest.json
    if let Ok(url) = std::env::var("RELAIS_UPDATE_URL") {
        if let Ok(u) = url.parse() {
            b = b.endpoints(vec![u])?;
        }
    }
    b.build()
}

/// Interroge GitHub et mémorise le résultat.
pub async fn check(st: &Arc<AppState>) -> Value {
    let current = st.app.package_info().version.to_string();
    let channel = st.cfg.read().await.channel.clone();
    let res = match updater(st, &channel) {
        Ok(u) => u.check().await,
        Err(e) => Err(e),
    };
    let out = match res {
        Ok(Some(up)) => {
            let v = json!({
                "state": "available", "current": current, "version": up.version,
                "notes": up.body.clone().unwrap_or_default(),
            });
            *st.updates.pending.lock().await = Some(up);
            v
        }
        Ok(None) => {
            *st.updates.pending.lock().await = None;
            json!({ "state": "uptodate", "current": current })
        }
        Err(e) => json!({ "state": "error", "current": current, "detail": e.to_string() }),
    };
    *st.updates.last.lock().await = out.clone();
    let _ = st.tx.send(json!({ "type": "update", "update": out }).to_string());
    out
}

pub async fn last(st: &Arc<AppState>) -> Value {
    let v = st.updates.last.lock().await.clone();
    if v.is_null() {
        json!({ "state": "unknown", "current": st.app.package_info().version.to_string() })
    } else {
        v
    }
}

/// Fichier qui retient, le temps d'une mise à jour, si la fenêtre était affichée.
const REOPEN: &str = "reopen";

/// Lu une seule fois au lancement : Some(true) si la fenêtre était affichée avant la mise à jour.
pub fn was_visible(data_dir: &std::path::Path) -> Option<bool> {
    let path = data_dir.join(REOPEN);
    let v = std::fs::read_to_string(&path).ok()?;
    let _ = std::fs::remove_file(path);
    Some(v.trim() == "1")
}

/// Télécharge et installe la mise à jour trouvée. Sous Windows, Relais se ferme
/// pendant l'installation puis se relance.
pub async fn install(st: Arc<AppState>) -> Result<(), String> {
    let _guard = st.updates.busy.try_lock().map_err(|_| "Installation déjà en cours".to_string())?;
    let Some(up) = st.updates.pending.lock().await.clone() else {
        let v = last(&st).await;
        st.broadcast(json!({ "type": "update", "update": v, "failed": true }));
        return Err("Aucune mise à jour à installer".into());
    };
    // L'installation ferme Relais d'un coup : tout doit être enregistré avant.
    st.flush(true).await;
    let reopen = st.cfg_path.with_file_name(REOPEN);
    let visible = st.app.get_webview_window("main").is_some_and(|w| w.is_visible().unwrap_or(false));
    let _ = std::fs::write(&reopen, if visible { "1" } else { "0" });
    let tx = st.tx.clone();
    let mut got: u64 = 0;
    let mut last_pct = u64::MAX;
    let res = up
        .download_and_install(
            |chunk, total| {
                got += chunk as u64;
                let pct = total.map(|t| got * 100 / t.max(1)).unwrap_or(0);
                if pct != last_pct {
                    last_pct = pct;
                    let _ = tx.send(json!({ "type": "update", "update": { "state": "downloading", "pct": pct } }).to_string());
                }
            },
            || {
                let _ = tx.send(json!({ "type": "update", "update": { "state": "installing" } }).to_string());
            },
        )
        .await;
    match res {
        Ok(()) => {
            // Hors Windows (où l'installateur a déjà fermé l'app) : on relance.
            st.app.restart();
        }
        Err(e) => {
            // La mise à jour reste proposée : on peut réessayer.
            let _ = std::fs::remove_file(&reopen);
            let v = last(&st).await;
            st.broadcast(json!({ "type": "update", "update": v, "failed": true }));
            Err(e.to_string())
        }
    }
}


#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn channels() {
        assert_eq!(endpoints("stable"), [STABLE]);
        assert_eq!(endpoints("beta"), [BETA, STABLE]);
        assert_eq!(endpoints(""), [STABLE]);
        for u in endpoints("beta") {
            assert!(u.parse::<tauri::Url>().is_ok());
        }
    }
}
