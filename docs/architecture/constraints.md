# Constraints

Numbers every design is measured against, then the rules imposed from outside
(GNOME review guidelines, security). "Measured" means measured on the author's
machine on 2026-09-26; "assumed" means a target nobody has measured yet.

## Platform

| Constraint | Value | Source |
|---|---|---|
| GNOME Shell | 50 only (`"shell-version": ["50"]`) | PRD out-of-scope; measured 50.4 |
| Session | Wayland; no X11 code paths | measured |
| gjs | 1.88 (SpiderMonkey 140), ES modules. **No global `URL` and no `structuredClone`** (`ReferenceError`), so code shared with Node (`core/`) must not use them; a gjs run of core guards this | measured |
| evolution-data-server | 3.60, typelibs `ECal-2.0`, `EDataServer-1.2`, `ICalGLib-3.0` present | measured |
| Other extensions to coexist with | PaperWM, Blur my Shell, Move Clock, system-monitor-next | measured (`gnome-extensions list --enabled`) |

## Safety of the shell process

The shell is the whole desktop on Wayland: if it crashes, the session and every
open window go with it. So:

- **No EDS, ECal, EDataServer, or ICalGLib in the shell process.** Ever (ADR-0001).
- **No synchronous I/O, subprocess, or D-Bus calls in the shell process.**
- **Per-tick work** (`plan` + UI reconcile with an unchanged Plan): under 1 ms for
  500 judged occurrences (assumed; to be measured by a core benchmark test).
