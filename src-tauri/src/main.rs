#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    // « Désinstaller » dans Windows ouvre notre fenêtre au lieu de lancer l'app.
    if !relais_setup::uninstall_requested() {
        relais_lib::run()
    }
}
