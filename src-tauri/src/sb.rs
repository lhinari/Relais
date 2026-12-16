//! Client WebSocket vers Streamer.bot : connexion, authentification,
//! abonnement aux événements et reconnexion automatique.

use crate::{events, state::AppState};
use base64::{engine::general_purpose::STANDARD, Engine};
use futures_util::{SinkExt, Stream, StreamExt};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::{sync::Arc, time::Duration};
use tokio_tungstenite::{connect_async, tungstenite::{self, Message}};

const AUTH_FAILED: &str = "auth";

pub async fn run(state: Arc<AppState>) {
    loop {
        let sb = state.cfg.read().await.sb.clone();
        let endpoint = if sb.endpoint.starts_with('/') { sb.endpoint.clone() } else { format!("/{}", sb.endpoint) };
        let url = format!("ws://{}:{}{}", sb.host.trim(), sb.port, endpoint);
        state.set_sb_status("connecting", Some(url.clone()), None).await;

        let wait = match session(&state, &url, &sb.password).await {
            Ok(()) => Duration::from_millis(100), // reconnexion demandée (réglages changés)
            Err(e) if e == AUTH_FAILED => {
                state.set_sb_status("auth_failed", Some("Mot de passe refusé ou manquant".into()), None).await;
                Duration::from_secs(30)
            }
            Err(e) => {
                state.set_sb_status("disconnected", Some(e), None).await;
                Duration::from_secs(3)
            }
        };
        tokio::select! {
            _ = tokio::time::sleep(wait) => {}
            _ = state.sb_reconnect.notified() => {}
        }
    }
}

fn sha_b64(input: &str) -> String {
    STANDARD.encode(Sha256::digest(input.as_bytes()))
}

async fn next_json<S>(rx: &mut S) -> Result<Value, String>
where
    S: Stream<Item = Result<Message, tungstenite::Error>> + Unpin,
{
    loop {
        match tokio::time::timeout(Duration::from_secs(5), rx.next()).await {
            Err(_) => return Err("Streamer.bot ne répond pas".into()),
            Ok(None) => return Err("connexion fermée".into()),
            Ok(Some(Err(e))) => return Err(e.to_string()),
            Ok(Some(Ok(Message::Text(t)))) => {
                if let Ok(v) = serde_json::from_str(t.as_str()) {
                    return Ok(v);
                }
            }
            Ok(Some(Ok(Message::Close(_)))) => return Err("connexion fermée".into()),
            Ok(Some(Ok(_))) => {}
        }
    }
}

async fn wait_for<S>(rx: &mut S, id: &str) -> Result<Value, String>
where
    S: Stream<Item = Result<Message, tungstenite::Error>> + Unpin,
{
    loop {
        let v = next_json(rx).await?;
        if v.get("id").and_then(Value::as_str) == Some(id) {
            return Ok(v);
        }
    }
}

