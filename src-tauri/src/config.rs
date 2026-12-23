use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(default)]
pub struct SbConfig {
    pub host: String,
    pub port: u16,
    pub endpoint: String,
    pub password: String,
}

impl Default for SbConfig {
    fn default() -> Self {
        Self { host: "127.0.0.1".into(), port: 8080, endpoint: "/".into(), password: String::new() }
    }
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(default)]
pub struct Widget {
    pub id: String,
    pub kind: String,
    pub name: String,
    pub settings: Value,
}

impl Default for Widget {
    fn default() -> Self {
        Self { id: String::new(), kind: "alerts".into(), name: String::new(), settings: Value::Object(Default::default()) }
    }
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(default)]
pub struct Config {
    pub port: u16,
    pub sb: SbConfig,
    pub widgets: Vec<Widget>,
    /// Langue de l'interface : "" = celle de Windows, sinon "en" ou "fr".
    pub lang: String,
    /// Canal de mise à jour : "stable" ou "beta".
    pub channel: String,
    /// Installer sans demander les mises à jour trouvées au lancement.
    #[serde(rename = "autoUpdate")]
    pub auto_update: bool,
}

impl Default for Config {
    fn default() -> Self {
        Self { port: 7474, sb: SbConfig::default(), widgets: Vec::new(), lang: String::new(), channel: default_channel().into(), auto_update: false }
    }
}

/// Quelqu'un qui installe une bêta à la main reste sur le canal bêta.
pub fn default_channel() -> &'static str {
    if env!("CARGO_PKG_VERSION").contains('-') { "beta" } else { "stable" }
}

/// Langue effective : le choix de l'utilisateur, sinon celle du système (anglais par défaut).
pub fn effective_lang(pref: &str) -> &'static str {
    match pref {
        "fr" => "fr",
        "en" => "en",
        _ => match sys_locale::get_locale() {
            Some(l) if l.to_lowercase().starts_with("fr") => "fr",
            _ => "en",
        },
    }
}

static FRENCH: AtomicBool = AtomicBool::new(false);

/// Retient la langue pour les textes produits par le moteur.
pub fn set_text_lang(lang: &str) {
    FRENCH.store(lang == "fr", Ordering::Relaxed);
}

/// Nom affiché quand Streamer.bot n'en donne pas (don anonyme…).
pub fn someone() -> String {
    if FRENCH.load(Ordering::Relaxed) { "Quelqu'un" } else { "Someone" }.into()
}

/// Copie de secours : le dernier fichier relu sans erreur au lancement.
fn backup_of(path: &Path) -> PathBuf {
    path.with_extension("last.json")
}

/// Lit un fichier JSON. S'il est verrouillé, on insiste ; s'il est abîmé (coupure de courant…),
/// on le met de côté en `.bak` et on reprend la copie de secours.
pub fn read_json<T: serde::de::DeserializeOwned>(path: &Path) -> Option<T> {
    let mut read = std::fs::read(path);
    for _ in 0..20 {
        match &read {
            Err(e) if e.kind() != std::io::ErrorKind::NotFound => {
                std::thread::sleep(std::time::Duration::from_millis(100));
                read = std::fs::read(path);
            }
            _ => break,
        }
    }
    let backup = backup_of(path);
    match read {
        Ok(bytes) => match serde_json::from_slice(&bytes) {
            Ok(v) => {
                let _ = std::fs::write(backup, &bytes);
                return Some(v);
            }
            Err(e) => {
                eprintln!("{} illisible ({e}), mis de côté en .bak", path.display());
                let _ = std::fs::copy(path, path.with_extension("bak"));
            }
        },
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => return None,
        Err(e) => eprintln!("{} : {e}", path.display()),
    }
    serde_json::from_slice(&std::fs::read(backup).ok()?).ok()
}

/// Écrit d'abord un fichier à côté, jusqu'au disque, puis remplace l'ancien : jamais de fichier à moitié écrit.
pub fn write_safe(path: &Path, bytes: &[u8]) -> std::io::Result<()> {
    use std::io::Write;
    let tmp = path.with_extension("json.tmp");
    let mut f = std::fs::File::create(&tmp)?;
    f.write_all(bytes)?;
    f.sync_all()?;
    drop(f);
    std::fs::rename(tmp, path)
}

impl Config {
    pub fn load(path: &Path) -> Self {
        read_json(path).unwrap_or_default()
    }

    /// Les alertes ajoutées depuis (train de la hype) sont en français dans les réglages par défaut :
    /// un widget déjà créé reçoit leurs textes en anglais si c'est la langue de l'interface.
    pub fn translate_new_alerts(&mut self, lang: &str) {
        if lang == "fr" {
            return;
        }
        for w in self.widgets.iter_mut().filter(|w| w.kind == "alerts") {
            let Some(kinds) = w.settings.get_mut("kinds").and_then(Value::as_object_mut) else { continue };
            for (kind, kicker, text) in [
                ("hypestart", "Hype Train", "A Hype Train is starting!"),
                ("hypelevel", "Hype Train", "Hype Train level {level}!"),
                ("hypeend", "Hype Train", "The Hype Train ended at level {level}!"),
            ] {
                kinds.entry(kind).or_insert_with(|| serde_json::json!({ "kicker": kicker, "text": text }));
            }
        }
    }

    pub fn save(&self, path: &Path) -> std::io::Result<()> {
        write_safe(path, &serde_json::to_vec_pretty(self)?)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn new_alerts_in_english() {
        let w = Widget { settings: serde_json::json!({"kinds":{"hypeend":{"text":"mine"}}}), ..Default::default() };
        let mut c = Config { widgets: vec![w], ..Default::default() };
        c.translate_new_alerts("fr");
        assert!(c.widgets[0].settings["kinds"].get("hypestart").is_none());
        c.translate_new_alerts("en");
        assert_eq!(c.widgets[0].settings["kinds"]["hypestart"]["text"], "A Hype Train is starting!");
        assert_eq!(c.widgets[0].settings["kinds"]["hypeend"]["text"], "mine");
    }

    #[test]
    fn damaged_config_comes_back() {
        let dir = std::env::temp_dir().join(format!("relais-test-{}", crate::state::new_id()));
        std::fs::create_dir_all(&dir).unwrap();
        let path = dir.join("config.json");
        assert_eq!(Config::load(&path).widgets.len(), 0);
        let cfg = Config { widgets: vec![Widget { id: "a".into(), ..Default::default() }], ..Default::default() };
        cfg.save(&path).unwrap();
        assert_eq!(Config::load(&path).widgets.len(), 1);
        // Coupure de courant : fichier rempli de zéros.
        std::fs::write(&path, [0u8; 64]).unwrap();
        assert_eq!(Config::load(&path).widgets.len(), 1);
        assert!(dir.join("config.bak").exists());
        let _ = std::fs::remove_dir_all(&dir);
    }
}
