//! Installateur de Relais : une fenêtre qui lance en silence l'installateur NSIS embarqué.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

static PAYLOAD: &[u8] = include_bytes!(env!("RELAIS_PAYLOAD"));

fn main() {
    relais_setup::install(PAYLOAD, env!("RELAIS_VERSION"));
}
