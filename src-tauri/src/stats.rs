//! État persistant des widgets « à mémoire » : derniers événements, totaux de session,
//! objectifs, compteurs et minuteurs (subathon).

use crate::config::Widget;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::collections::{HashMap, VecDeque};

const RECENT_MAX: usize = 50;
const PEOPLE_MAX: usize = 5000;

/// Ce qu'une personne a fait pendant la session (générique de fin, classements).
#[derive(Serialize, Deserialize, Clone, Default, Debug)]
#[serde(default)]
pub struct Person {
    pub name: String,
    pub color: Option<String>,
    /// "broadcaster", "mod", "vip" ou "".
    pub role: String,
    pub messages: f64,
    pub follow: bool,
    pub sub: bool,
    pub gifts: f64,
    pub bits: f64,
    pub tips: f64,
    pub raid: f64,
}

#[derive(Serialize, Deserialize, Clone, Default, Debug)]
#[serde(default)]
pub struct Entry {
    pub name: String,
    pub color: Option<String>,
}

#[derive(Serialize, Deserialize, Clone, Default, Debug)]
#[serde(default)]
pub struct Giveaway {
    pub open: bool,
    pub entries: Vec<Entry>,
    pub winner: Option<Entry>,
    pub winners: Vec<String>,
    /// Augmente à chaque tirage : les widgets lancent l'animation quand il change.
    pub seq: u64,
}

#[derive(Serialize, Deserialize, Clone, Default, Debug)]
#[serde(default, rename_all = "camelCase")]
pub struct Poll {
    pub open: bool,
    /// Fin du vote (ms depuis 1970), 0 = sans limite.
    pub ends_at: i64,
    pub votes: HashMap<String, usize>,
}

#[derive(Serialize, Deserialize, Clone, Default, Debug)]
#[serde(default)]
pub struct Wheel {
    pub index: usize,
    pub seq: u64,
    pub user: String,
}

#[derive(Serialize, Deserialize, Clone, Default, Debug)]
#[serde(default)]
pub struct Boss {
    pub hp: f64,
    pub max: f64,
    pub level: u32,
    pub hits: u64,
    pub damage: f64,
    pub by: String,
    /// Qui a porté le coup final au boss précédent.
    pub killer: String,
}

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
    pub people: HashMap<String, Person>,
    pub giveaways: HashMap<String, Giveaway>,
    pub polls: HashMap<String, Poll>,
    pub wheels: HashMap<String, Wheel>,
    pub bosses: HashMap<String, Boss>,
    /// Début du live (ms), connu quand Streamer.bot annonce StreamOnline ou à la nouvelle session.
    pub live_since: i64,
    /// Des messages de chat ont changé `people` sans provoquer d'enregistrement.
    #[serde(skip)]
    pub dirty: bool,
    /// Un vrai changement attend d'être enregistré (voir `AppState::flush`).
    #[serde(skip)]
    pub changed: bool,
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

/// Lignes non vides d'un réglage texte (choix d'un sondage, cases d'une roue).
fn lines(w: &Widget, key: &str) -> Vec<String> {
    let raw = w.settings.get(key).and_then(Value::as_str).unwrap_or_default();
    raw.lines().map(str::trim).filter(|l| !l.is_empty()).map(str::to_string).collect()
}

/// Numéro du choix voté : « 2 », « !vote 2 » ou le texte exact du choix.
fn vote_of(text: &str, options: &[String]) -> Option<usize> {
    let t = text.trim().to_lowercase();
    let t = t.strip_prefix("!vote").unwrap_or(&t).trim();
    if let Ok(n) = t.parse::<usize>() {
        return (1..=options.len()).contains(&n).then(|| n - 1);
    }
    options.iter().position(|o| o.to_lowercase() == t)
}

