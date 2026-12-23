<p align="center">
  <img src="src-tauri/icons/128x128@2x.png" width="128" alt="Relais">
</p>

<h1 align="center">Relais</h1>

<p align="center"><b>Alerts, chat and widgets for Streamer.bot: 100% local, in native Rust.</b></p>

<p align="center">
  <a href="https://github.com/lhinari/Relais/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/lhinari/Relais?style=flat&logo=github&label=Stars&color=0a7cff"></a>
  <a href="https://github.com/lhinari/Relais/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/lhinari/Relais/total?style=flat&logo=github&label=Downloads&color=44cc11"></a>
  <a href="https://github.com/lhinari/Relais/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/lhinari/Relais?style=flat&label=Release&color=a84dff"></a>
  <img alt="Windows" src="https://img.shields.io/badge/Windows-10%20%7C%2011-0078d4?style=flat&logo=windows&logoColor=white">
  <img alt="Rust" src="https://img.shields.io/badge/Rust-native-b7410e?style=flat&logo=rust&logoColor=white">
  <img alt="Tauri" src="https://img.shields.io/badge/Tauri-2-24c8db?style=flat&logo=tauri&logoColor=white">
  <img alt="Streamer.bot" src="https://img.shields.io/badge/Streamer.bot-1.0%2B-ff3f8e?style=flat">
</p>

<p align="center">
  <a href="https://github.com/lhinari/Relais/releases/latest"><img alt="Download" src="https://img.shields.io/badge/Download-Relais%20for%20Windows-0a7cff?style=for-the-badge&logo=windows&logoColor=white&labelColor=555"></a>
  <a href="https://streamer.bot"><img alt="Streamer.bot" src="https://img.shields.io/badge/Works%20with-Streamer.bot-a84dff?style=for-the-badge&labelColor=555"></a>
</p>

<p align="center"><b>English</b> · <a href="README.fr.md">Français</a></p>

Relais plugs into the Streamer.bot WebSocket server and turns its events into widgets for OBS and Meld: alerts, chat, goals, chat games, end credits, starting screens, camera frames, and your own code. Pick one from the **library**, choose a style, and it's ready. It also runs **StreamElements custom widgets**, locally. Each widget is a URL you paste into a browser source; its size stays in your streaming software.

Everything runs on your PC: no account, no cloud, nothing that goes down when an online service does. The app is a native Rust (Tauri 2) program that uses about 35 MB of RAM, with a visual editor, a live preview, test buttons for every event, and automatic updates.

<!-- Video: on github.com, edit this file and drag promo/Relais-promo-EN-mobile.mp4 right here. -->

## Screenshots

<table>
  <tr>
    <td width="50%" align="center"><img src="docs/screenshots/library.png" alt="A library of 78 ready-made widgets and 9 matching packs"><br><sub>A library of 78 ready-made widgets and 9 matching packs</sub></td>
    <td width="50%" align="center"><img src="docs/screenshots/themes.png" alt="Twelve styles, one click"><br><sub>Twelve styles, one click</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/screenshots/alerts.png" alt="Alerts: one style per event, live preview"><br><sub>Alerts: one style per event, live preview</sub></td>
    <td width="50%" align="center"><img src="docs/screenshots/games.png" alt="Chat games: boss fight, wheel, polls, giveaways"><br><sub>Chat games: boss fight, wheel, polls, giveaways</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/screenshots/chat.png" alt="Chat with badges and emotes"><br><sub>Chat with badges and emotes</sub></td>
    <td width="50%" align="center"><img src="docs/screenshots/credits.png" alt="End credits that thank everyone who took part"><br><sub>End credits that thank everyone who took part</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/screenshots/streamelements.png" alt="StreamElements widgets, imported locally"><br><sub>StreamElements widgets, imported locally</sub></td>
    <td width="50%" align="center"><img src="docs/screenshots/updates.png" alt="Stable or beta updates, your choice"><br><sub>Stable or beta updates, your choice</sub></td>
  </tr>
</table>

## Installation

