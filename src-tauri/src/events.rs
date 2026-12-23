//! Normalisation des événements Streamer.bot vers un format commun,
//! indépendant de la plateforme (Twitch aujourd'hui, YouTube/Kick demain).

use crate::state::new_id;
use serde_json::{json, Map, Value};

fn get<'a>(v: &'a Value, path: &str) -> Option<&'a Value> {
    let mut cur = v;
    for k in path.split('.') {
        cur = cur.get(k)?;
    }
    Some(cur)
}

/// Première valeur texte (ou nombre) trouvée parmi plusieurs chemins possibles.
fn s(v: &Value, paths: &[&str]) -> Option<String> {
    for p in paths {
        match get(v, p) {
            Some(Value::String(x)) if !x.is_empty() => return Some(x.clone()),
            Some(Value::Number(n)) => return Some(n.to_string()),
            _ => {}
        }
    }
    None
}

fn n(v: &Value, paths: &[&str]) -> Option<f64> {
    for p in paths {
        if let Some(x) = get(v, p) {
            if let Some(f) = x.as_f64() {
                return Some(f);
            }
            if let Some(f) = x.as_str().and_then(|t| t.trim().parse().ok()) {
                return Some(f);
            }
        }
    }
    None
}

fn b(v: &Value, paths: &[&str]) -> bool {
    paths.iter().any(|p| get(v, p).and_then(Value::as_bool).unwrap_or(false))
}

const USER: &[&str] = &[
    "user.name", "user.display_name", "displayName", "display_name", "user_name", "userName",
    "message.displayName", "user.login", "user_login", "username", "targetUser.name", "targetUser.login",
];

fn tier(data: &Value) -> Option<String> {
    if b(data, &["isPrime"]) {
        return Some("Prime".into());
    }
    let raw = s(data, &["subTier", "tier", "sub_tier", "user.subscriptionTier"])?;
    let low = raw.to_lowercase();
    Some(match low.trim_start_matches("tier").trim() {
        x if x.contains("prime") || x == "0" => "Prime".into(),
        "1000" | "1" => "1".into(),
        "2000" | "2" => "2".into(),
        "3000" | "3" => "3".into(),
        _ => raw,
    })
}

fn alert(platform: &str, kind: &str, data: &Value) -> Value {
    let months = n(data, &["cumulativeMonths", "cumulative_months", "monthsSubscribed", "months", "totalMonths"]);
    let amount = match kind {
        "cheer" => n(data, &["bits", "message.bits", "cheer.bits", "amount"]),
        "raid" => n(data, &["viewers", "viewerCount", "viewer_count"]),
        "giftbomb" => n(data, &["gifts", "total", "count", "amount"]),
        "resub" => months,
        _ => n(data, &["amount"]),
    };
    let user = if kind == "raid" {
        s(data, &["raider.name", "raider.login", "from_broadcaster_user_name", "fromBroadcasterUserName", "user.name", "displayName", "user_name"])
    } else {
        s(data, USER)
    };
    let message = match kind {
        "redeem" => s(data, &["user_input", "userInput", "rawInput", "input"]),
        "follow" | "raid" => None,
        _ => s(data, &["message.message", "text", "message", "userMessage"]),
    };
    let nameless = user.is_none();
    json!({
        "id": new_id(),
        "platform": platform,
        "kind": kind,
        "user": user.unwrap_or_else(crate::config::someone),
        "amount": amount,
        "tier": tier(data),
        "months": months,
        "message": message,
        "recipient": s(data, &["recipientDisplayName", "recipient.name", "recipientUserName", "recipient_user_name", "recipient.display_name"]),
        "reward": s(data, &["reward.title", "rewardTitle", "title", "rewardName"]),
        "anonymous": nameless || b(data, &["anonymous", "isAnonymous", "message.isAnonymous"]),
        // Sub offert faisant partie d'un « gift bomb » : compté via l'événement GiftBomb.
        "fromBomb": kind == "giftsub" && b(data, &["fromCommunitySubGift", "fromGiftBomb", "fromSubBomb", "isFromGiftBomb"]),
        "sbTest": b(data, &["isTest"]),
    })
}

