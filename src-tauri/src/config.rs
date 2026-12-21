use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::path::Path;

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

impl Config {
    pub fn load(path: &Path) -> Self {
        let Ok(text) = std::fs::read_to_string(path) else { return Self::default() };
        match serde_json::from_str(&text) {
            Ok(c) => c,
            Err(e) => {
                // On garde une copie du fichier illisible plutôt que de l'écraser.
                eprintln!("config illisible ({e}), sauvegardée en config.bak");
                let _ = std::fs::copy(path, path.with_extension("bak"));
                Self::default()
            }
        }
    }

    pub fn save(&self, path: &Path) -> std::io::Result<()> {
        let tmp = path.with_extension("json.tmp");
        std::fs::write(&tmp, serde_json::to_vec_pretty(self)?)?;
        std::fs::rename(tmp, path)
    }
}
