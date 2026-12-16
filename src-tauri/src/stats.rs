//! État persistant des widgets « à mémoire » : derniers événements, totaux de session,
//! objectifs, compteurs et minuteurs (subathon).

use crate::config::Widget;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::collections::{HashMap, VecDeque};

const RECENT_MAX: usize = 50;

#[derive(Serialize, Deserialize, Clone, Default, Debug)]
#[serde(default)]
pub struct Session {
    pub follows: f64,
    pub subs: f64,
    pub gifts: f64,
    pub bits: f64,
    pub raids: f64,
    pub redeems: f64,
    pub newsubs: f64,
    pub resubs: f64,
    pub cheers: f64,
    pub tips: f64,
    pub tipcount: f64,
}

#[derive(Serialize, Deserialize, Clone, Default, Debug)]
#[serde(default, rename_all = "camelCase")]
pub struct Timer {
    pub running: bool,
    /// Heure de fin (ms depuis 1970) quand le minuteur tourne.
    pub ends_at: i64,
    /// Temps restant (ms) quand il est en pause.
    pub remaining: i64,
}

#[derive(Serialize, Deserialize, Clone, Default, Debug)]
#[serde(default, rename_all = "camelCase")]
pub struct Store {
    pub recent: VecDeque<Value>,
    pub latest: HashMap<String, Value>,
    pub top_cheer: Option<Value>,
    pub session: Session,
    pub goals: HashMap<String, f64>,
    pub counters: HashMap<String, f64>,
    pub timers: HashMap<String, Timer>,
    /// Stockage clé/valeur des widgets StreamElements (SE_API.store).
    pub kv: HashMap<String, Value>,
    /// Noms des récompenses de points de chaîne déjà vues (proposées dans l'éditeur).
    pub rewards: Vec<String>,
}

pub fn now_ms() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

fn num(v: &Value, key: &str) -> Option<f64> {
    match v.get(key) {
        Some(Value::Number(n)) => n.as_f64(),
        Some(Value::String(s)) => s.trim().parse().ok(),
        _ => None,
    }
}

fn setting(w: &Widget, key: &str) -> Option<f64> {
    num(&w.settings, key)
}

fn text(v: &Value, key: &str) -> Option<String> {
    match v.get(key) {
        Some(Value::String(s)) if !s.is_empty() => Some(s.clone()),
        Some(Value::Number(n)) => Some(n.to_string()),
        _ => None,
    }
}

/// Trouve le widget visé par un événement de contrôle (par id ou par nom).
/// S'il n'y a qu'un seul widget de ce type, il est choisi par défaut.
fn target<'a>(widgets: &'a [Widget], ev: &Value, kind: &str) -> Option<&'a Widget> {
    let of_kind: Vec<&Widget> = widgets.iter().filter(|w| w.kind == kind).collect();
    match text(ev, "widget").or_else(|| text(ev, "name")) {
        Some(key) => {
            let low = key.to_lowercase();
            of_kind.into_iter().find(|w| w.id == key || w.name.to_lowercase() == low)
        }
        None if of_kind.len() == 1 => Some(of_kind[0]),
        None => None,
    }
}

impl Store {
    pub fn load(path: &std::path::Path) -> Self {
        std::fs::read_to_string(path)
            .ok()
            .and_then(|t| serde_json::from_str(&t).ok())
            .unwrap_or_default()
    }

    pub fn save(&self, path: &std::path::Path) {
        let tmp = path.with_extension("json.tmp");
        if let Ok(bytes) = serde_json::to_vec(self) {
            if std::fs::write(&tmp, bytes).is_ok() {
                let _ = std::fs::rename(tmp, path);
            }
        }
    }

    fn timer(&mut self, w: &Widget) -> &mut Timer {
        let minutes = setting(w, "minutes").unwrap_or(10.0);
        self.timers.entry(w.id.clone()).or_insert_with(|| Timer {
            running: false,
            ends_at: 0,
            remaining: (minutes * 60_000.0) as i64,
        })
    }

    fn timer_add(&mut self, w: &Widget, ms: i64) {
        let t = self.timer(w);
        if t.running {
            t.ends_at += ms;
        } else {
            t.remaining = (t.remaining + ms).max(0);
        }
    }