Download `Relais_x.y.z_x64-setup.exe` from the [Releases](https://github.com/lhinari/Relais/releases/latest)
and run it. The app is not code-signed, so Windows SmartScreen shows a blue warning: click
**More info**, then **Run anyway**.

The installer then guides you: language, options (desktop shortcut, start with Windows), and you are ready to go.
No administrator rights needed. To remove Relais, use **Installed apps** in Windows Settings: your widgets and
settings are kept unless you choose to delete them.

### Updates

Since 1.3.0, Relais checks for a new version on launch. A "Relais x.y.z available" banner then appears at the
bottom of the sidebar: one click downloads the update, installs it and restarts Relais, without uninstalling
anything. You can also check in **Settings → Updates**.

**Stable or beta.** In **Settings → Updates**, choose the channel: *Stable* for finished versions, *Beta* to get new
features early (with the occasional bug). You can also let Relais install updates by itself when it starts.
If you go back to Stable, you keep the installed beta until the next stable version.

Versions 1.2.0 and older don't have this feature: install 1.3.0 or later once by hand.

## Quick start

1. In Streamer.bot: **Servers/Clients → WebSocket Server**, tick **Auto Start**, then click **Start Server**
   (address 127.0.0.1, port 8080 by default).
2. In Relais, the light at the bottom left turns green.
3. Open the **Library**, add a widget (or a whole matching pack), set it up, then click **Copy URL**.
4. In OBS or Meld, add a **browser source** with that URL, at any size you like.
   For alert sounds in OBS, tick "Control audio via OBS".

Closing the window minimizes Relais to the notification area: widgets keep working.
To quit, right-click the icon, then **Quit**.

The interface is available in English and French. By default it follows the Windows language; you can change it
in **Settings → Language**.

## Widgets

| Widget | What it does |
|---|---|
| Alerts | Follow, sub, resub, gift sub, gift bomb, bits, raid, channel points, Hype Train. Queue, image/GIF/WebM, sound, tiered variants, 9 animations. |
| Chat | Badges, emotes, backgrounds, filters (commands, bots, shared chat), removal of moderated messages. |
| Goal | Progress bar: follows, subs, bits, raids, points, or a manual value. |
| Recent events | Vertical or horizontal list of the latest events. |
| Label | Latest follow, latest sub, top bits, session totals… |
| Counter | Free counter (deaths, wins…), controlled by hand or from Streamer.bot. |
| Timer | Countdown, with a subathon mode (time added per sub, bits, follow, raid). |
| End credits | Raids, new followers, subs, gifts, bits, mods and chatters of the session. |
| Leaderboard | Top chatters, cheerers, gifters or tippers. |
| Giveaway | Entries by chat keyword, animated draw. |
| Poll | Chat votes with 1, 2, 3… No affiliate needed. |
| Wheel | Spun by hand, by a channel point reward or from Streamer.bot. |
| Boss | Chat fights it with follows, subs, bits and tips. It comes back stronger. |
| Emote rain | Chat emotes fall, float, jump or burst on screen. |
| Ticker | Your messages and the latest names scroll by. |
| Clock | Time, date or stream uptime. |
| Socials | Your links, rotating or as a list. |
| Welcome | Greets everyone on their first message. |
| Ambience | Snow, petals, hearts, fireflies… over your scene. |
| Scene | Starting soon, break and ending screens, with a countdown. |
| Camera frame | Animated border that reacts to events. |
| Custom | Your own HTML/CSS/JS, or an imported StreamElements widget (see below). |

**Donations** (StreamElements, Streamlabs, Ko-fi, TipeeeStream, Fourthwall) received by Streamer.bot are relayed
too: alerts, recent events list, labels.

Widgets come in 12 **styles** that match across your whole stream, plus **custom CSS**, **export and import**, **duplication**,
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
**Library → Blank or imported → StreamElements widget…** (or **Settings → Import a StreamElements widget**), then:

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
- Giveaway: `{"kind":"giveaway","name":"…","action":"draw"}` (`open`, `close`, `draw`, `reset`).
- Poll: `{"kind":"poll","name":"…","action":"start"}` (`start`, `stop`, `reset`).
- Wheel: `{"kind":"wheel","name":"…"}`. Boss: `{"kind":"boss","name":"…","damage":50,"user":"Lina"}`.
- Credits: `{"kind":"credits"}` plays them again.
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
npm run build    # builds the installer into dist/ (needs the update signing key)
```

### Publishing a version

1. Bump the version in `package.json`, `src-tauri/tauri.conf.json` and `src-tauri/Cargo.toml`.
2. Run `powershell -ExecutionPolicy Bypass -File scripts\release.ps1 -Notes "What changed"`.

A version such as `2.0.0` goes to the stable channel. A version such as `2.1.0-beta.1` goes to the beta channel only
(GitHub pre-release). Both refresh the `beta-channel` release, which beta users read.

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
- `web/editor/presets.js`: styles, library and packs.
- `web/static/`: widgets loaded by OBS/Meld (plain JavaScript, no framework) and bundled open-source fonts
  (licenses in `web/static/fonts/licenses/`).
- `src-tauri/setup/`: installer and uninstaller windows (`page.html`). They run the NSIS installer silently.
- `src-tauri/installer/`: NSIS installer images and hook, used for updates and as a fallback without WebView2.