/// Découpe un texte en morceaux texte / emote à partir des positions Twitch.
fn build_parts(text: &str, emotes: &[Value]) -> Vec<Value> {
    let chars: Vec<char> = text.chars().collect();
    let mut list: Vec<(usize, usize, String, String)> = emotes
        .iter()
        .filter_map(|e| {
            let start = n(e, &["startIndex", "start"])? as usize;
            let end = n(e, &["endIndex", "end"])? as usize;
            let url = s(e, &["imageUrl", "image_url", "url"])?;
            let name = s(e, &["name", "text"]).unwrap_or_default();
            (start <= end && end < chars.len()).then_some((start, end, url, name))
        })
        .collect();
    list.sort_by_key(|e| e.0);
    let mut parts = Vec::new();
    let mut pos = 0;
    for (start, end, url, name) in list {
        if start < pos {
            continue;
        }
        if start > pos {
            parts.push(json!({ "t": "text", "v": chars[pos..start].iter().collect::<String>() }));
        }
        parts.push(json!({ "t": "emote", "url": url, "alt": name }));
        pos = end + 1;
    }
    if pos < chars.len() {
        parts.push(json!({ "t": "text", "v": chars[pos..].iter().collect::<String>() }));
    }
    parts
}

fn chat(platform: &str, data: &Value) -> Value {
    let text = s(data, &["text", "message.message", "message"]).unwrap_or_default();
    let parts = match get(data, "parts").and_then(Value::as_array) {
        Some(arr) if !arr.is_empty() => arr
            .iter()
            .map(|p| {
                let kind = s(p, &["type"]).unwrap_or_default().to_lowercase();
                match s(p, &["imageUrl", "image_url", "url"]) {
                    Some(url) if kind != "text" => json!({ "t": "emote", "url": url, "alt": s(p, &["text", "name"]) }),
                    _ => json!({ "t": "text", "v": s(p, &["text"]).unwrap_or_default() }),
                }
            })
            .collect(),
        _ => {
            let emotes = ["emotes", "message.emotes"]
                .iter()
                .find_map(|p| get(data, p).and_then(Value::as_array))
                .cloned()
                .unwrap_or_default();
            build_parts(&text, &emotes)
        }
    };
    let badges: Vec<Value> = ["user.badges", "message.badges", "badges"]
        .iter()
        .find_map(|p| get(data, p).and_then(Value::as_array))
        .map(|arr| {
            arr.iter()
                .filter_map(|b| s(b, &["imageUrl", "image_url", "url"]).map(|u| json!({ "url": u, "name": s(b, &["name"]) })))
                .collect()
        })
        .unwrap_or_default();
    json!({
        "id": new_id(),
        "platform": platform,
        "kind": "chat",
        "msgId": s(data, &["messageId", "message.msgId", "msgId", "id"]),
        "user": s(data, USER).unwrap_or_default(),
        "login": s(data, &["user.login", "message.username", "username", "user_login"]).map(|l| l.to_lowercase()),
        "userId": s(data, &["user.id", "userId", "user_id", "message.userId"]),
        "color": s(data, &["user.color", "message.color", "color"]),
        "badges": badges,
        "parts": parts,
        "text": text,
        "action": b(data, &["isMe", "message.isMe", "isAction", "meta.isMe"]),
        "sharedGuest": b(data, &["isFromSharedChatGuest"]),
    })
}

/// Événements "custom" envoyés depuis Streamer.bot (CPH.WebsocketBroadcastJson).
/// Ex. : {"kind":"follow","user":"Bob"} déclenche une alerte follow.
/// Train de la hype. `amount` = niveau : il sert aux variantes, comme les bits ou les viewers.
fn hype(platform: &str, kind: &str, data: &Value) -> Value {
    let level = n(data, &["level", "currentLevel", "current_level"]);
    // La meilleure contribution du train, sinon la dernière.
    let top = ["top_contributions", "topContributions", "topContributors", "contributors"]
        .iter()
        .find_map(|k| get(data, k).and_then(Value::as_array))
        .and_then(|a| a.iter().max_by(|x, y| n(x, &["total"]).unwrap_or(0.0).total_cmp(&n(y, &["total"]).unwrap_or(0.0))));
    let user = top.and_then(|t| s(t, &["user_name", "userName", "displayName", "name", "user_login"])).or_else(|| {
        s(data, &["last_contribution.user_name", "lastContribution.userName", "last_contribution.user_login"])
    });
    let percent = match (n(data, &["progress"]), n(data, &["goal"])) {
        (Some(p), Some(g)) if g > 0.0 => Some((p / g * 100.0).round().clamp(0.0, 100.0)),
        _ => None,
    };
    json!({
        "id": new_id(), "platform": platform, "kind": kind,
        "user": user, "level": level, "amount": level, "percent": percent,
        "total": n(data, &["total"]),
        "sbTest": b(data, &["isTest"]),
    })
}

