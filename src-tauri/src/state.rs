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
    pub flushing: tokio::sync::Mutex<()>,
    pub updates: crate::update::Updates,
}

impl AppState {
    pub fn broadcast(&self, v: Value) {
        let _ = self.tx.send(v.to_string());
    }

    /// Enregistre la config. Renvoie false en cas d'échec (disque plein…).
    pub async fn save(&self) -> bool {
        // Accès exclusif : deux enregistrements en même temps écriraient dans le même fichier.
        let cfg = self.cfg.write().await;
        let res = cfg.save(&self.cfg_path);
        if let Err(e) = &res {
            eprintln!("échec de sauvegarde de la config : {e}");
        }
        res.is_ok()
    }

    /// Enregistre l'état s'il a changé. `chat` : aussi quand seuls des messages sont arrivés.
    pub async fn flush(&self, chat: bool) {
        let _one = self.flushing.lock().await;
        let bytes = {
            let mut s = self.store.write().await;
            if !s.changed && !(chat && s.dirty) {
                return;
            }
            s.changed = false;
            s.dirty = false;
            serde_json::to_vec(&*s)
        };
        let ok = bytes.is_ok_and(|b| crate::config::write_safe(&self.store_path, &b).is_ok());
        if !ok {
            self.store.write().await.changed = true;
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
                real.changed = true;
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