/// Le tirage arrive avec l'événement (`rand`, entre 0 et 1) : l'état réel et l'aperçu
/// obtiennent ainsi le même résultat.
fn draw(ev: &Value, len: usize) -> usize {
    ((num(ev, "rand").unwrap_or(0.0).clamp(0.0, 1.0) * len as f64) as usize).min(len.saturating_sub(1))
}

fn same(a: &str, b: &str) -> bool {
    a.trim().to_lowercase() == b.trim().to_lowercase()
}

impl Boss {
    fn hit(&mut self, w: &Widget, mut dmg: f64, by: &str) {
        let base = setting(w, "hp").unwrap_or(1000.0).max(1.0);
        let growth = 1.0 + setting(w, "growth").unwrap_or(25.0).max(0.0) / 100.0;
        if self.max <= 0.0 {
            *self = Boss { hp: base, max: base, level: 1, ..Default::default() };
        }
        if dmg <= 0.0 {
            return;
        }
        self.hits += 1;
        self.damage = dmg;
        self.by = by.to_string();
        // Un gros coup peut vaincre plusieurs boss d'affilée (borné par sécurité).
        for _ in 0..50 {
            if dmg < self.hp {
                self.hp -= dmg;
                return;
            }
            dmg -= self.hp;
            self.level += 1;
            self.killer = by.to_string();
            self.max = (base * growth.powi(self.level as i32 - 1)).round();
            self.hp = self.max;
        }
    }
}

impl Store {
    pub fn load(path: &std::path::Path) -> Self {
        crate::config::read_json(path).unwrap_or_default()
    }

    fn person(&mut self, ev: &Value) -> Option<&mut Person> {
        let name = text(ev, "user")?;
        let key = name.to_lowercase();
        if self.people.len() >= PEOPLE_MAX && !self.people.contains_key(&key) {
            return None;
        }
        let p = self.people.entry(key).or_default();
        p.name = name;
        if let Some(c) = text(ev, "color") {
            p.color = Some(c);
        }
        self.dirty = true;
        Some(p)
    }

