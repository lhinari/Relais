# Relais

**English** · [Français](README.fr.md)

A local alert and widget manager for Streamer.bot.
Everything runs on your PC: no account, no cloud.

## Installation

Download `Relais_x.y.z_x64-setup.exe` from the [Releases](https://github.com/lhinari/Relais/releases/latest)
and run it. The app is not code-signed, so Windows SmartScreen shows a blue warning: click
**More info**, then **Run anyway**.

### Updates

Since 1.3.0, Relais checks for a new version on launch. A "Relais x.y.z available" banner then appears at the
bottom of the sidebar: one click downloads the update, installs it and restarts Relais, without uninstalling
anything. You can also check in **Settings → Updates**.

Versions 1.2.0 and older don't have this feature: install 1.3.0 or later once by hand.
If the installer offers to uninstall the old version, choose "Do not uninstall".

## Quick start

1. In Streamer.bot: **Servers/Clients → WebSocket Server**, tick **Auto Start**, then click **Start Server**
   (address 127.0.0.1, port 8080 by default).
2. In Relais, the light at the bottom left turns green.
3. Create a widget, set it up, then click **Copy URL**.
4. In OBS or Meld, add a **browser source** with that URL, at any size you like.
   For alert sounds in OBS, tick "Control audio via OBS".

Closing the window minimizes Relais to the notification area: widgets keep working.
To quit, right-click the icon, then **Quit**.

The interface is available in English and French. By default it follows the Windows language; you can change it
in **Settings → Language**.

## Widgets

| Widget | What it does |
|---|---|
| Alerts | Follow, sub, resub, gift sub, gift bomb, bits, raid, channel points. Queue, image/GIF/WebM, sound, tiered variants, 9 animations. |
| Chat | Badges, emotes, backgrounds, filters (commands, bots, shared chat), removal of moderated messages. |
| Goal | Progress bar: follows, subs, bits, raids, points, or a manual value. |
| Recent events | Vertical or horizontal list of the latest events. |
| Label | Latest follow, latest sub, top bits, session totals… |
| Counter | Free counter (deaths, wins…), controlled by hand or from Streamer.bot. |
| Timer | Countdown, with a subathon mode (time added per sub, bits, follow, raid). |
| Custom | Your own HTML/CSS/JS, or an imported StreamElements widget (see below). |

**Donations** (StreamElements, Streamlabs, Ko-fi, TipeeeStream, Fourthwall) received by Streamer.bot are relayed
too: alerts, recent events list, labels.

Every widget has **themes**, **custom CSS**, **export and import**, **duplication**,
and **Ctrl+Z / Ctrl+Y** to undo and redo.

The **Test** buttons only affect the editor preview. They never change the counters, goals or "latest follow"
shown in OBS. Test alerts and chat messages do show in OBS as well, so you can check how they look.

Alert layouts: image above the text, image on the left, text **over** the image (top, center or bottom), or text only. The text can appear after the image and disappear before the end of the alert (Events → Text appears / Text duration).

### Alerts per channel point reward

In **Alerts → Events → Channel points**, "Add a reward" gives a specific reward its own text, image or GIF,
sound, volume and duration. The list suggests rewards already used on your channel.
"Only listed rewards" ignores all the others.

## StreamElements widgets

Custom widgets made for StreamElements work in Relais.
**New widget → StreamElements widget…** (or **Settings → Import a StreamElements widget**), then:

- drop the widget's **.zip**, or choose its files or folder (HTML, CSS, JS, `fields.json`, `data.json`,
  images, sounds, fonts);
- or **paste the code** of the five tabs of the StreamElements editor (HTML, CSS, JS, Fields, Data).

Relais provides the same environment as StreamElements:

- `onWidgetLoad`, `onEventReceived`, `onSessionUpdate`;
- `SE_API`: `store` (kept locally), `counters` (your Counter widgets, by name), `sanitize`, `cheerFilter`,
  `setField`, `getOverlayStatus`, `resumeQueue`;
- jQuery, preloaded like on StreamElements;
- `{{field}}` and `{field}` replaced by the setting value.

The "Fields" become a settings panel; the **Code** tab lets you edit everything.

Limits:

- "week", "month" and "all-time" totals equal the session ones (Relais only knows what it received);
- StreamElements goals (`*-goal`) are 0;
- a widget that loads online resources (Google fonts, libraries…) needs internet;
- StreamElements-only features (bot, store, loyalty points) are not available.

For safety, these widgets are served on `http://localhost:…`: their code cannot access Relais settings
(nor the Streamer.bot password).

## Controlling Relais from Streamer.bot

In an action, add the "Execute C# Code" sub-action:

```csharp
CPH.WebsocketBroadcastJson("{\"kind\":\"follow\",\"user\":\"Lina\"}");                          // alert
CPH.WebsocketBroadcastJson("{\"kind\":\"counter\",\"name\":\"Deaths\",\"delta\":1}");            // counter +1
CPH.WebsocketBroadcastJson("{\"kind\":\"timer\",\"name\":\"Subathon\",\"action\":\"add\",\"seconds\":60}");
CPH.WebsocketBroadcastJson("{\"kind\":\"goal\",\"name\":\"Goal\",\"value\":42}");
CPH.WebsocketBroadcastJson("{\"kind\":\"alert_skip\"}");                                        // skip the alert
```

- `name`: the widget name in Relais, case-insensitive. You can also give its id in `widget`.
- Timer actions: `start`, `pause`, `toggle`, `reset`, `add`, `set`.
- Session controls: `session_reset` (resets totals) and `recent_clear` (clears the history).

## Data

`%APPDATA%\app.relais.overlays\` contains:

- `config.json`: widgets and settings;
- `state.json`: counters, goals, timers and history;
- `media\`: your images, sounds and fonts.

Updates don't touch it.

## Building

You need Rust (rustup), Node.js and the Visual Studio C++ build tools.

```powershell
npm install
npm run dev      # runs the app in development mode
npm run build    # builds the installer into src-tauri/target/release/bundle/nsis/
```

### Publishing a version

1. Bump the version in `package.json`, `src-tauri/tauri.conf.json` and `src-tauri/Cargo.toml`.
2. Run `powershell -ExecutionPolicy Bypass -File scripts\release.ps1 -Notes "What changed"`.

The script builds the installer, signs it for updates, writes `latest.json` and creates the `vX.Y.Z` release
on GitHub (with `gh`). The signing key lives in `%USERPROFILE%\.tauri\relais-updater.key`:
never publish it and keep a backup. Without it, installed copies of Relais can no longer update.

If the build fails with "LNK1104", the project path is too long for Windows.
Move the project to a short folder, or set `CARGO_TARGET_DIR` to a short path.

## Structure

- `src-tauri/src/sb.rs`: Streamer.bot WebSocket client (authentication, subscription, reconnection).
- `src-tauri/src/events.rs`: converts Streamer.bot events into a common format, whatever the platform.
- `src-tauri/src/stats.rs`: persistent state (goals, counters, timers, session, history).
- `src-tauri/src/server.rs`: local server (editor, widgets, media, API, `/ws`).
- `src-tauri/src/update.rs`: automatic updates (GitHub Releases).
- `src-tauri/src/se.rs` and `web/static/se.js`: StreamElements widget compatibility.
- `web/editor/`: editor interface (`i18n.js`: translations).
- `web/widgets/` and `web/static/`: widgets loaded by OBS/Meld (plain JavaScript, no framework).
- `src-tauri/installer/`: installer images (`sidebar.bmp` 164×314, `header.bmp` 150×57).