fn custom(data: &Value) -> Value {
    let mut obj: Map<String, Value> = match data {
        Value::Object(o) => o.clone(),
        Value::String(t) => match serde_json::from_str::<Value>(t) {
            Ok(Value::Object(o)) => o,
            _ => {
                let mut m = Map::new();
                m.insert("text".into(), Value::String(t.clone()));
                m
            }
        },
        _ => Map::new(),
    };
    // Streamer.bot 1.0 encapsule le contenu dans "data", souvent sous forme de texte JSON.
    if !obj.contains_key("kind") {
        let inner = match obj.get("data") {
            Some(Value::Object(o)) => Some(o.clone()),
            Some(Value::String(t)) => match serde_json::from_str::<Value>(t) {
                Ok(Value::Object(o)) => Some(o),
                _ => None,
            },
            _ => None,
        };
        if let Some(inner) = inner.filter(|o| o.contains_key("kind")) {
            obj = inner;
        }
    }
    obj.entry("id").or_insert_with(|| Value::String(new_id()));
    obj.entry("platform").or_insert_with(|| Value::String("custom".into()));
    obj.entry("kind").or_insert_with(|| Value::String("custom".into()));
    Value::Object(obj)
}

pub fn normalize(source: &str, kind: &str, data: &Value) -> Option<Value> {
    if source == "General" {
        return (kind == "Custom").then(|| custom(data));
    }
    let platform = source.to_lowercase();
    let p = platform.as_str();
    if matches!(
        (source, kind),
        ("StreamElements", "Tip")
            | ("Streamlabs", "Donation")
            | ("Kofi", "Donation" | "Subscription" | "Resubscription")
            | ("TipeeeStream", "Donation")
            | ("Fourthwall", "Donation")
    ) {
        return Some(tip(p, data));
    }
    let ev = match kind {
        "Follow" => alert(p, "follow", data),
        "Sub" => alert(p, "sub", data),
        "ReSub" => alert(p, "resub", data),
        "GiftSub" => alert(p, "giftsub", data),
        "GiftBomb" => alert(p, "giftbomb", data),
        "Cheer" => alert(p, "cheer", data),
        "Raid" => alert(p, "raid", data),
        "RewardRedemption" => alert(p, "redeem", data),
        "HypeTrainStart" => hype(p, "hypestart", data),
        "HypeTrainLevelUp" => hype(p, "hypelevel", data),
        "HypeTrainEnd" => hype(p, "hypeend", data),
        "ChatMessage" | "Message" => chat(p, data),
        "ChatMessageDeleted" => json!({
            "id": new_id(), "platform": p, "kind": "chat_delete",
            "msgId": s(data, &["targetMessageId", "messageId", "msgId", "message_id"]),
        }),
        "UserTimedOut" | "UserBanned" => json!({
            "id": new_id(), "platform": p, "kind": "chat_purge",
            "login": s(data, &["user_login", "target_user_login", "user.login", "userName", "user_name"]).map(|l| l.to_lowercase()),
            "userId": s(data, &["user_id", "target_user_id", "user.id", "userId"]),
        }),
        "StreamOnline" => json!({ "id": new_id(), "platform": p, "kind": "stream_online" }),
        "StreamOffline" => json!({ "id": new_id(), "platform": p, "kind": "stream_offline" }),
        "ChatCleared" => json!({ "id": new_id(), "platform": p, "kind": "chat_clear" }),
        _ => return None,
    };
    Some(ev)
}

/// Dons reçus via StreamElements, Streamlabs, Ko-fi ou TipeeeStream (relayés par Streamer.bot).
fn tip(platform: &str, data: &Value) -> Value {
    json!({
        "id": new_id(),
        "platform": platform,
        "kind": "tip",
        "user": s(data, &[
            "username", "userName", "displayName", "name", "from", "fromName", "from_name", "user.name", "donation.name",
            "data.username", "data.displayName", "data.from_name", "data.supporter.username", "supporter.username",
        ])
            .unwrap_or_else(crate::config::someone),
        "amount": n(data, &[
            "amount", "amount.value", "donation.amount", "data.amount", "data.amount.value",
            "amounts.total.value", "data.amounts.total.value",
        ]),
        "currency": s(data, &[
            "currency", "currencyCode", "amount.currency", "donation.currency", "data.currency", "data.amount.currency",
            "amounts.total.currency", "data.amounts.total.currency",
        ]),
        "message": s(data, &["message", "donation.message", "data.message"]),
        "sbTest": b(data, &["isTest"]),
    })
}