    /// Applique un événement. Renvoie true si l'état a changé.
    pub fn apply(&mut self, ev: &Value, widgets: &[Widget]) -> bool {
        let kind = ev.get("kind").and_then(Value::as_str).unwrap_or_default();
        let amount = num(ev, "amount").unwrap_or(0.0);
        match kind {
            "follow" | "sub" | "resub" | "giftsub" | "giftbomb" | "cheer" | "raid" | "redeem" | "tip" => {
                // Les subs d'un « gift bomb » sont déjà comptés par l'événement GiftBomb.
                if ev.get("fromBomb").and_then(Value::as_bool).unwrap_or(false) {
                    return false;
                }
                if kind == "redeem" {
                    if let Some(r) = text(ev, "reward") {
                        if !self.rewards.contains(&r) {
                            self.rewards.push(r);
                            if self.rewards.len() > 300 {
                                self.rewards.remove(0);
                            }
                        }
                    }
                }
                self.recent.push_front(ev.clone());
                self.recent.truncate(RECENT_MAX);
                self.latest.insert(kind.to_string(), ev.clone());
                if matches!(kind, "sub" | "resub" | "giftsub" | "giftbomb") {
                    self.latest.insert("anysub".into(), ev.clone());
                }
                let subs = match kind {
                    "sub" | "resub" | "giftsub" => 1.0,
                    "giftbomb" => amount.max(1.0),
                    _ => 0.0,
                };
                let s = &mut self.session;
                match kind {
                    "follow" => s.follows += 1.0,
                    "cheer" => {
                        s.bits += amount;
                        s.cheers += 1.0;
                    }
                    "tip" => {
                        s.tips += amount;
                        s.tipcount += 1.0;
                    }
                    "sub" => s.newsubs += 1.0,
                    "resub" => s.resubs += 1.0,
                    "raid" => s.raids += 1.0,
                    "redeem" => s.redeems += 1.0,
                    "giftsub" => s.gifts += 1.0,
                    "giftbomb" => s.gifts += amount,
                    _ => {}
                }
                s.subs += subs;
                if kind == "cheer" {
                    let best = self.top_cheer.as_ref().and_then(|t| num(t, "amount")).unwrap_or(0.0);
                    if amount > best {
                        self.top_cheer = Some(ev.clone());
                    }
                }
                for w in widgets {
                    match w.kind.as_str() {
                        "goal" => {
                            let source = w.settings.get("source").and_then(Value::as_str).unwrap_or("follows");
                            let inc = match (source, kind) {
                                ("follows", "follow") => 1.0,
                                ("subs", _) => subs,
                                ("bits", "cheer") => amount,
                                ("raids", "raid") => 1.0,
                                ("redeems", "redeem") => 1.0,
                                _ => 0.0,
                            };
                            if inc > 0.0 {
                                *self.goals.entry(w.id.clone()).or_default() += inc;
                            }
                        }
                        "timer" if w.settings.get("subathon").and_then(Value::as_bool).unwrap_or(false) => {
                            let secs = match kind {
                                "follow" => setting(w, "perFollow").unwrap_or(0.0),
                                "cheer" => setting(w, "perBits").unwrap_or(0.0) * amount / 100.0,
                                "raid" => setting(w, "perRaid").unwrap_or(0.0),
                                _ => setting(w, "perSub").unwrap_or(0.0) * subs,
                            };
                            let running = self.timers.get(&w.id).is_some_and(|t| t.running);
                            if secs > 0.0 && running {
                                self.timer_add(w, (secs * 1000.0) as i64);
                            }
                        }
                        _ => {}
                    }
                }
                true
            }
            // ----- Contrôles (depuis Relais ou depuis une action Streamer.bot) -----
            "counter" => {
                let Some(w) = target(widgets, ev, "counter") else { return false };
                let c = self.counters.entry(w.id.clone()).or_default();
                match num(ev, "value") {
                    Some(v) => *c = v,
                    None => *c += num(ev, "delta").unwrap_or(1.0),
                }
                true
            }
            "goal" => {
                let Some(w) = target(widgets, ev, "goal") else { return false };
                let g = self.goals.entry(w.id.clone()).or_default();
                match num(ev, "value") {
                    Some(v) => *g = v,
                    None => *g += num(ev, "delta").unwrap_or(1.0),
                }
                *g = g.max(0.0);
                true
            }
            "timer" => {
                let Some(w) = target(widgets, ev, "timer") else { return false };
                let now = now_ms();
                let minutes = setting(w, "minutes").unwrap_or(10.0);
                let action = text(ev, "action").unwrap_or_else(|| "toggle".into());
                let secs = num(ev, "seconds").unwrap_or(0.0);
                let t = self.timer(w);
                match action.as_str() {
                    "start" | "toggle" if !t.running => {
                        t.ends_at = now + t.remaining;
                        t.running = true;
                    }
                    "pause" | "toggle" if t.running => {
                        t.remaining = (t.ends_at - now).max(0);
                        t.running = false;
                    }
                    "reset" => {
                        t.running = false;
                        t.remaining = (minutes * 60_000.0) as i64;
                    }
                    "add" => self.timer_add(w, (secs * 1000.0) as i64),
                    "set" => {
                        let ms = (secs * 1000.0) as i64;
                        if t.running { t.ends_at = now + ms } else { t.remaining = ms }
                    }
                    _ => return false,
                }
                true
            }
            "session_reset" => {
                self.session = Session::default();
                self.top_cheer = None;
                true
            }
            "recent_clear" => {
                self.recent.clear();
                self.latest.clear();
                true
            }
            _ => false,
        }
    }

