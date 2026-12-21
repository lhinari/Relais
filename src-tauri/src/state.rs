use crate::{config::Config, stats::Store};
use serde_json::{json, Value};
use std::path::PathBuf;
use std::sync::atomic::{AtomicU64, Ordering};
use tokio::sync::{broadcast, Notify, RwLock};

pub struct AppState {
    pub cfg: RwLock<Config>,
    pub cfg_path: PathBuf,
    pub media_dir: PathBuf,
    pub port: u16,
    pub tx: broadcast::Sender<String>,
    pub sb_status: RwLock<Value>,
    pub sb_reconnect: Notify,
    pub app: tauri::AppHandle,
    /// État réel (vrais événements), affiché dans OBS/Meld.
    pub store: RwLock<Store>,
    /// État d'aperçu : réel + événements de test, utilisé dans l'éditeur.
    pub preview: RwLock<Store>,
    pub store_path: PathBuf,
    pub updates: crate::update::Updates,
}

impl AppState {
    pub fn broadcast(&self, v: Value) {
        let _ = self.tx.send(v.to_string());
    }

    pub async fn save(&self) {
        let cfg = self.cfg.read().await;
        if let Err(e) = cfg.save(&self.cfg_path) {
            eprintln!("échec de sauvegarde de la config : {e}");
        }
    }

    /// Point d'entrée unique de tous les événements (Streamer.bot, tests, contrôles).
    pub async fn ingest(&self, mut ev: Value, test: bool) {
        if let Some(o) = ev.as_object_mut() {
            o.entry("ts").or_insert_with(|| json!(crate::stats::now_ms()));
            // Hasard des tirages (giveaway, roue), toujours choisi ici.
            o.insert("rand".into(), json!(random()));
        }
        let widgets = self.cfg.read().await.widgets.clone();
        if !test {
            let mut real = self.store.write().await;
            if real.apply(&ev, &widgets) {
                real.save(&self.store_path);
                self.broadcast(json!({ "type": "state", "preview": false, "state": real.to_json() }));
            }
        }
        let mut prev = self.preview.write().await;
        if prev.apply(&ev, &widgets) {
            self.broadcast(json!({ "type": "state", "preview": true, "state": prev.to_json() }));
        }
        drop(prev);
        self.broadcast(json!({ "type": "event", "event": ev, "test": test }));
    }

    pub async fn broadcast_states(&self) {
        let real = self.store.read().await.to_json();
        let prev = self.preview.read().await.to_json();
        self.broadcast(json!({ "type": "state", "preview": false, "state": real }));
        self.broadcast(json!({ "type": "state", "preview": true, "state": prev }));
    }

    pub async fn set_sb_status(&self, state: &str, detail: Option<String>, info: Option<Value>) {
        let v = json!({ "state": state, "detail": detail, "info": info });
        *self.sb_status.write().await = v.clone();
        self.broadcast(json!({ "type": "status", "sb": v }));
    }
}

/// Nombre aléatoire entre 0 et 1 (source du système).
fn random() -> f64 {
    let mut b = [0u8; 8];
    if getrandom::fill(&mut b).is_err() {
        return 0.5;
    }
    (u64::from_le_bytes(b) >> 11) as f64 / (1u64 << 53) as f64
}

static COUNTER: AtomicU64 = AtomicU64::new(0);

/// Identifiant court et unique pour les événements et les widgets.
pub fn new_id() -> String {
    let t = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_micros() as u64)
        .unwrap_or(0);
    let c = COUNTER.fetch_add(1, Ordering::Relaxed);
    format!("{:x}{:x}", t, c & 0xfff)
}