/// Les événements qu'on demande à Streamer.bot (filtrés selon ce qu'il propose).
pub fn wanted() -> Value {
    json!({
        "Twitch": [
            "Follow", "Sub", "ReSub", "GiftSub", "GiftBomb", "Cheer", "Raid", "RewardRedemption",
            "ChatMessage", "ChatMessageDeleted", "UserTimedOut", "UserBanned", "ChatCleared",
            "StreamOnline", "StreamOffline", "HypeTrainStart", "HypeTrainLevelUp", "HypeTrainEnd"
        ],
        "General": ["Custom"],
        "StreamElements": ["Tip"],
        "Streamlabs": ["Donation"],
        "Kofi": ["Donation", "Subscription", "Resubscription"],
        "TipeeeStream": ["Donation"],
        "Fourthwall": ["Donation"]
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn emotes_split() {
        let parts = build_parts("hi Kappa yo", &[json!({"startIndex":3,"endIndex":7,"imageUrl":"u","name":"Kappa"})]);
        assert_eq!(parts.len(), 3);
        assert_eq!(parts[1]["t"], "emote");
        assert_eq!(parts[2]["v"], " yo");
    }

    #[test]
    fn tips() {
        let e = normalize("Kofi", "Donation", &json!({"from":"Ana","amount":"5.00","currency":"EUR","message":"merci"})).unwrap();
        assert_eq!(e["kind"], "tip");
        assert_eq!(e["user"], "Ana");
        assert_eq!(e["amount"], 5.0);
        assert_eq!(e["currency"], "EUR");
        let f = normalize("Fourthwall", "Donation", &json!({"data":{"username":"Bo","message":"gg","amounts":{"total":{"value":10,"currency":"EUR"}}}})).unwrap();
        assert_eq!(f["user"], "Bo");
        assert_eq!(f["amount"], 10.0);
        assert_eq!(f["currency"], "EUR");
    }

    #[test]
    fn hype_train() {
        let d = json!({"level":2,"progress":450,"goal":1800,"total":2050,"isTest":false,
            "top_contributions":[{"user_name":"Ana","type":"bits","total":300},{"user_name":"Bo","type":"subscription","total":1000}],
            "last_contribution":{"user_name":"Ana","total":300}});
        let e = normalize("Twitch", "HypeTrainLevelUp", &d).unwrap();
        assert_eq!((e["kind"].as_str(), e["user"].as_str()), (Some("hypelevel"), Some("Bo")));
        assert_eq!((e["level"].as_f64(), e["amount"].as_f64(), e["percent"].as_f64()), (Some(2.0), Some(2.0), Some(25.0)));
        // Fin : pas de progression, parfois personne.
        let f = normalize("Twitch", "HypeTrainEnd", &json!({"level":3,"total":9000,"top_contributions":[]})).unwrap();
        assert_eq!(f["level"], 3.0);
        assert!(f["user"].is_null() && f["percent"].is_null());
    }

    #[test]
    fn cheer_v02() {
        let d = json!({"message":{"displayName":"Bob","bits":500,"message":"Cheer500 gg"}});
        let e = normalize("Twitch", "Cheer", &d).unwrap();
        assert_eq!(e["user"], "Bob");
        assert_eq!(e["amount"], 500.0);
        assert_eq!(e["message"], "Cheer500 gg");
    }

    #[test]
    fn sb10_payloads() {
        let raid = normalize("Twitch", "Raid", &json!({"raider":{"name":"Rex","login":"rex"},"viewers":30})).unwrap();
        assert_eq!(raid["user"], "Rex");
        assert_eq!(raid["amount"], 30.0);
        let gift = normalize("Twitch", "GiftSub", &json!({"user":{"name":"G"},"recipient":{"name":"R"},"fromCommunitySubGift":true})).unwrap();
        assert_eq!(gift["fromBomb"], true);
        assert_eq!(gift["recipient"], "R");
        let custom = normalize("General", "Custom", &json!({"data":"{\"kind\":\"cheer\",\"user\":\"Z\",\"amount\":5}"})).unwrap();
        assert_eq!(custom["kind"], "cheer");
        let sub = normalize("Twitch", "Sub", &json!({"user":{"name":"S"},"isPrime":true})).unwrap();
        assert_eq!(sub["tier"], "Prime");
        let chat = normalize("Twitch", "ChatMessage", &json!({"user":{"name":"A","login":"a","color":"#f00","badges":[{"name":"vip","imageUrl":"b"}]},"messageId":"m","text":"hi Kappa","parts":[{"type":"text","text":"hi "},{"type":"emote","text":"Kappa","imageUrl":"e"}]})).unwrap();
        assert_eq!(chat["parts"][1]["url"], "e");
        assert_eq!(chat["badges"][0]["url"], "b");
        assert_eq!(chat["msgId"], "m");
    }

    #[test]
    fn custom_string() {
        let e = normalize("General", "Custom", &json!("{\"kind\":\"follow\",\"user\":\"Zoe\"}")).unwrap();
        assert_eq!(e["kind"], "follow");
        assert_eq!(e["user"], "Zoe");
    }
}