    /// Retire ce qui appartient à des widgets supprimés.
    pub fn prune(&mut self, widgets: &[Widget]) {
        let ids: std::collections::HashSet<&str> = widgets.iter().map(|w| w.id.as_str()).collect();
        self.goals.retain(|k, _| ids.contains(k.as_str()));
        self.counters.retain(|k, _| ids.contains(k.as_str()));
        self.timers.retain(|k, _| ids.contains(k.as_str()));
    }

    pub fn to_json(&self) -> Value {
        let mut v = serde_json::to_value(self).unwrap_or_else(|_| json!({}));
        v["now"] = json!(now_ms());
        v
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn w(kind: &str, id: &str, settings: Value) -> Widget {
        Widget { id: id.into(), kind: kind.into(), name: id.into(), settings }
    }

    #[test]
    fn goals_and_bombs() {
        let ws = vec![w("goal", "g", json!({"source":"subs"})), w("goal", "b", json!({"source":"bits"}))];
        let mut s = Store::default();
        s.apply(&json!({"kind":"giftbomb","amount":5.0,"user":"A"}), &ws);
        for _ in 0..5 {
            s.apply(&json!({"kind":"giftsub","fromBomb":true}), &ws);
        }
        s.apply(&json!({"kind":"cheer","amount":300.0,"user":"C"}), &ws);
        assert_eq!(s.goals["g"], 5.0);
        assert_eq!(s.goals["b"], 300.0);
        assert_eq!(s.session.subs, 5.0);
        assert_eq!(s.recent.len(), 2);
        assert_eq!(s.top_cheer.as_ref().unwrap()["user"], "C");
    }

    #[test]
    fn timer_subathon() {
        let ws = vec![w("timer", "t", json!({"minutes":1,"subathon":true,"perSub":60}))];
        let mut s = Store::default();
        s.apply(&json!({"kind":"timer","action":"start"}), &ws);
        let end = s.timers["t"].ends_at;
        s.apply(&json!({"kind":"sub","user":"X"}), &ws);
        assert_eq!(s.timers["t"].ends_at, end + 60_000);
        s.apply(&json!({"kind":"timer","action":"pause"}), &ws);
        assert!(!s.timers["t"].running);
        assert!(s.timers["t"].remaining > 110_000);
    }

    #[test]
    fn counter_by_name() {
        let ws = vec![w("counter", "c1", json!({})), w("counter", "c2", json!({}))];
        let mut s = Store::default();
        assert!(!s.apply(&json!({"kind":"counter"}), &ws)); // ambigu
        let mut ws2 = ws.clone();
        ws2[1].name = "Morts".into();
        s.apply(&json!({"kind":"counter","name":"morts","delta":2}), &ws2);
        assert_eq!(s.counters["c2"], 2.0);
    }
}
