//! Petites opérations Windows : registre, raccourci, réglages de Relais.
use crate::{ID, NAME};
use serde_json::{json, Value};
use std::os::windows::process::CommandExt;
use std::path::{Path, PathBuf};
use std::process::Command;
use winreg::{enums::*, RegKey, RegValue};

const RUN: &str = r"Software\Microsoft\Windows\CurrentVersion\Run";
const APPROVED: &str = r"Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run";
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

pub struct Installed {
    pub version: String,
    pub dir: String,
}

impl Installed {
    pub fn exe(&self) -> PathBuf {
        Path::new(&self.dir).join("relais.exe")
    }
}

/// Relais déjà installé, d'après le registre.
pub fn installed() -> Option<Installed> {
    let k = RegKey::predef(HKEY_CURRENT_USER)
        .open_subkey(format!(r"Software\Microsoft\Windows\CurrentVersion\Uninstall\{NAME}"))
        .ok()?;
    let dir: String = k.get_value("InstallLocation").ok()?;
    let i = Installed { version: k.get_value("DisplayVersion").unwrap_or_default(), dir: dir.trim_matches('"').to_string() };
    i.exe().exists().then_some(i)
}

pub fn default_dir() -> String {
    Path::new(&std::env::var("LOCALAPPDATA").unwrap_or_default()).join(NAME).display().to_string()
}

/// Raccourci dans le vrai dossier Bureau (il peut avoir été déplacé, par OneDrive par exemple).
pub fn desktop_shortcut() -> Option<PathBuf> {
    let k = RegKey::predef(HKEY_CURRENT_USER).open_subkey(r"Software\Microsoft\Windows\CurrentVersion\Explorer\User Shell Folders").ok()?;
    let raw: String = k.get_value("Desktop").ok()?;
    let path = raw.replace("%USERPROFILE%", &std::env::var("USERPROFILE").unwrap_or_default());
    Some(Path::new(&path).join(format!("{NAME}.lnk")))
}

pub fn autostart_enabled() -> bool {
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    let on = hkcu.open_subkey(RUN).and_then(|k| k.get_value::<String, _>(NAME)).is_ok();
    // Un premier octet impair veut dire « désactivé » dans le Gestionnaire des tâches.
    let off = hkcu.open_subkey(APPROVED).and_then(|k| k.get_raw_value(NAME)).is_ok_and(|v| v.bytes.first().is_some_and(|b| b & 1 == 1));
    on && !off
}

pub fn set_autostart(exe: &Path, on: bool) {
    if on == autostart_enabled() {
        return;
    }
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    let Ok((run, _)) = hkcu.create_subkey(RUN) else { return };
    if !on {
        let _ = run.delete_value(NAME);
        return;
    }
    let _ = run.set_value(NAME, &format!("\"{}\" --minimized", exe.display()));
    if let Ok(k) = hkcu.open_subkey_with_flags(APPROVED, KEY_WRITE) {
        let mut bytes = vec![0u8; 12];
        bytes[0] = 2;
        let _ = k.set_raw_value(NAME, &RegValue { bytes: bytes.into(), vtype: REG_BINARY });
    }
}

fn config_path() -> PathBuf {
    Path::new(&std::env::var("APPDATA").unwrap_or_default()).join(ID).join("config.json")
}

/// Langue de Relais si elle est réglée, sinon celle de Windows.
pub fn config_lang() -> &'static str {
    let saved = std::fs::read_to_string(config_path())
        .ok()
        .and_then(|t| serde_json::from_str::<Value>(&t).ok())
        .and_then(|v| v["lang"].as_str().map(str::to_string))
        .unwrap_or_default();
    let lang = if saved.is_empty() { sys_locale::get_locale().unwrap_or_default().to_lowercase() } else { saved };
    if lang.starts_with("fr") {
        "fr"
    } else {
        "en"
    }
}

/// Enregistre la langue choisie sans toucher au reste ; un fichier illisible n'est jamais écrasé.
pub fn save_lang(lang: &str) {
    if lang == config_lang() || !["fr", "en"].contains(&lang) {
        return;
    }
    let path = config_path();
    let mut cfg = match std::fs::read_to_string(&path) {
        Ok(t) => match serde_json::from_str::<Value>(&t) {
            Ok(v) if v.is_object() => v,
            _ => return,
        },
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => json!({}),
        Err(_) => return,
    };
    cfg["lang"] = json!(lang);
    let Ok(text) = serde_json::to_string_pretty(&cfg) else { return };
    if let Some(dir) = path.parent() {
        let _ = std::fs::create_dir_all(dir);
    }
    let tmp = path.with_extension("tmp");
    if std::fs::write(&tmp, text).is_ok() {
        let _ = std::fs::rename(&tmp, &path);
    }
}

pub fn temp_dir(kind: &str) -> PathBuf {
    let d = std::env::temp_dir().join(format!("relais-{kind}-{}", std::process::id()));
    let _ = std::fs::create_dir_all(&d);
    d
}

pub fn run_hidden(cmd: &mut Command) -> Result<(), String> {
    match cmd.creation_flags(CREATE_NO_WINDOW).status() {
        Ok(s) if s.success() => Ok(()),
        Ok(s) => Err(format!("code {}", s.code().unwrap_or(-1))),
        Err(e) => Err(e.to_string()),
    }
}

/// « _?= » (toujours en dernier, sans guillemets) fait attendre la fin de la désinstallation.
pub fn silent_uninstall(exe: &Path, dir: &Path, data: bool) -> Result<(), String> {
    let mut cmd = Command::new(exe);
    cmd.arg("/S");
    if data {
        cmd.arg("/DELETEAPPDATA");
    }
    cmd.raw_arg(format!("_?={}", dir.display())).current_dir(std::env::temp_dir());
    run_hidden(&mut cmd)
}

/// Efface le dossier temporaire une fois ce programme (et son WebView) fermé.
pub fn clean_later(dir: &Path) {
    let name = dir.file_name().unwrap_or_default().to_string_lossy().to_string();
    if !name.starts_with("relais-setup-") && !name.starts_with("relais-uninstall-") {
        return;
    }
    let _ = Command::new("cmd")
        .raw_arg(format!("/d /c ping -n 6 127.0.0.1 >nul & rd /s /q \"{}\"", dir.display()))
        .current_dir(std::env::temp_dir())
        .creation_flags(CREATE_NO_WINDOW)
        .spawn();
}

/// Coins arrondis de Windows 11 pour une fenêtre sans bordure (sans effet sur Windows 10).
pub fn round_corners(win: &tao::window::Window) {
    use tao::platform::windows::WindowExtWindows;
    #[link(name = "dwmapi")]
    extern "system" {
        fn DwmSetWindowAttribute(hwnd: isize, attr: u32, value: *const u32, size: u32) -> i32;
    }
    const DWMWA_WINDOW_CORNER_PREFERENCE: u32 = 33;
    const DWMWCP_ROUND: u32 = 2;
    unsafe { DwmSetWindowAttribute(win.hwnd(), DWMWA_WINDOW_CORNER_PREFERENCE, &DWMWCP_ROUND, 4) };
}
