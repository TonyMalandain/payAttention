# payAttention

A GNOME Shell extension that stays quiet about the meetings that do not matter, and makes the ones that do impossible to miss.

- It reads the calendars already connected to your GNOME desktop (GNOME Online Accounts). There is no login and nothing to set up.
- It judges every meeting as **must-attend** or **ignorable**, and always shows the reason.
- Ignorable meetings make **no noise at all**.
- Must-attend meetings get alerts that escalate until you act: a heads-up, then a nudge, then an insist card, then a **full-screen takeover** on every monitor.
- In-person meetings count down to the time **you must leave**, not to the start time.
- Out of the box, nothing leaves your machine: the rules decide, with no AI and no network call. If you switch on **AI mode** (Settings → Verdicts), each invite is sent to the AI engine you choose, on your computer or in the cloud. Passcodes and dial-in numbers are removed first, on a best-effort basis.

![Takeover](docs/screenshots/step4.png)

## Install

You need GNOME Shell 50 (Wayland or X11) and Node 24 for the build tools.

```sh
npm ci
npm run build
npm run install:local
```

Then **log out and log back in, right after installing**. On Wayland, GNOME loads new extension code only at login, so payAttention does not alert until you do. If an earlier install is running, the install switches it off and removes it, and keeps your settings, saved choices and AI keys. Check that it is running:

```sh
gnome-extensions info payattention@tonymalandain.github.io    # State: ACTIVE
```

The alarm icon in the top bar shows your next must-attend meeting and a countdown.

## Uninstall

```sh
npm run uninstall:local              # stop it, remove it, keep your saved choices
npm run uninstall:local -- --purge   # also erase overrides, travel times, settings, AI answers and AI keys
```

If payAttention is running, it stops at once, and no alert stays on screen. It no longer loads at login. The output lists what was removed and what was kept. Running it again is safe. Run it from a terminal inside your GNOME session: from anywhere else it cannot tell whether payAttention is in use, so it refuses and changes nothing. It never touches your calendars or other extensions.

A plain uninstall keeps your stored AI answers, and any AI engine keys in your keyring, and says so. `--purge` erases both, and only payAttention's own keys: nothing else in your keyring is touched.

If your keyring is locked or cannot be reached, `--purge` still removes the extension, but it erases neither the keys nor your saved settings. It tells you so. Unlock the keyring and run it again to finish.

To reinstall after uninstalling, run `npm run install:local`, then log out and back in, because GNOME loads extension code only at login.

## First five minutes

1. Open the top-bar menu. Each of today's meetings shows its verdict: **Must attend** or ignorable.
2. Open a meeting's row to see **why** it got that verdict, for example "external guests" or "no other guests: personal block".
3. If a verdict is wrong, flip the **Must attend** switch. Use **Apply to whole series** so that every repeat of the meeting follows.
   - Personal tasks that matter but have no guests, such as picking up a child, are silent by default. Mark them once, for the whole series.
4. For in-person meetings, set the travel time once: in the meeting's row in the menu, or with the **Change time** link on its heads-up or nudge card. With a place, it is remembered for that place. With no place, it is remembered for that meeting (every repeat of it).
5. A meeting with no place counts as online. If you will go in person, use **Switch to in person** in its row; it then gets a travel time like any other.

## How it decides

The first rule that matches wins:

| Verdict | When |
|---|---|
| Your choice | You set it in the menu or on an alert |
| Ignorable | Cancelled, you declined, you are not invited, all-day, marked "free", or the title has an ignore word (hold, focus, lunch, block, OOO, …) |
| Must-attend | The title has an important word (interview, client, board, 1:1, …), you organised it with guests, or there are guests from outside your organisation |
| Ignorable | No other guests (a personal block), or more than 15 guests where nobody notices one person missing |
| Must-attend | 1 to 15 guests (ignorable if you answered "maybe") |
| Must-attend | Not enough information to judge. When unsure, it warns you. |

Meeting rooms are not counted as guests. The full rules are in [`docs/prd/meeting-guardian.md`](docs/prd/meeting-guardian.md).

### Online or in person

- A meeting whose location names a place is **in person**, even when it also has a video link. Its alerts count down to the time you must leave, and still offer **Join**.
- A meeting with only a video link, no location, or a location made only of video-call wording ("Zoom", "Join Zoom Meeting", "Teams-Besprechung") is **online**. "Board room + Zoom" names a place, so it is in person.
- You can switch any meeting in its menu row.

## AI mode (optional)

By default the rules above decide. In **Settings → Verdicts** you can let an AI engine decide instead.

Enter the engine's address, and the model if you want to name one. For Ollama on this computer, the address is already filled in (`http://127.0.0.1:11434/v1`); enter a model you have pulled, for example one that `ollama list` shows. For a cloud service, enter its `https://` address, its model and your API key.

For a local engine with one model loaded, you can leave the model empty: payAttention then uses the model the engine lists, so a model you swap on the engine needs nothing here. For a cloud service, enter the model. **Test connection** shows which model was used.

Press **Test connection**. It sends a made-up test meeting, never one of yours, and says Yes, or No with the reason.

The API key is kept in your desktop keyring (Passwords and Keys), one per address, never in the settings. The key field never shows a saved key.

> In AI mode the whole invite is sent to this engine. With a cloud engine it leaves your computer. Passcodes and dial-in numbers are removed first, on a best-effort basis.