- **`judge`** runs only when its inputs change (new snapshot, settings, overrides),
  not per tick. Under 20 ms for 2 000 occurrences (assumed; measured about 7 ms mean on the owner's machine, 2026-09-27). Timed as the best of several runs, not the mean (`testing-and-build.md` Layer 1).
- **A modal grab is never left behind.** Every exit from the takeover releases it.

## Timing

| What | Value | Source |
|---|---|---|
| Controller tick | 1 s | ADR-0002 |
| A step appears after its time | within 1 s while unlocked and awake | follows from the tick |
| After unlock or resume | within 1 s of `enable()` / first tick; helper refresh requested on resume | ADR-0005 |
| Idle threshold for "owner is active" | 60 s | assumed |
| Snapshot range | [now − 1 h, now + 36 h) | covers "next 24 h" (PRD §1), today's menu, and meetings in progress up to the cutoff |
| Re-snapshot after a local EDS change | ≤ 3 s (2 s debounce) | assumed |
| Periodic re-snapshot | every 5 min (slides the range) | assumed |
| Remote sync by EDS | every 30 min by default | measured: 9 of 9 sources |
| Helper asks EDS to sync remote sources | every 10 min, and on resume. The call only schedules the sync (returns in 0–1 ms), so its result is not evidence of a sync | interval assumed; timing measured on 7 CalDAV sources |
| Data considered stale | no accepted snapshot for 15 min (D-010), **or** a remote calendar not online-and-connected for 15 min (D-013); clocks survive lock/unlock. Exact rule: `interfaces.md`, addendum 2026-09-26 | 15 min is product (D-010) |
| Helper restart backoff | 1 s, doubling, capped at 5 min; reset after 10 min of healthy running | assumed |
| Per-source connect timeout in helper | 5 s; a slow source is reported `ok:false`, others still delivered | assumed |
| AI request timeout (in the AI helper) | 90 s for a loopback or private endpoint, 45 s for a public one | assumed; a cold local model on CPU with a whole invite is the slow case |
| AI watchdog in the shell | request timeout + 10 s, then kill and respawn the AI helper | assumed |
| AI answer cap [PG-22] | `max_tokens` 2 000 per chat request, with `reasoning_effort: "low"`; the hint is dropped for a model whose engine refuses it | D-053. Measured by the owner on 2026-12-20 on their engine: a thinking model used 200 to 400+ answer tokens without the hint (5 of 10 asks cut off at 400) and about 100 to 125 with it (10 of 10 answered); 2 000 is the product's ceiling. Not re-measured by the architect |
| AI requests in flight | at most 1, soonest meeting first | local engines serialise anyway; keeps cloud rate limits simple. Nothing waits for the queue. Revisit trigger in ADR-0010 |
| AI retry per occurrence | 1 min, doubling, capped at 30 min; not advanced by an unreachable failure of an ask sent while the engine was already down; advanced by a `lost` that is the occurrence's second or later in a row (`LOST_STREAK_LIMIT` = 2), so one crashing invite never blocks the queue. **[PG-23]** After any `verdict`, each key whose own last ask failed is asked once without waiting for its retry (early re-ask), soonest first; a failure of that ask advances its retry as usual, and the key gets no further early re-ask until its own verdict | assumed; `interfaces.md` §6.5; early re-ask: D-054 |
| AI engine pause | `network`/`timeout`/`tls`/`server`: 30 s, doubling, capped at 90 s, reset by a `verdict` or `bad-reply`/`out-of-tokens` [PG-22] (the engine answered) or an engine change, never by `auth`/`rate-limited`, which set their own pause; `auth`/`config`/`no-key`/`no-model` [PG-22]: 30 min or until an engine setting changes; `rate-limited`: `Retry-After` (≤ 30 min) or 5 min | 90 s cap: D-054 (keeps D-031's answers within 5 min of the engine returning; worst case about 281 s for a local engine, §6.5); `no-model` as a setup failure: D-052; the rest assumed |
| AI recovery after an unreachable engine returns | first ask within 91 s (nothing in flight), within 191 s (a failing ask in flight); first answer within 5 min | D-054 (rule 3, kept from D-031) |
| AI request budget | ≤ 120 asks per rolling hour and ≤ 1 000 per rolling 24 h, per endpoint and Model setting (an empty field is one engine, whatever model the engine lists [PG-22]); in memory. Spends for unreachable and `lost` outcomes are returned, so an outage never lowers it (D-054, kept from D-031). Early re-asks [PG-23] spend and are refused like any other ask. One ask is at most one models request [PG-22] and three chat requests (two one-shot retries), so the engine sees at most four HTTP requests per ask | assumed. AI mode asks about every meeting, and every RSVP re-asks one. The owner's calendar needs about 5–30 an hour at first sight and a handful after that (estimated from 26 occurrences in 7 days, measured) |
| First-sight AI verdicts | rule verdicts stand until answered, then turn into AI verdicts one at a time. A changed invite keeps its previous AI answer while it is re-asked | ADR-0010 |
| An alert waits for the AI | **never**. `plan()` and the tick never call the AI queue or the AI helper and never wait on them. The render reads only the frozen AI state the queue last published (answers, failed keys, early re-ask keys [PG-23], engine down, status), as it reads overrides. The models request [PG-22] is made by the AI helper inside an ask, never by the shell. The one call from the tick is the daily prune, which asks the queue to drop old answers in memory and schedule a coalesced store write; it never talks to the helper and cannot throw into the tick | D-019 / PRD addendum 2026-09-27; `interfaces.md` §6.5 |
| Verdict preview: wait for calendars (PG-8) | first accepted snapshot within 30 s, else exit 3 | assumed; `interfaces.md` §7.3 |
| Verdict preview: wait for the AI (PG-8) | until no eligible meeting is waiting, at most 5 min; then unanswered meetings print their rule verdict; a failed meeting due an early re-ask is still waited for [PG-23] | assumed, matched to the 5-min first-answer target (D-054) |
| Verdict preview: engine load | its own in-memory budget (120/h); with the extension running, an engine may see up to 240 asks/h. Preview answers are never stored, so the extension asks again | ADR-0012 |

## Scale

| What | Value | Source |
|---|---|---|
| Calendar sources | 9 (1 contacts/birthdays, 1 local, 7 CalDAV via GOA) | measured |
| Occurrences, next 7 days | 26, of which 8 have guests, 22 recurring | measured |
| Helper first snapshot, warm EDS | registry 26 ms; all sources, 7 days, ~60 ms | measured |
| Designed for | ≤ 50 sources, ≤ 2 000 occurrences in range | assumed |
| One snapshot line | ≤ 4 MiB; description capped at 32 768 characters | assumed |
| AI invite per request | one invite (D-020); title ≤ 200, calendar name ≤ 80, description ≤ 1 500, place ≤ 200, link ≤ 300, names ≤ 80, emails ≤ 254 characters; ≤ 25 guests listed plus the true total; whole invite ≤ 8 192 bytes (`interfaces.md` §6.2) | caps assumed. Typically 0.5–2 KB (about 150–600 tokens); at most about 2 500 tokens with the system prompt |
| AI reason | ≤ 80 characters after normalisation | interfaces.md §6.8 |
| Owner's machine for local engines | Ryzen 5 7600 (6 cores), 61 GB RAM, RTX 4070 Ti SUPER 16 GB. **On 2026-09-26 the NVIDIA kernel module was not loaded** on kernel 7.2.7 (kmod built only for 7.0.12 and 7.1.10), so local inference would run on the CPU | measured |

## Privacy and security

- **No network from our code, with one exception.** Neither the shell process,
  the calendar helper nor prefs opens a socket. EDS syncs with the owner's own
  providers as it already does (R-3). **The exception is the AI helper**
  (ADR-0010): only in AI mode, only to the configured endpoint, and only one
  bounded invite per request (the models request of an empty Model field,
  PG-22, carries no calendar data), never an override, never a cancelled, declined
  or all-day meeting, and never a conferencing-link query or a text passcode
  (`interfaces.md` §6.1, §6.2; D-022 to D-025). In
  rules mode the AI helper is never spawned, so nothing is sent. Plain `http:`
  is refused for a public host, so an invite never crosses the internet
  unencrypted (`interfaces.md` §6.4).
- **Secrets.** AI keys only in the GNOME keyring (ADR-0009). They are never in
  GSettings, on stdio, in the shell process or in logs. A key goes only over
  `https:` or loopback `http:`, never over `http:` to a private host, and
  only to the endpoint it was saved for (ADR-0009, amended).
- **Model output is untrusted data.** It is validated by core
  (`interfaces.md` §6.8). It can set only the verdict and reason of an
  eligible occurrence, and it is shown as plain text. Each request carries
  one invite, so a hostile invite can influence only its own verdict. No reply is ever run,
  followed or opened.
- **No calendar content in logs.** Titles, people, places, descriptions, links,
  AI invites and AI replies are never logged, by any process. Counts and short error codes only.
- **Untrusted text.** Everything in an event may come from a stranger's invite.
  Render as plain text; never as Pango markup.
- **Links.** "Join" opens only `https:` URLs whose host is on core's conferencing
  allowlist, through the desktop's default handler. Nothing else is ever launched.
- **Read-only calendars.** The helper calls no EDS method that writes.
- **No telemetry.** (Also a review rule.) Sending invites to an engine the
  owner configured is not telemetry: it goes only where the owner pointed it,
  only after they turned it on.
- **Review rule on dependencies:** Python modules and other dependencies "MUST
  require explicit user action", and scripts should be GJS. This is why no LLM
  library ships in the zip (ADR-0007).

## GNOME extension review rules that bind this code

From the GNOME extensions review guidelines (gjs.guide), current for GNOME 45+:

- ES modules only. `extension.js` default-exports a subclass of `Extension`;
  `prefs.js` a subclass of `ExtensionPreferences`.
- **Nothing in the constructor or at module scope** except static data. No
  objects, signals, main-loop sources, or shell changes before `enable()`.
- **`disable()` undoes all of `enable()`:** destroy every actor, disconnect every
  signal, remove every main-loop source (even ones that already returned
  `SOURCE_REMOVE`), pop the modal grab, kill the helper, drop the settings object,
  clear module-scope maps. `disable()` runs on every screen lock (ADR-0005), so a
  leak here is a leak per lock.
- No `ByteArray`, `Lang`, or `Mainloop` imports. Use `TextDecoder`, classes, and
  `GLib.timeout_add*`.
- No Gtk/Gdk/Adw in the shell process; no Clutter/Meta/St/Shell in `prefs.js`.
- Subprocesses: no binaries, no privileged helpers; scripts in GJS (our helper is
  GJS); never spawn synchronously.
- Schema id and path under `org.gnome.shell.extensions` /
  `/org/gnome/shell/extensions/`; file named `<schema-id>.gschema.xml`; the XML is
  in the zip.
- `metadata.json`: only needed keys; no `session-modes` key (we use `user` only);
  `shell-version` lists only released versions. The developer marker
  (`payattention-developer`, ADR-0013) is never in the shipped bundle; the build
  checks it.
- **Developer-only code in the shipped bundle** (ADR-0013): the shipped zip
  carries the Test alert ladder (`core/testAlert.js`, the controller's
  `runTestAlert()`) and the menu item's code, which stays inert unless the
  marker is there. No guideline forbids this (none found in the review
  guidelines, 2026-10-01; `assumed` that a reviewer accepts it); it is readable,
  unminified, logs nothing, and is the code the smoke drives. If a reviewer
  objects, the answer is the build leaving that code out of the normal
  bundle, never a setting.
- **No environment variable of gnome-shell is a control.** On Wayland the
  shell's environment is fixed at login by the user's systemd manager; setting
  one means `environment.d` or `systemctl --user set-environment`, a login, and
  it then applies to the whole session and survives a reinstall. Nothing of
  ours depends on one (ADR-0013). The isolated shells' own allowlisted extras
  (`testing-and-build.md` Layer 3) are not controls of the product.
- Licence: Apache-2.0 (product decision D-026). GNOME's review rule asks for
  GPL-2.0-or-later-compatible terms; Apache-2.0 is GPL-3.0-compatible only, so an
  extensions.gnome.org reviewer may question it. D-026 accepts that cost; it does
  not affect installing from the repository. Nothing third-party is bundled.
  Code is readable, not minified. Logging is sparse.