async fn session(state: &Arc<AppState>, url: &str, password: &str) -> Result<(), String> {
    let (ws, _) = tokio::time::timeout(Duration::from_secs(5), connect_async(url))
        .await
        .map_err(|_| "délai de connexion dépassé".to_string())?
        .map_err(|e| format!("Streamer.bot injoignable ({e})"))?;
    let (mut tx, mut rx) = ws.split();
    let send = |v: Value| Message::text(v.to_string());

    // 1. Message de bienvenue (Hello), éventuellement avec défi d'authentification.
    let hello = next_json(&mut rx).await?;
    if let Some(auth) = hello.get("authentication") {
        if password.is_empty() {
            return Err(AUTH_FAILED.into());
        }
        let salt = auth.get("salt").and_then(Value::as_str).unwrap_or_default();
        let challenge = auth.get("challenge").and_then(Value::as_str).unwrap_or_default();
        let secret = sha_b64(&format!("{password}{salt}"));
        let answer = sha_b64(&format!("{secret}{challenge}"));
        tx.send(send(json!({ "request": "Authenticate", "id": "auth", "authentication": answer })))
            .await
            .map_err(|e| e.to_string())?;
        let res = wait_for(&mut rx, "auth").await?;
        if res.get("status").and_then(Value::as_str) != Some("ok") {
            return Err(AUTH_FAILED.into());
        }
    }

    // 2. On ne s'abonne qu'aux événements que cette version de Streamer.bot connaît.
    let mut wanted = events::wanted();
    tx.send(send(json!({ "request": "GetEvents", "id": "events" }))).await.map_err(|e| e.to_string())?;
    if let Ok(res) = wait_for(&mut rx, "events").await {
        if let (Some(avail), Some(w)) = (res.get("events").and_then(Value::as_object), wanted.as_object_mut()) {
            for (src, list) in w.iter_mut() {
                let have: Vec<&str> = avail
                    .get(src)
                    .and_then(Value::as_array)
                    .map(|a| a.iter().filter_map(Value::as_str).collect())
                    .unwrap_or_default();
                if let Some(arr) = list.as_array_mut() {
                    arr.retain(|t| t.as_str().is_some_and(|t| have.contains(&t)));
                }
            }
            w.retain(|_, l| l.as_array().is_some_and(|a| !a.is_empty()));
        }
    }
    tx.send(send(json!({ "request": "Subscribe", "id": "sub", "events": wanted })))
        .await
        .map_err(|e| e.to_string())?;
    let sub = wait_for(&mut rx, "sub").await?;
    if sub.get("status").and_then(Value::as_str) == Some("error") {
        return Err(format!("abonnement refusé : {}", sub.get("error").unwrap_or(&Value::Null)));
    }

    // Nom de la chaîne (utile aux widgets StreamElements : channel.username).
    let mut info = hello.get("info").cloned().unwrap_or_else(|| json!({}));
    if tx.send(send(json!({ "request": "GetBroadcaster", "id": "bc" }))).await.is_ok() {
        if let Ok(res) = tokio::time::timeout(Duration::from_secs(3), wait_for(&mut rx, "bc")).await.unwrap_or(Err(String::new())) {
            let tw = res.get("platforms").and_then(|p| p.get("twitch"));
            // broadcastUser = nom affiché, broadcastUserName = identifiant (login).
            let name = tw.and_then(|t| t.get("broadcastUser").or_else(|| t.get("broadcastUserName"))).cloned();
            let login = tw.and_then(|t| t.get("broadcastUserName").or_else(|| t.get("broadcastUser"))).cloned();
            if let Some(o) = info.as_object_mut() {
                o.insert("broadcaster".into(), name.unwrap_or(Value::Null));
                o.insert("broadcasterLogin".into(), login.unwrap_or(Value::Null));
            }
        }
    }
    state.set_sb_status("connected", None, Some(info)).await;

    // 3. Boucle principale : on relaie chaque événement aux widgets.
    loop {
        tokio::select! {
            msg = rx.next() => match msg {
                Some(Ok(Message::Text(t))) => {
                    let Ok(v) = serde_json::from_str::<Value>(t.as_str()) else { continue };
                    let Some(ev) = v.get("event") else { continue };
                    let source = ev.get("source").and_then(Value::as_str).unwrap_or_default();
                    let kind = ev.get("type").and_then(Value::as_str).unwrap_or_default();
                    let data = v.get("data").unwrap_or(&Value::Null);
                    if let Some(n) = events::normalize(source, kind, data) {
                        // Les déclenchements « Test » de Streamer.bot ne touchent pas l'état réel.
                        let test = n.get("sbTest").and_then(Value::as_bool).unwrap_or(false);
                        state.ingest(n, test).await;
                    }
                }
                Some(Ok(Message::Close(_))) | None => return Err("Streamer.bot a fermé la connexion".into()),
                Some(Err(e)) => return Err(e.to_string()),
                Some(Ok(_)) => {}
            },
            _ = state.sb_reconnect.notified() => return Ok(()),
        }
    }
}