The Verdicts page shows whether the address you entered is on this computer or not, and lists every field that is sent.

If the engine cannot be reached, the rules decide, and the menu says "AI unavailable — using rules".

## See what it would decide, from a terminal

To check the verdicts without logging out, run this in a terminal on your desktop:

```sh
gjs -m ~/.local/share/gnome-shell/extensions/payattention@tonymalandain.github.io/preview/main.js
```

From this folder, `npm run preview` does the same.

It lists your meetings from now to about 36 hours ahead, by day: the time, MUST or ignore, online or in person (with the travel time), the title, and the reason. It uses your saved settings, your choices from the menu, your travel times, and your AI engine when AI mode is on. It never shows an alert and never changes anything: not your settings, not your saved AI answers.

- payAttention must be installed; it does not need to be running. The preview runs the installed copy. After `npm run install:local`, it shows the new version's verdicts before you log out.
- In AI mode it asks your engine about every meeting that has no saved answer, and waits up to 5 minutes. A meeting still unanswered then shows the verdict payAttention gives now. The preview does not save the answers, so the extension asks again later: with a cloud engine, those meetings are sent, and paid for, twice.
- Run it on your desktop, not over SSH. Without your desktop session it cannot reach your calendars or your keyring. Times are in the terminal's time zone.
- For scripts, add `--json` for one JSON object (`"v": 1`): `npm run -s preview -- --json`. Exit status: 0 printed, 1 usage or internal error, 2 not installed, 3 no calendar data within 30 seconds.

## The alert ladder

| Step | Online (before start) | In person (before leave-by time) | What you see |
|---|---|---|---|
| Heads-up | 30 min | 10 min | A calm card at the top right. It goes away after 15 s, but stays while its travel choices are open, until another meeting reaches its nudge. |
| Nudge | 10 min | 5 min | An amber card. It stays until you act. |
| Insist | 3 min | 2 min | A red card at the centre of the screen, pulsing, with a sound. |
| Takeover | 1 min, then every minute | at leave-by, then every minute | Full screen on every monitor. It goes away only when you choose an action. |

| Heads-up | Nudge | Insist | Takeover |
|---|---|---|---|
| ![Heads-up](docs/screenshots/step1.png) | ![Nudge](docs/screenshots/step2.png) | ![Insist](docs/screenshots/step3.png) | ![Takeover](docs/screenshots/step4.png) |

The sound at Insist and Takeover is the alert sound you chose in GNOME Settings → Sound → Alert Sound. If that sound file is missing, the standard bell plays. If you chose **None** there, GNOME silences it for payAttention too; the sound switch in payAttention's Settings turns it off on its own.

Actions: **Join** (opens the video link, online meetings only), **I'm on it**, **Snooze**, **Skip this one**, and **Not important** (for this meeting or the whole series). **I'm on it** or **Join** stops all alerts for that meeting. Alerts stop 10 minutes after the start. Alerts appear even in Do Not Disturb.

If the calendar has not updated for 15 minutes, the icon shows a warning. The menu names the calendar that is not updating, so you never mistake a broken calendar for a free afternoon.

All the timings, the default travel time (30 min), your extra important and ignore words, and the sound can be changed in **Settings** (from the menu).

## Limits, on purpose

- It only reads your calendar. It never changes it.
- It cannot tell that you joined a call some other way. Click **I'm on it**.
- Travel time is what you set per place (or per meeting when it has no place), or the default. It does not use live traffic.
- Meetings booked on the web can take about 10 minutes to reach the desktop.
- Nothing shows over the lock screen.

## Documents

| What | Where |
|---|---|
| The problem, the solution, requirements, decisions | [`docs/product/`](docs/product/00-index.md) |
| The spec that was built | [`docs/prd/meeting-guardian.md`](docs/prd/meeting-guardian.md) |
| Architecture and ADRs | [`docs/architecture/`](docs/architecture/00-index.md) |
| Implementation plans | [`docs/plans/`](docs/plans/) |
| Delivery status | [`BACKLOG.md`](BACKLOG.md) |
| How long the build took | [`TIMELINE.md`](TIMELINE.md) |

## Development

Run the checks in this order: `npm run lint`, `npm test`, `npm run build`, `npm run test:helper`, `npm run smoke`. The smoke test checks install and uninstall in a throwaway home, then runs a hidden, headless GNOME Shell with its own test calendar. It never touches your session or your calendars. See [`docs/architecture/testing-and-build.md`](docs/architecture/testing-and-build.md). To preview a checkout's verdicts, install it (`npm run install:local`) and run `npm run preview`: the preview always runs the installed copy.

**Test alert** runs the whole alert ladder in about 30 seconds, without a real meeting. It is a developer tool, so the normal install never offers it. `npm run sample` always offers it, in a separate GNOME Shell window (it needs the `mutter-devkit` package). To use it in your real desktop, run `npm run install:developer`, then log out and back in: the menu offers **Test alert**. To go back, run `npm run install:local`, then log out and back in.

## License

payAttention is licensed under the [Apache License 2.0](LICENSE). Copyright 2026 Tony Malandain; see [`NOTICE`](NOTICE).
The extension contains no third-party code. The development tools and the GNOME libraries it uses are listed, with their licences, in [`THIRD-PARTY.md`](THIRD-PARTY.md).
