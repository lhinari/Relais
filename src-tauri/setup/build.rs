fn main() {
    for v in ["RELAIS_PAYLOAD", "RELAIS_VERSION", "RELAIS_NAME", "RELAIS_ID"] {
        println!("cargo:rerun-if-env-changed={v}");
    }
    #[cfg(feature = "installer")]
    {
        let version = std::env::var("RELAIS_VERSION").unwrap_or_else(|_| "0.0.0".into());
        let mut r = tauri_winres::WindowsResource::new();
        r.set_icon_with_id("../icons/icon.ico", "32512");
        r.set("ProductName", "Relais").set("FileDescription", "Relais Setup").set("LegalCopyright", "Relais");
        r.set("ProductVersion", &version).set("FileVersion", &version);
        // asInvoker : sans cette ligne, Windows demande les droits admin à tout programme nommé « setup ».
        r.set_manifest(include_str!("setup.manifest"));
        r.compile().expect("ressources Windows");
    }
}
