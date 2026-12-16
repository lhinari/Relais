//! Compatibilité avec les widgets personnalisés StreamElements.
//!
//! Un widget SE = HTML + CSS + JS + Fields (définition des réglages) + Data (valeurs).
//! Relais assemble une page complète : jQuery (fourni par défaut chez SE), l'environnement
//! `/static/se.js` (onWidgetLoad, onEventReceived, SE_API…), puis le code du widget avec
//! les `{{champ}}` / `{champ}` remplacés par leurs valeurs.

use crate::config::Widget;
use serde_json::{json, Map, Value};

/// Lit la définition des champs (texte JSON ou objet).
pub fn fields(settings: &Value) -> Map<String, Value> {
    match settings.get("fields") {
        Some(Value::Object(o)) => o.clone(),
        Some(Value::String(t)) => match serde_json::from_str::<Value>(t) {
            Ok(Value::Object(o)) => o,
            _ => Map::new(),
        },
        _ => Map::new(),
    }
}

/// Valeurs des champs : valeur par défaut des Fields, puis valeurs enregistrées (Data).
pub fn field_data(settings: &Value) -> Map<String, Value> {
    let mut out = Map::new();
    for (k, f) in fields(settings) {
        let v = match f.get("value") {
            Some(v) => v.clone(),
            None if f.get("type").and_then(Value::as_str) == Some("checkbox") => Value::Bool(false),
            None => Value::String(String::new()),
        };
        out.insert(k, v);
    }
    let data = match settings.get("data") {
        Some(Value::Object(o)) => o.clone(),
        Some(Value::String(t)) => match serde_json::from_str::<Value>(t) {
            Ok(Value::Object(o)) => o,
            _ => Map::new(),
        },
        _ => Map::new(),
    };
    for (k, v) in data {
        out.insert(k, v);
    }
    out
}

fn as_text(v: &Value) -> String {
    match v {
        Value::String(s) => s.clone(),
        Value::Null => String::new(),
        Value::Array(a) => a.iter().map(as_text).collect::<Vec<_>>().join(","),
        other => other.to_string(),
    }
}

fn is_ident(c: char) -> bool {
    c.is_ascii_alphanumeric() || c == '_' || c == '-'
}

/// Remplace `{{clé}}` et `{clé}` par la valeur du champ, comme StreamElements.
/// Seules les clés connues sont remplacées : le reste du code est laissé intact.
pub fn substitute(src: &str, data: &Map<String, Value>) -> String {
    let mut out = String::with_capacity(src.len());
    let mut rest = src;
    while let Some(pos) = rest.find('{') {
        out.push_str(&rest[..pos]);
        let tail = &rest[pos..];
        let (open, close) = if tail.starts_with("{{") { ("{{", "}}") } else { ("{", "}") };
        let inner = &tail[open.len()..];
        let trimmed = inner.trim_start();
        let key_len = trimmed.find(|c: char| !is_ident(c)).unwrap_or(trimmed.len());
        let key = &trimmed[..key_len];
        let after = trimmed[key_len..].trim_start();
        if !key.is_empty() && after.starts_with(close) {
            if let Some(v) = data.get(key) {
                out.push_str(&as_text(v));
                let consumed = tail.len() - after.len() + close.len();
                rest = &tail[consumed..];
                continue;
            }
        }
        out.push('{');
        rest = &tail[1..];
    }
    out.push_str(rest);
    out
}

/// Empêche `</script>` de fermer prématurément un script inline.
fn script_safe(s: &str) -> String {
    s.replace("</", "<\\/")
}

pub struct Ctx {
    pub preview: bool,
    pub state: Value,
    pub kv: Value,
    pub counter_names: Value,
    pub channel: Value,
    pub fonts: Vec<String>,
}

pub fn render(w: &Widget, ctx: Ctx) -> String {
    let st = &w.settings;
    let data = field_data(st);
    let get = |k: &str| st.get(k).and_then(Value::as_str).unwrap_or_default();
    let html = substitute(get("html"), &data);
    let css = substitute(get("css"), &data);
    let js = substitute(get("js"), &data);

    // Polices Google choisies dans les champs (chargées en ligne, comme sur StreamElements).
    let mut links = String::new();
    for (k, f) in fields(st) {
        if f.get("type").and_then(Value::as_str) == Some("googleFont") {
            let name = data.get(&k).map(as_text).unwrap_or_default();
            if !name.trim().is_empty() {
                let fam: String = name.trim().replace(' ', "+").chars().filter(|c| c.is_alphanumeric() || *c == '+').collect();
                links.push_str(&format!(
                    "<link rel=\"stylesheet\" href=\"https://fonts.googleapis.com/css?family={fam}:100,200,300,400,500,600,700,800,900\">\n"
                ));
            }
        }
    }
    // Polices importées dans la médiathèque, utilisables par leur nom de fichier.
    let mut faces = String::new();
    for f in &ctx.fonts {
        let fam = f.rsplit_once('.').map(|(s, _)| s).unwrap_or(f);
        faces.push_str(&format!("@font-face{{font-family:'{fam}';src:url('/media/{f}');}}\n"));
    }

    let boot = json!({
        "id": w.id,
        "name": w.name,
        "preview": ctx.preview,
        "fieldData": data,
        "state": ctx.state,
        "kv": ctx.kv,
        "counterNames": ctx.counter_names,
        "channel": ctx.channel,
        "duration": data.get("widgetDuration").map(as_text).and_then(|t| t.trim().parse::<f64>().ok()).unwrap_or(0.0),
    });
    format!(
        "<!doctype html>\n<html><head><meta charset=\"utf-8\">\n<title>{title}</title>\n\
<script src=\"/static/vendor/jquery.min.js\"></script>\n\
<script>window.__RELAIS_SE__ = {boot};</script>\n\
<script src=\"/static/se.js\"></script>\n{links}<style>{faces}</style>\n<style>\n{css}\n</style>\n</head>\n<body>\n{html}\n<script>\n{js}\n</script>\n</body></html>",
        title = w.name.replace('<', "&lt;"),
        boot = script_safe(&boot.to_string()),
        js = js.replace("</script", "<\\/script"),
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn subst() {
        let mut m = Map::new();
        m.insert("color".into(), json!("#fff"));
        m.insert("size".into(), json!(12));
        let out = substitute("a{color:{{color}};font:{size}px} {{ size }} {unknown} function(){return {a:1}}", &m);
        assert_eq!(out, "a{color:#fff;font:12px} 12 {unknown} function(){return {a:1}}");
    }

    #[test]
    fn data_overrides_defaults() {
        let s = json!({
            "fields": "{\"a\":{\"type\":\"text\",\"value\":\"x\"},\"b\":{\"type\":\"checkbox\"}}",
            "data": {"a": "y"}
        });
        let d = field_data(&s);
        assert_eq!(d["a"], "y");
        assert_eq!(d["b"], false);
    }
}