    /// Message de chat : participants de la session, inscriptions aux giveaways et votes.
    /// Renvoie true si un widget doit être rafraîchi.
    fn chat(&mut self, ev: &Value, widgets: &[Widget]) -> bool {
        // Un message venu d'une autre chaîne (chat partagé) ne compte pas.
        if ev.get("sharedGuest").and_then(Value::as_bool).unwrap_or(false) {
            return false;
        }
        let Some(user) = text(ev, "user") else { return false };
        let msg = text(ev, "text").unwrap_or_default();
        let key = text(ev, "login").unwrap_or_else(|| user.clone()).to_lowercase();
        let has = |n: &str| {
            ev.get("badges").and_then(Value::as_array).is_some_and(|b| {
                b.iter().any(|x| x.get("name").and_then(Value::as_str).is_some_and(|s| s.eq_ignore_ascii_case(n)))
            })
        };
        if let Some(p) = self.person(ev) {
            p.messages += 1.0;
            p.role = if has("broadcaster") { "broadcaster" } else if has("moderator") { "mod" } else if has("vip") { "vip" } else { "" }.into();
        }
        let mut changed = false;
        for w in widgets {
            match w.kind.as_str() {
                "giveaway" => {
                    let word = w.settings.get("keyword").and_then(Value::as_str).unwrap_or("!join");
                    let Some(g) = self.giveaways.get_mut(&w.id).filter(|g| g.open) else { continue };
                    let entered = same(msg.split_whitespace().next().unwrap_or_default(), word) || same(&msg, word);
                    if entered && g.entries.len() < PEOPLE_MAX && !g.entries.iter().any(|e| same(&e.name, &user)) {
                        g.entries.push(Entry { name: user.clone(), color: text(ev, "color") });
                        changed = true;
                    }
                }
                "poll" => {
                    let Some(p) = self.polls.get_mut(&w.id).filter(|p| p.open) else { continue };
                    if p.ends_at > 0 && now_ms() > p.ends_at {
                        continue;
                    }
                    if let Some(i) = vote_of(&msg, &lines(w, "options")) {
                        changed |= p.votes.insert(key.clone(), i) != Some(i);
                    }
                }
                _ => {}
            }
        }
        changed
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
            // Déjà arrivé à zéro : le temps ajouté compte à partir de maintenant.
            t.ends_at = t.ends_at.max(now_ms()) + ms;
        } else {
            t.remaining = (t.remaining + ms).max(0);
        }
    }

    /// Applique un événement. Renvoie true si l'état a changé.
    pub fn apply(&mut self, ev: &Value, widgets: &[Widget]) -> bool {
        let kind = ev.get("kind").and_then(Value::as_str).unwrap_or_default();
        let amount = num(ev, "amount").unwrap_or(0.0);
        match kind {
            "chat" => self.chat(ev, widgets),
            "stream_online" => {
                self.live_since = now_ms();
                true
            }
            "stream_offline" => {
                self.live_since = 0;
                true
            }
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
                let anonymous = ev.get("anonymous").and_then(Value::as_bool).unwrap_or(false);
                if let Some(p) = if anonymous { None } else { self.person(ev) } {
                    match kind {
                        "follow" => p.follow = true,
                        "sub" | "resub" => p.sub = true,
                        "giftsub" => p.gifts += 1.0,
                        "giftbomb" => p.gifts += amount.max(1.0),
                        "cheer" => p.bits += amount,
                        "tip" => p.tips += amount,
                        "raid" => p.raid = p.raid.max(amount),
                        _ => {}
                    }
                }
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
                                ("tips", "tip") => amount,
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
                                "tip" => setting(w, "perTip").unwrap_or(0.0) * amount,
                                _ => setting(w, "perSub").unwrap_or(0.0) * subs,
                            };
                            let running = self.timers.get(&w.id).is_some_and(|t| t.running);
                            if secs > 0.0 && running {
                                self.timer_add(w, (secs * 1000.0) as i64);
                            }
                        }
                        "boss" => {
                            let dmg = match kind {
                                "follow" => setting(w, "perFollow").unwrap_or(10.0),
                                "cheer" => setting(w, "perBit").unwrap_or(1.0) * amount,
                                "tip" => setting(w, "perTip").unwrap_or(100.0) * amount,
                                _ => setting(w, "perSub").unwrap_or(250.0) * subs,
                            };
                            if dmg > 0.0 {
                                let by = text(ev, "user").unwrap_or_default();
                                self.bosses.entry(w.id.clone()).or_default().hit(w, dmg, &by);
                            }
                        }
                        "wheel" if kind == "redeem" => {
                            let wanted = w.settings.get("reward").and_then(Value::as_str).unwrap_or_default();
                            if !wanted.trim().is_empty() && same(wanted, &text(ev, "reward").unwrap_or_default()) {
                                self.spin(w, ev);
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
            "giveaway" => {
                let Some(w) = target(widgets, ev, "giveaway") else { return false };
                let g = self.giveaways.entry(w.id.clone()).or_default();
                match text(ev, "action").as_deref().unwrap_or("draw") {
                    "open" => {
                        g.open = true;
                        g.winner = None;
                    }
                    "close" => g.open = false,
                    "draw" => {
                        if g.entries.is_empty() {
                            return false;
                        }
                        // Le gagnant sort de la liste : on peut tirer plusieurs personnes différentes.
                        let e = g.entries.remove(draw(ev, g.entries.len()));
                        g.winners.push(e.name.clone());
                        g.winner = Some(e);
                        g.seq += 1;
                    }
                    "reset" => *g = Giveaway { seq: g.seq, ..Default::default() },
                    _ => return false,
                }
                true
            }
            "poll" => {
                let Some(w) = target(widgets, ev, "poll") else { return false };
                let secs = num(ev, "seconds").or_else(|| setting(w, "seconds")).unwrap_or(0.0);
                let p = self.polls.entry(w.id.clone()).or_default();
                match text(ev, "action").as_deref().unwrap_or("start") {
                    "start" => {
                        *p = Poll { open: true, ends_at: if secs > 0.0 { now_ms() + (secs * 1000.0) as i64 } else { 0 }, votes: HashMap::new() }
                    }
                    "stop" => p.open = false,
                    "reset" => *p = Poll::default(),
                    _ => return false,
                }
                true
            }
            "wheel" => {
                let Some(w) = target(widgets, ev, "wheel") else { return false };
                self.spin(w, ev)
            }
            "boss" => {
                let Some(w) = target(widgets, ev, "boss") else { return false };
                let b = self.bosses.entry(w.id.clone()).or_default();
                if text(ev, "action").as_deref() == Some("reset") {
                    *b = Boss::default();
                }
                let by = text(ev, "user").unwrap_or_default();
                b.hit(w, num(ev, "damage").unwrap_or(0.0), &by);
                true
            }
            "session_reset" => {
                self.people.clear();
                self.live_since = now_ms();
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

    fn spin(&mut self, w: &Widget, ev: &Value) -> bool {
        let n = lines(w, "options").len();
        if n == 0 {
            return false;
        }
        let r = self.wheels.entry(w.id.clone()).or_default();
        r.index = draw(ev, n);
        r.user = text(ev, "user").unwrap_or_default();
        r.seq += 1;
        true
    }

    /// Retire ce qui appartient à des widgets supprimés.
    pub fn prune(&mut self, widgets: &[Widget]) {
        let ids: std::collections::HashSet<&str> = widgets.iter().map(|w| w.id.as_str()).collect();
        self.goals.retain(|k, _| ids.contains(k.as_str()));
        self.counters.retain(|k, _| ids.contains(k.as_str()));
        self.timers.retain(|k, _| ids.contains(k.as_str()));
        self.giveaways.retain(|k, _| ids.contains(k.as_str()));
        self.polls.retain(|k, _| ids.contains(k.as_str()));
        self.wheels.retain(|k, _| ids.contains(k.as_str()));
        self.bosses.retain(|k, _| ids.contains(k.as_str()));
    }

    pub fn to_json(&self) -> Value {
        let mut v = serde_json::to_value(self).unwrap_or_else(|_| json!({}));
        v["now"] = json!(now_ms());
        // Les longues listes ne partent pas avec chaque mise à jour : les participants se
        // demandent à /api/people, et giveaways et sondages n'envoient que l'utile.
        if let Some(o) = v.as_object_mut() {
            o.remove("people");
        }
        for (id, g) in &self.giveaways {
            let recent: Vec<&Entry> = g.entries.iter().rev().take(40).collect();
            v["giveaways"][id.as_str()]["entries"] = json!(recent);
            v["giveaways"][id.as_str()]["count"] = json!(g.entries.len());
        }
        for (id, p) in &self.polls {
            let mut counts = vec![0u32; p.votes.values().max().map_or(0, |m| m + 1)];
            p.votes.values().for_each(|i| counts[*i] += 1);
            v["polls"][id.as_str()]["votes"] = json!(counts);
        }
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
    fn tips_feed_goals_and_timers() {
        let ws = vec![w("goal", "g", json!({"source":"tips"})), w("timer", "t", json!({"minutes":1,"subathon":true,"perTip":10}))];
        let mut s = Store::default();
        s.apply(&json!({"kind":"timer","action":"start"}), &ws);
        // Le minuteur est arrivé à zéro depuis longtemps.
        s.timers.get_mut("t").unwrap().ends_at = now_ms() - 600_000;
        s.apply(&json!({"kind":"tip","amount":4.5,"user":"A"}), &ws);
        assert_eq!(s.goals["g"], 4.5);
        let left = s.timers["t"].ends_at - now_ms();
        assert!((44_000..=45_000).contains(&left), "{left}");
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

    fn say(user: &str, text: &str) -> Value {
        json!({"kind":"chat","user":user,"login":user.to_lowercase(),"text":text})
    }

    #[test]
    fn giveaway_flow() {
        let ws = vec![w("giveaway", "g", json!({"keyword":"!join"}))];
        let mut s = Store::default();
        assert!(!s.apply(&say("Early", "!join"), &ws)); // pas encore ouvert
        s.apply(&json!({"kind":"giveaway","action":"open"}), &ws);
        assert!(s.apply(&say("A", "!join"), &ws));
        assert!(!s.apply(&say("a", "!JOIN"), &ws)); // déjà inscrit
        assert!(s.apply(&say("B", "!join moi"), &ws));
        assert!(!s.apply(&say("C", "salut !join"), &ws));
        assert_eq!(s.to_json()["giveaways"]["g"]["count"], 2);
        s.apply(&json!({"kind":"giveaway","action":"draw","rand":0.99}), &ws);
        assert_eq!(s.giveaways["g"].winner.as_ref().unwrap().name, "B");
        s.apply(&json!({"kind":"giveaway","action":"draw","rand":0.99}), &ws);
        assert_eq!(s.giveaways["g"].winners, ["B", "A"]); // jamais deux fois la même personne
        assert!(!s.apply(&json!({"kind":"giveaway","action":"draw","rand":0.5}), &ws)); // plus personne
    }

    #[test]
    fn poll_votes() {
        let ws = vec![w("poll", "p", json!({"options":"Rouge\nBleu\n","seconds":0}))];
        let mut s = Store::default();
        s.apply(&json!({"kind":"poll","action":"start"}), &ws);
        assert!(s.apply(&say("A", "1"), &ws));
        assert!(s.apply(&say("A", "!vote 2"), &ws)); // change d'avis
        assert!(s.apply(&say("B", "bleu"), &ws));
        assert!(!s.apply(&say("C", "3"), &ws));
        assert_eq!(s.to_json()["polls"]["p"]["votes"], json!([0, 2]));
        s.apply(&json!({"kind":"poll","action":"stop"}), &ws);
        assert!(!s.apply(&say("D", "1"), &ws));
    }

    #[test]
    fn boss_and_wheel() {
        let ws = vec![
            w("boss", "b", json!({"hp":100,"growth":50,"perBit":1})),
            w("wheel", "r", json!({"options":"X\nY\nZ","reward":"Roue"})),
        ];
        let mut s = Store::default();
        s.apply(&json!({"kind":"cheer","amount":60,"user":"A"}), &ws);
        assert_eq!((s.bosses["b"].hp, s.bosses["b"].level), (40.0, 1));
        s.apply(&json!({"kind":"cheer","amount":60,"user":"B"}), &ws);
        assert_eq!((s.bosses["b"].hp, s.bosses["b"].max, s.bosses["b"].level), (130.0, 150.0, 2));
        assert_eq!(s.bosses["b"].killer, "B");
        s.apply(&json!({"kind":"redeem","reward":"roue","user":"C","rand":0.5}), &ws);
        assert_eq!((s.wheels["r"].index, s.wheels["r"].seq), (1, 1));
        s.apply(&json!({"kind":"redeem","reward":"autre","user":"C","rand":0.5}), &ws);
        assert_eq!(s.wheels["r"].seq, 1);
    }

    #[test]
    fn people_of_session() {
        let mut s = Store::default();
        assert!(!s.apply(&say("Lina", "coucou"), &[]));
        assert!(s.dirty);
        s.apply(&json!({"kind":"cheer","amount":50,"user":"lina"}), &[]);
        s.apply(&json!({"kind":"cheer","amount":50,"user":"Anonyme","anonymous":true}), &[]);
        assert_eq!(s.people.len(), 1);
        assert_eq!((s.people["lina"].messages, s.people["lina"].bits), (1.0, 50.0));
        assert!(s.to_json().get("people").is_none());
        s.apply(&json!({"kind":"session_reset"}), &[]);
        assert!(s.people.is_empty());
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
