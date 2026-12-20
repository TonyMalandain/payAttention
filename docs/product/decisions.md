# Decisions

Closed product decisions only. Newest at the bottom.

### D-001 — The project is non-commercial — 2026-09-26
**Decision:** We treated payAttention as a personal tool built for the author's own use, with no buyer or pricing.
**Why:** The request was "alert me". It is one person's own daily problem, and it was also framed as an experiment.
**Costs accepted:** No ICP or positioning work. If it is ever offered to others, that is a new decision.
**Source:** assumed, from the setup prompt (unattended; no follow-up possible).

### D-002 — We built instead of adopting an existing tool — 2026-09-26
**Decision:** We built a new GNOME extension instead of using an existing reminder extension or a Mac-only takeover app.
**Why:** No tool found runs on GNOME and combines importance judgment, escalation to a takeover, and travel-aware timing. "In Your Face" does the takeover on Mac and Windows only. GNOME options such as Calendar Reminders, Chronome, and Next Meeting show ordinary notifications or countdowns. The author also asked for it explicitly as an experiment.
**Costs accepted:** We own the maintenance, including keeping up with each new GNOME release.
**Source:** the author's request, plus a web search on 2026-09-26.

### D-003 — Verdicts are made locally by explainable rules, not by an AI service  [SUPERSEDED by D-017 on 2026-09-26]
**Decision:** We judged must-attend versus ignorable on the machine, from what the calendar already says, and gave every verdict a readable reason and a one-click override.
**Why:** Calendar contents are sensitive business data. The alert must work offline and instantly. A verdict you can read and correct builds trust faster than a smarter one you cannot inspect.
**Costs accepted:** Unusual meetings get misjudged until the owner overrides them once. The product is less "smart" than the author's wording ("smart enough to understand") may have imagined.
**Source:** assumed by the product manager (unattended run), recorded in `docs/product/solution.md`.

### D-004 — "About to miss it" means "has not acknowledged yet" — 2026-09-26
**Decision:** We treated every must-attend meeting as at risk until the owner acknowledges it or joins it from the alert. We did not try to detect presence in a call.
**Why:** Presence detection is unreliable and intrusive. One click is a cheap and certain signal, and a false "you are fine" is the worst failure.
**Costs accepted:** If the owner joins a meeting some other way, they must still click "I'm on it" once, or the takeover will appear.
**Source:** assumed by the product manager (unattended run).

### D-005 — The first warning is brief, and persistence comes from escalation — 2026-09-26
**Decision:** We read the prompt's "popping up 30 mins before … then disappears" as the heads-up step. It appears at the lead time and fades on its own. Only when it is ignored do the following steps stay on screen and become intrusive.
**Why:** It keeps the first warning cheap, as the author described it, while guaranteeing the escalation the author asked for when the owner is "about to miss it".
**Costs accepted:** A heads-up seen but not acted on still leads to a stronger alert. The owner must acknowledge to stop it.
**Source:** the author's prompt, as interpreted by the product manager.

### D-006 — Default lead times: 30 minutes online, travel time plus 10 minutes in person — 2026-09-26
**Decision:** We set the heads-up for online meetings at 30 minutes before the start. For in-person meetings it is 10 minutes before the leave-by time, with a default travel time of 30 minutes when the place has no stored value. All of these can be changed in settings.
**Why:** 30 minutes is the author's own number. The in-person margin gives time to pack up before leaving.
**Costs accepted:** The travel default is a guess. It will be wrong for some places until the owner sets them.
**Source:** the author's prompt (30 minutes); the other defaults are assumed.

### D-007 — A meeting with both a video link and a place counts as online  [SUPERSEDED by D-038 on 2026-10-02]
**Decision:** We treated hybrid meetings as online by default, and the owner can switch one to in-person.
**Why:** A remote option always exists, so the shorter warning is never fatal. It is also the more common case in the author's calendar (assumed).
**Costs accepted:** If the owner plans to go in person, they get a late warning unless they switch the meeting once.
**Source:** assumed by the product manager.

### D-008 — In-person steps run 10, 5, and 2 minutes before leave-by, then take over at leave-by — 2026-09-26
**Decision:** We set in-person escalation to heads-up 10 min, nudge 5 min, and insist 2 min before the leave-by time, with the takeover at the leave-by time. Steps always come in the same order.
**Why:** The first spec put the takeover before the insist step for in-person meetings, so insist could never show (found by the architect).
**Costs accepted:** In-person steps are closer together than online steps.
**Source:** the product manager, closing an architect finding.

### D-009 — Cancelled meetings and meetings the owner is not invited to are ignorable — 2026-09-26
**Decision:** We made cancelled meetings, and meetings that list guests but none of the owner's addresses, ignorable, with the reasons "cancelled" and "not invited: someone else's meeting". The owner's addresses are those of the connected calendar accounts, plus any extras in settings.
**Why:** 3 of 8 real meetings with guests in the author's week came from calendars of others. They would have caused false takeovers, and a false takeover is what makes the owner give up.
**Costs accepted:** An invitation sent to an address the product does not know gets no alert until the owner adds that address or overrides the meeting.
**Source:** the product manager, closing an architect finding based on the author's real calendar (counts only).

### D-010 — The product warns when it cannot see the calendar, and never shows "no meetings" instead — 2026-09-26
**Decision:** We chose to show a warning mark and a "calendar not updating since <time>" line after 15 minutes without fresh calendar data.
**Why:** Silent failure looks like safety, and a false "you are fine" is the worst failure (D-004).
**Costs accepted:** A short network loss can show a warning that turns out to be harmless.
**Source:** the product manager, closing an architect finding.

### D-011 — Meeting rooms and equipment are not guests — 2026-09-26
**Decision:** We counted only people other than the owner as guests, for reasons and meeting-size rules.
**Why:** A room booking does not make someone notice your absence.
**Costs accepted:** none of practical weight. A meeting whose only other attendee is a room is treated as a personal block.
**Source:** the product manager, confirming the architect's assumption.

### D-012 — A meeting with one other person is must-attend — 2026-09-26
**Decision:** We made the small-meeting rule cover 1 to 15 guests, not 2 to 15, so a 1:1 is must-attend with the reason "small meeting (1 guest)".
**Why:** In a 1:1 your absence is always noticed. The first spec left one-guest meetings with no rule (found by the senior engineer).
**Costs accepted:** none of practical weight. A 1:1 the owner does not care about needs one override.
**Source:** the product manager, closing a senior-engineer finding.

### D-013 — "Calendar not updating" also covers a calendar that cannot sync with its provider — 2026-09-26
**Decision:** We extended D-010. The warning also shows when the desktop has not synced with the calendar provider for 15 minutes, even if meetings are still shown from the saved copy. Alerts keep running from the saved copy while the warning shows.
**Why:** Offline, the saved copy looks healthy but misses newly booked meetings. That is the same false "you are fine" that D-010 exists to prevent.
**Costs accepted:** Working offline for long periods shows a steady warning.
**Source:** the product manager, closing a senior-engineer finding (PG-1b plan).

### D-014 — The stale-calendar warning is judged per calendar and names the calendar — 2026-09-26
**Decision:** We chose to show the warning when any one online calendar has not been reachable for 15 minutes, and to name that calendar in the menu line.
**Why:** One failing account hides that account's meetings, so warning is the safe direction. Naming the calendar tells the owner what to fix or hide.
**Costs accepted:** A calendar that always fails keeps the warning on until the owner fixes or hides it. A provider that is reachable but answers with errors is not detected.
**Source:** the product manager, closing an architect finding.

### D-015 — An event with no guests and no organiser is a personal block — 2026-09-26
**Decision:** We kept the rule that an event with no other guests is ignorable ("no other guests: personal block"), even when the calendar gives no guest list at all. "Not enough information" applies only when the owner's own address is unknown.
**Why:** The calendar cannot tell "no guest list" apart from "an empty guest list". Personal blocks and placeholders are the main source of noise the product exists to remove.
**Costs accepted:** A personal appointment that matters (a doctor, a flight) is silent unless its title has an important word or the owner marks it must-attend once. Overrides can cover the whole series.
**Source:** the product manager, closing a reviewer finding.

### D-016 — Uninstalling keeps the owner's saved choices unless asked to erase them — 2026-09-26
**Decision:** We chose an uninstall that removes the extension and stops it loading, keeps the saved overrides, travel times and settings by default, and erases them only when the owner asks.
**Why:** Overrides and travel times are the owner's own manual work. Losing them by accident on a reinstall costs more than leaving a few settings behind.
**Costs accepted:** A plain uninstall leaves the saved settings on the machine. The owner must use the erase option for a full clean-up.
**Source:** the product manager, after the owner pointed out that no uninstall existed (2026-09-26).

### D-017 — An optional AI engine gives a second opinion, and the owner chooses where it runs  [SUPERSEDED by D-019 on 2026-09-27]
**Decision:** We chose to let an AI model judge the meetings the rules are unsure of. The owner turns it on and picks the engine: one hosted on their own machine or network, or a cloud service. It is off by default. The rules still decide the sure cases, the owner's overrides always win, and every AI verdict shows a one-line reason marked as the AI's opinion. If the engine is unreachable, the rules alone decide.
**Why:** The owner asked for a system "smart enough to understand" meetings, and asked for the choice between a cloud and an internally hosted engine. D-003's reasons still hold for anyone who leaves it off: privacy, working offline, and verdicts that explain themselves.
**Costs accepted:** Setup is no longer zero for owners who want AI. With a cloud engine, meeting facts leave the machine (limited by D-018). AI verdicts can change from one day to the next, and they are harder to predict than rules.
**Source:** the owner, 2026-09-26 ("you should use a llm abstraction library, so that the user can decide to use a cloud-hosted or internally hosted llm engine").

### D-018 — Only the facts the rules already use are sent to the AI engine  [SUPERSEDED by D-020 on 2026-09-27]
**Decision:** We chose to send only the meeting title, the start time and length, the number of guests from inside and outside the owner's organisation, the owner's response, whether the owner organised it, and whether it has a place or a video link. Guest names, email addresses, descriptions and places are never sent.
**Why:** It is the smallest set that lets a model judge importance. It limits what a cloud engine can learn about the owner's contacts and business.
**Costs accepted:** The model cannot use the description or the names of people, which sometimes show what a meeting is about.
**Source:** assumed by the product manager. The owner can widen it by a new decision.

### D-019 — Two verdict modes: rules, or AI deciding every meeting — 2026-09-27
**Decision:** We chose two modes the owner picks between. In **rules** mode, the fixed rules decide, which is the default and the behaviour with AI off. In **AI** mode, the AI engine decides every meeting and gives a one-line reason marked "AI:". In both modes the owner's own overrides always win. If the engine cannot be reached, the rules decide that meeting, and the menu says so.
**Why:** The earlier split between "sure" and "unsure" rules had no score behind it. It was a hand-drawn line the owner could neither see nor tune, and it hid real mistakes from the AI (a family event counted as "you organised it"). A whole-mode choice is simpler to understand.
**Costs accepted:** In AI mode, the AI can silence a meeting the rules would have alerted, including one already alerting. That goes against "when unsure, warn" (D-004). The shown reason and the one-click override are the remedy. AI verdicts can vary from day to day.
**Source:** the owner, 2026-09-27.

### D-020 — In AI mode the whole invite is sent to the engine — 2026-09-27
**Decision:** We chose to send the whole meeting invite to the AI engine, local or cloud. That is the title, time, description, place, video link, organiser and guests with their names, email addresses and responses. Settings state this plainly, and say that with a cloud engine it leaves the computer.
**Why:** More context gives better verdicts. The owner chose this knowing the privacy cost.
**Costs accepted:** With a cloud engine, contacts and business details of every meeting reach a third party. The owner accepts this by choosing AI mode with a cloud engine.
**Source:** the owner, 2026-09-27.

### D-021 — Engines are reached through one standard connection, not a bundled library — 2026-09-27
**Decision:** We chose to reach any AI engine through the standard connection most engines share. The owner enters an address (endpoint), a model name and an API key in Settings. No AI library ships inside the extension.
**Why:** The available libraries need Python or Node installed, which GNOME extensions should not require. One of them was compromised in March 2026 to steal API keys. The standard connection already covers local engines (for example Ollama) and cloud services (for example OpenAI and OpenRouter).
**Costs accepted:** An engine that does not speak the standard connection needs a gateway the owner runs themselves, or an adapter built later. This reverses the owner's first request for "an llm abstraction library".
**Source:** the owner, 2026-09-27, accepting the architect's recommendation (ADR-0007).


### D-022 — Passcodes are removed from video links before the invite is sent — 2026-09-27
**Decision:** We chose to send video links to the AI engine without their passcode or query part. Everything else in D-020 is unchanged.
**Why:** The engine only needs to know that a meeting is online. A passcode lets anyone who sees it join the meeting.
**Costs accepted:** none of practical weight.
**Source:** the product manager, closing an architect finding.

### D-023 — In AI mode, cancelled, declined and all-day meetings stay silent without asking the AI — 2026-09-27
**Decision:** We kept cancelled meetings, meetings the owner declined, and all-day events silent in AI mode, and did not send them to the engine.
**Why:** These are facts, not judgments of importance. An all-day event has no start time for the alert ladder. Asking the AI could only turn a meeting the owner declined into an alert, which is noise the product exists to remove.
**Costs accepted:** An all-day event that matters (an offsite) never alerts in either mode. It narrows "the AI decides every meeting" (D-019) to every meeting that can be attended.
**Source:** the product manager, closing an architect finding.

### D-024 — The calendar's name is sent with the invite — 2026-09-27
**Decision:** We chose to include the name of the calendar a meeting comes from (for example "Family") in what is sent to the AI engine.
**Why:** It is the strongest clue that separates family logistics from work meetings, which is the case that led to AI mode. It falls within "the whole invite" (D-020).
**Costs accepted:** The owner's calendar names reach the engine, including a cloud one.
**Source:** the product manager, closing an architect finding.

### D-025 — Passcodes written as text are also removed before sending  [SUPERSEDED by D-027 on 2026-09-27]
**Decision:** We extended D-022. In the description and the place, the value after "passcode", "password", "pwd" or "PIN" is replaced with "[removed]" before the invite is sent.
**Why:** Zoom and Teams invites usually repeat the passcode as plain text. Removing it only from links (D-022) left it going to the engine anyway.
**Costs accepted:** A description that uses one of these words for something else loses the word after it. The verdict does not depend on it.
**Source:** the product manager, closing a senior-engineer finding.

### D-026 — The project is licensed under the Apache License 2.0 — 2026-09-27
**Decision:** We chose the Apache License 2.0 for the whole project. It replaces the "GPL-2.0-or-later" an engineer had put in the build file without a decision.
**Why:** The owner's choice.
**Costs accepted:** GNOME's review rules say an extension must be distributable under terms compatible with GPL-2.0-or-later. Apache 2.0 is compatible with GPL-3.0 but not with GPL-2.0 alone. A reviewer on extensions.gnome.org could question it if the extension is ever published there. It does not affect installing it from the repository. Checked on 2026-09-27: nothing is bundled; the development tools are permissive (MIT, Apache-2.0, BSD, ISC, BlueOak) and never shipped; the GNOME libraries used at run time are LGPL or GPL-2.0-or-later and come with the system. Because GNOME Shell is GPL-2.0-*or-later* and Apache 2.0 is GPL-3.0-compatible, the combination can be distributed, so there is no conflict.
**Source:** the owner, 2026-09-27.

### D-027 — A text passcode is removed up to the end of its line — 2026-09-27
**Decision:** We changed how D-025 reads "the value". Everything after "passcode", "password", "pwd" or "PIN" (and any words such as "code" or "is" and separators such as ":", "-" or "=") is replaced with "[removed]", up to the end of that line.
**Why:** Codes are often written in groups ("PIN: 263 947 381#", "Passcode: 12 34 56"). Removing only the next word leaked most of the code (found in review).
**Costs accepted:** Text after the keyword on the same line is lost, even when it is not part of the code. The verdict does not depend on it.
**Source:** the product manager, closing a reviewer finding.


### D-028 — payAttention follows GNOME's alert-sound choice, including "None" — 2026-09-27
**Decision:** We chose to play the alert sound selected in GNOME Settings. When the owner selects "None", payAttention's alerts are silent as well. The on-screen escalation is unchanged.
**Why:** "None" is a deliberate, desktop-wide choice by the owner. Overriding it would make payAttention the one app that ignores their sound settings. The takeover is unmissable without sound.
**Costs accepted:** An owner who picks "None" but wants payAttention to beep gets no sound. They would have to choose an alert sound in GNOME Settings.
**Source:** the product manager, closing a senior-engineer finding (PG-7 plan).

### D-029 — Phone dial-in strings are removed, and HTML line breaks count as line breaks — 2026-09-27
**Decision:** We chose three changes. (1) Before sending, phone dial-in strings in the description and place are replaced with "[removed]". These are numbers with pause or extension codes, such as `+16699006833,,81234567890#,,,,*654321#`. (2) HTML line breaks (`<br>`, the end of a paragraph or list item) count as the end of a line for D-027. (3) Plural keywords ("passcodes", "passwords", "PINs") and invisible marks hidden inside a keyword do not stop removal.
**Why:** Zoom's "one tap" lines carry the passcode with no keyword before it, so D-027 missed them (found in review). The engine does not need phone numbers to judge a meeting. HTML descriptions would otherwise lose everything after a passcode, not just the rest of the line.
**Costs accepted:** Dial-in phone numbers never reach the engine, even where they would hint at a meeting's type.
**Source:** the product manager, closing reviewer findings (PG-4a round 2).

### D-030 — Invites are turned into plain text first, and passcode removal is best effort — 2026-09-27
**Decision:** We chose to convert HTML descriptions to plain text before any removal rule runs. Line-ending tags (any `<br …>` with attributes, `</p>`, `</li>`, `</div>`, `</tr>`, `</td>`, `</h1>`–`</h6>`) become line breaks. All other tags are dropped. Entities (`&nbsp;`, `&shy;`, `&#8203;`, `&#x…;`) are decoded. Percent-encoded characters in dial strings (`%2C`, `%23`) are decoded. Every invisible or direction mark the invite cleaning removes is also removed before matching. After this round, the removal of passcodes and dial-in strings is **best effort**, and Settings says so next to the "whole invite is sent" warning.
**Why:** Rule-by-rule fixes kept finding new formats (reviews of PG-4a and PG-4a2). Plain text first closes whole classes of leak at once. The owner chose to send the whole invite (D-020), so removal is a courtesy that lowers risk, not a promise. Chasing every crafted format has no end.
**Costs accepted:** An unusual or deliberately disguised passcode may still reach the engine. HTML formatting is not sent, which the engine does not need.
**Source:** the product manager, closing reviewer findings (PG-4a2 round 1).

### D-031 — The "AI unavailable" line is truthful, and AI mode recovers within 5 minutes — 2026-09-27  [SUPERSEDED by D-054 on 2026-12-20]
**Decision:** We chose two rules. (1) The menu shows "AI unavailable — using rules" only while at least one upcoming meeting is being decided by the rules because an ask failed or cannot be made. When every eligible meeting has a current AI answer, the line is hidden. (2) When an engine that could not be reached becomes reachable again, AI answers resume within 5 minutes. Failed attempts while it was down must not use up the request budget in a way that delays this.
**Why:** A warning that stays on when nothing is wrong teaches the owner to ignore it, which is the problem the product exists to fix. A local engine that is stopped and restarted is the normal case, and an hour of rules-only behaviour after a restart would look broken.
**Costs accepted:** The line can appear and disappear as meetings are asked. The engine may be asked slightly more often while it recovers.
**Source:** the product manager, closing senior-engineer findings (PG-4c plan).

### D-032 — Verdicts can be previewed from a terminal; no nested desktop — 2026-09-27  [SUPERSEDED by D-035 on 2026-10-01]
**Decision:** We chose a terminal preview command (R-20) as the way to check verdicts without logging out. We rejected running a second GNOME desktop in a window.
**Why:** The owner's choice. The owner also asked that it not be "a cheap trick… tightly coupled to the gnome-extension framework". It must reuse the same core and calendar access as the extension.
**Costs accepted:** The preview shows verdicts, not the alerts themselves. Checking the look of alerts still needs a login, or the screenshots.
**Source:** the owner, 2026-09-27.

### D-033 — The preview never saves AI answers, even if that means asking the engine twice — 2026-09-27
**Decision:** We chose to let the preview command ask the AI engine for meetings with no current stored answer, keep those answers in memory only, and never write them. The extension then asks again on its own.
**Why:** "The preview never changes anything" (R-20) is what makes it safe to run at any time, and it is enforced by design (read-only settings access).
**Costs accepted:** In AI mode with a cloud engine, previewed meetings are sent and paid for twice. With both running, the engine can receive up to 240 requests an hour. A "stored answers only" option can be added if the cost matters.
**Source:** the product manager, closing an architect finding (ADR-0012).

### D-034 — The extension ID is payattention@tonymalandain.github.io — 2026-09-29
**Decision:** We changed the extension's ID to `payattention@tonymalandain.github.io`. The old ID used the owner's work domain. Commit author addresses were left as they are.
**Why:** The owner does not want their work domain in the project. The old ID looked like a work email address.
**Costs accepted:** The installed extension must move to the new ID once. Settings, saved choices and AI keys are kept, because their storage names do not include the domain. History is rewritten and force-pushed once more.
**Source:** the owner, 2026-09-29.

### D-035 — Verdicts are previewed from a terminal; the look of alerts is checked in a sample desktop window — 2026-10-01
**Decision:** We kept the terminal preview (R-20) as the way to check verdicts, and added a sample GNOME desktop in a window, with a made-up calendar, as the way to check how alerts look without logging out.
**Why:** The owner asked to "run a sample instance so I can see it on UI to confirm" the travel-time fix (PG-11). D-032 had accepted that checking the look of alerts needed a login; in practice that made every visual fix slow to confirm.
**Costs accepted:** A development tool (`mutter-devkit`) on the owner's machine. The sample shows made-up meetings, never the owner's own, and runs the shipped code with longer display settings only. It must stay isolated from the owner's session, which the test suite checks on every run.
**Source:** the owner, 2026-09-30.

### D-036 — "Test alert" is hidden from the menu unless the owner turns it on  [SUPERSEDED by D-037 on 2026-10-01]
**Decision:** We removed "Test alert" from the everyday menu. It appears only when the owner turns on one switch in Settings, "Show Test alert in the menu", which is off by default. The sample desktop turns it on.
**Why:** The owner: "Useless in prod." The menu is looked at every day; a button used once or twice is noise there. A switch keeps it one click away for the rare checks that need the real desktop, such as hearing the alert sound or seeing the takeover over a full-screen window.
**Costs accepted:** A new owner can no longer find the alert ladder by opening the menu; the README and screenshots show it instead, and the switch must be turned on first. One more setting.
**Source:** the owner, 2026-10-01 ("remove it or make it flag-triggered"); the switch is the product manager's choice.

### D-037 — "Test alert" is a developer tool, not part of the product — 2026-10-01
**Decision:** We took "Test alert" out of the product. A normal install never shows it, and Settings has no switch for it. It appears only in a development run where the developer asked for it: always in the sample desktop, and in the developer's real desktop only when they install it that way on purpose. How it is asked for is the architect's choice.
**Why:** The owner: "The test alert is a dev feature. What's the point of having a dev feature activable via settings?" A setting is a promise to every user; a tool only the developer needs does not belong among them. The developer still needs it in the real desktop for the checks a sample window cannot do: the alert sound, both monitors, and the takeover over a full-screen window.
**Costs accepted:** An owner can no longer see the alert ladder without a real meeting; the README and screenshots show it instead. The developer must install a special build, or pass an option, to run it in the real desktop.
**Source:** the owner, 2026-10-01 ("I meant we should use a feature flag either triggered at build time or runtime via a command line argument or config file option when running the mutter-devkit").

### D-038 — A meeting with a place counts as in person, even with a video link — 2026-10-02
**Decision:** We made every meeting whose place field names a physical place count as in person, whether or not it also has a video link. A place that only says "Zoom", "online" or similar, or is itself a link, is not a physical place. A meeting with no place is online. The owner can still switch any meeting in the menu.
**Why:** The owner: "it should be: if location -> set to in person." D-007 was the product manager's assumption; the owner's rule replaces it.
**Costs accepted:** An office meeting with a room name and a video link now gets in-person timing, with the default travel time, until the owner sets a short travel time or switches it to online.
**Source:** the owner, 2026-10-02.

### D-039 — Every in-person meeting can get a travel time, with or without a place — 2026-10-02
**Decision:** We let the owner set the travel time of any in-person meeting from the menu and from its alert. With a place, the time is remembered for that place, as before. With no place, it is remembered for the whole series, or for that one meeting when it does not repeat.
**Why:** The owner: "Travel time shouldn't be tied to a location set. sometimes the user will know the location and won't need it written down." Two real meetings switched to in person could not get a travel time.
**Costs accepted:** Two places a travel time can be remembered: the place, or the series. A meeting with no place that the owner switches to in person starts at the default travel time.
**Source:** the owner, 2026-10-02; remembering per series when there is no place is the product manager's choice.

### D-040 — Join is offered on every meeting with a video link, in person or online — 2026-10-02
**Decision:** We kept the Join action on every meeting that has a video-call link, including meetings that count as in person because they also name a place. "Clear travel times" in Settings clears both the per-place and the per-series travel times.
**Why:** After D-038 a room-plus-link meeting is in person; taking Join away would remove the one-click way to join it and stop the alerts (R-9). One "clear" that leaves half the times behind would surprise the owner.
**Costs accepted:** An in-person card can show Join beside the travel line, so the card holds one more button.
**Source:** product manager, from the architect's PG-14 findings, 2026-10-02.

### D-041 — Travel time can be estimated by Google's map service, when the owner turns it on — 2026-10-04
**Decision:** We chose Google's map service to estimate the drive time of in-person meetings, with traffic. It is off until the owner turns it on and gives their own key. When it is on, the start address and the meeting's place text and time are sent to Google; titles, descriptions and guests are not.
**Why:** The owner asked twice for travel time that "figures out the right time based on context", and chose Google for its traffic-aware times.
**Costs accepted:** A second way calendar facts leave the machine, after a cloud AI engine (R-3). It needs the network, a Google account with billing, and a key. Places that are room or business names will often not be found and fall back.
**Source:** the owner, 2026-10-04 ("let's use Google service").

### D-042 — Travel time comes from the owner's choice, then the estimate, then the default — 2026-10-04
**Decision:** We ranked travel times: a time the owner set (for the place, or for the series) always wins; otherwise the map estimate; otherwise the default travel time.
**Why:** The owner: "priorities for time estimates should be: user defined, calculated, default value." The owner knows things a map does not, such as parking or a habit of arriving early.
**Costs accepted:** A time the owner set once for a place is used from every start place, even where an estimate would be closer.
**Source:** the owner, 2026-10-04.

### D-043 — The trip starts at Work on weekdays and Home at weekends — 2026-10-04
**Decision:** We added two settings, Home and Work. A trip on Monday to Friday starts at Work, and on Saturday and Sunday at Home. With no Work set, it starts at Home. With neither set, there is no estimate.
**Why:** The owner chose this rule. The calendar on the desktop holds no reliable "where I work today" signal (architect check, 2026-10-04).
**Costs accepted:** A weekday spent at home, or a trip that starts from another meeting, gets an estimate from the wrong place; the owner's own time fixes it for that place or series.
**Source:** the owner, 2026-10-04.

### D-044 — A trip can start from the meeting before — 2026-10-04
**Decision:** We chose that when the owner has a must-attend, in-person meeting with a place that ends no more than 2 hours before the next in-person meeting starts, on the same day, the estimate for the next one starts from that meeting's place instead of Home or Work.
**Why:** The owner: "'start from the meeting before' is a good idea to implement." A trip between two meetings rarely starts at the office.
**Costs accepted:** The rule guesses that the owner goes straight from one meeting to the next. If they go back to the office in between, the estimate starts from the wrong place; the owner's own time fixes it. The 2-hour window is assumed.
**Source:** the owner, 2026-10-04; the 2-hour window and "must-attend only" are the product manager's choice.

### D-045 — A buffer is added to every in-person trip — 2026-10-04
**Decision:** We added one setting, "Buffer", 10 minutes by default, added to the travel time of every in-person meeting, whatever its source (own, estimated or default). The card and menu show it apart: "Travel: 25 min (estimated) + 10 min buffer". The leave-by time includes it.
**Why:** The owner: "a buffer time too in between meetings, e.g. time to say goodbye, walk to the car, or park the car on the other side." A drive time alone makes the owner arrive late. One visible rule beats a hidden one per source.
**Costs accepted:** Every in-person alert moves 10 minutes earlier once this is built. An owner whose own times already include parking counts it twice, unless they set the buffer to 0. The 10-minute default is assumed.
**Source:** the owner, 2026-10-04; one buffer for all sources and its default are the product manager's choice.

### D-046 — A saved AI key is not carried over when key storage changes — 2026-10-04
**Decision:** We chose not to carry an existing AI engine key over when keys move behind the new key-storage layer. The owner types the key again in Settings.
**Why:** The owner: "Don't plan any upgrade scenario for the AI API key. Expect users to re-enter it manually." There is one user today; a one-time re-entry costs less than migration code kept forever.
**Costs accepted:** After that update, AI mode says it has no key until the owner enters it again; the rules decide meanwhile. The old key may stay in the password store until a `--purge` or until the owner removes it.
**Source:** the owner, 2026-10-04.

### D-047 — The travel estimate is asked twice: when the meeting is found, and at its first alert — 2026-10-04
**Decision:** We chose to ask for an estimate when an in-person meeting is first seen, to set rough alert times, and again when its first alert (the heads-up) fires, to use live traffic. The second answer replaces the first and can move the later alert times. Changes to the meeting's place, time, or the start place ask again.
**Why:** The owner: "When the appointment is detected, so we can set a rough reminder time. And when the reminder time sets off, so we can get proper estimate based on live traffic."
**Costs accepted:** If live traffic is much worse than the first estimate, the leave-by time can move earlier than the heads-up itself, and the next steps come quickly or at once.
**Source:** the owner, 2026-10-04.

### D-048 — The first estimate is the slow end of the traffic range plus 30 minutes — 2026-10-04
**Decision:** We chose that the first, rough estimate (when the meeting is found) uses the slow end of the drive time Google predicts for that departure, plus 30 minutes. The live estimate at the heads-up uses the current drive time with no extra 30 minutes, and replaces it.
**Why:** The owner: "that's why the 1st estimate is rough … If the API gives you the same time range, then take the upper bound + 30mins." A rough time that errs early is safe; one that errs late is the problem the product exists to solve.
**Costs accepted:** Until the heads-up, alert times sit well before the real need, so the first alert can come early. If Google gives no range, the single predicted time plus 30 minutes is used.
**Source:** the owner, 2026-10-04; the fallback when no range is given is the product manager's choice.

### D-049 — The GNOME extension is one front end around reusable core logic — 2026-10-04
**Decision:** We made it a product rule that the judgment, timing, travel and calendar logic do not depend on GNOME. The GNOME extension, its menu, alerts, settings window and password store are one front end and a set of replaceable parts around that logic. Another calendar source, password store or front end can be added without changing the logic. The product still ships for GNOME only.
**Why:** The owner, 2026-09-27: "the gnome-extension should be a shell and the core capabilities should be reusable … There's no reason for the core logic to be dependent on gnome." It was recorded as an architecture principle (ADR-0011) and in the working log, but never as a product decision, so new features were not checked against it.
**Costs accepted:** Every feature pays for a boundary between logic and GNOME parts, even where only GNOME uses it.
**Source:** the owner, 2026-09-27, restated 2026-10-04 ("the gnome extension is supposed to be a wrapper around the core logic").

### D-050 — The owner's full name in a meeting's title means the meeting is theirs  [SUPERSEDED by D-051 on 2026-10-10]
**Decision:** We chose that a meeting whose title contains the owner's full name is never judged "not invited", whatever its guest list says. The full name is detected from the computer's user account and can be edited in Settings. In AI mode the engine is told the owner's name and addresses, so it can see the same thing.
**Why:** The owner, after a missed one-to-one whose title was "<guest> and <owner's full name>": "there was another hint: my full name was on the subject line." Booking tools write titles this way, and the invite may not list the owner's address.
**Costs accepted:** A meeting of someone else that names the owner in full, on a calendar the owner displays, gets judged like the owner's own, so it may alert. A first name alone does not count, to keep that rare.
**Source:** the owner, 2026-10-10; "full name only" and the AI part are the product manager's choice.

### D-051 — The owner's full name in a title means the meeting is theirs; the AI engine learns who the owner is, not the owner's addresses — 2026-10-10
**Decision:** We chose that a meeting whose title contains the owner's full name is never judged "not invited", whatever its guest list says. The full name is detected from the computer's user account and can be edited in Settings. In AI mode the engine is told the owner's full name and which guests in the invite are the owner. It is never sent the owner's own addresses that are not already in the invite. Settings say that the owner's name is sent to the engine.
**Why:** The title rule is unchanged from D-050. The AI part changed because D-050 sent all the owner's addresses to the engine, which with a cloud engine takes them off the machine (R-3), and the accepted AI contract never sends them. The engine only needs to know which guest is the owner to judge as the rules do.
**Costs accepted:** A meeting of someone else that names the owner in full, on a calendar the owner displays, gets judged like the owner's own, so it may alert. A first name alone does not count. With a cloud engine, the owner's full name leaves the machine.
**Source:** the owner, 2026-10-10 (title rule); the AI part is the product manager's choice, revised after the architect found the conflict with the AI contract.

### D-052 — An empty Model field means "the first model the engine lists" — 2026-12-20
**Decision:** We chose to let the owner leave the Model field empty in AI mode. payAttention then asks the engine which models it offers, and uses the first one the engine lists. With one model listed, that is the loaded model. With several listed (most cloud services, or a local engine with several models installed), it is the first one, and "Test connection" names the model picked so the owner can see it. When the engine lists no model, or its list cannot be fetched, AI mode reports a setup problem: nothing is sent, the rules decide, and "Test connection" says a model must be entered. A model the owner types always wins. When the owner swaps the model the engine has loaded, payAttention follows without any action from them, and the swap never starts the 30-minute pause kept for a bad setup. A meeting that already has an AI answer is not asked again just because the engine's model changed. As before, it is asked again when its invite changes, or when the owner changes the address or the Model field.
**Why:** The owner, 2026-12-20: "I change my local model all the time. I don't want to have to remember it." A model name left over from the last swap is setup the owner has to remember, and some engines refuse a name they no longer have. The owner asked for "the default model available", "the first listed model". A local engine that runs one model at a time lists exactly that model, which is the case the owner has. Re-asking every meeting at each swap would spend requests and change verdicts that nobody asked to change.
**Costs accepted:** With an engine that lists several models, the invite goes to whichever the engine lists first. The owner did not choose it, and on a cloud service it may be a costly or weak model. "Test connection" shows which one, and typing a model fixes it. An empty Model field no longer means AI is off: the mode switch is the only on and off (D-019). An owner in AI mode with an empty field and a local engine with one model now gets AI verdicts. With an empty field, the menu does not say which model judged a meeting. "Test connection" names it. Answers given by the previous model stay until the invite changes. Emptying the field once counts as a new engine, so every meeting is asked once again.
**Source:** the owner, 2026-12-20 ("use the default model available", "use the first listed model"). "No re-ask when the engine swaps its model" is the product manager's choice.

### D-053 — Every ask works with models that think before answering — 2026-12-20
**Decision:** We chose three changes to the ask. (1) Every ask tells the engine to keep its thinking short. (2) The longest answer an ask allows is raised from 400 to 2,000 tokens, so a model that still thinks can finish. (3) If an engine refuses the "keep it short" hint, the same ask is sent once more without it. A reply cut off before it holds any answer is logged as "model ran out of tokens", and "Test connection" says the model ran out of room before answering. It is otherwise handled like any other reply that cannot be read.
**Why:** On the owner's engine, a model that thinks before answering ran out of room in 5 of 10 asks, and the product read each one as a bad reply. With the hint, it used about a third of the room and answered 10 of 10, with the same verdicts. Models that do not think ignore the hint and stop after their short reply. A distinct failure tells the owner what to change, where "bad reply" told them nothing.
**Costs accepted:** With a cloud engine that bills per answer token, a model that answers directly costs the same as before. A model that thinks can now be billed up to five times as many answer tokens per ask (2,000 instead of 400), in the worst case. A meeting is still asked once, and again only when its invite changes, within the existing hourly and daily limits. Short thinking may make a thinking model slightly less careful. The verdicts were the same on the owner's test. An engine that refuses the hint may cost one extra request. On a slow computer, a model that thinks for a long time may hit the time limit instead of the token limit. Either way, the rules decide that meeting.
**Source:** the owner, 2026-12-20 (the hint, a higher limit, a retry without the hint, a clear "out of tokens" failure). The 2,000 ceiling is the product manager's choice. The measurements are the owner's, from their running engine.

### D-054 — One failed answer no longer hides a working engine: "AI unavailable" follows the latest answer, and failed meetings are asked again after the first good one — 2026-12-20
**Decision:** We replaced D-031 with three rules.
(1) The menu shows "AI unavailable — using rules" while the engine's most recent ask failed, for any reason, or no ask can be made, and at least one upcoming meeting is waiting for an AI answer. As soon as any meeting gets an AI verdict, the line is gone at the next menu refresh. A meeting the rules decide still shows its rule reason without "AI:", so the owner can see which meetings those are.
(2) When the engine gives a verdict, every upcoming meeting that is waiting after a failed ask is asked again next, without waiting for its own retry. They go one at a time, soonest first. Each meeting gets this early re-ask once. If it fails again while the engine is answering other meetings, it waits for its own retry as before, until it gets a verdict of its own. The pauses for a bad key or a rate limit, and the hourly and daily request limits, still apply.
(3) Kept from D-031: when an engine that could not be reached becomes reachable again, AI answers resume within 5 minutes. Failed attempts made while it was down do not use up the request budget.
Nothing new checks the engine's health. The asks payAttention already makes are the only signal, and alerts never wait for them (D-019).
**Why:** D-031 covered an engine that cannot be reached and then comes back. Answers resume within 5 minutes, and that works. Rule 3 keeps it unchanged. D-031 did not cover an engine that is reachable and answers, but some of whose answers fail: an unreadable reply, a model that runs out of tokens (D-053), a slow model that times out, or any other failure of one meeting's ask. Under D-031, one such failure kept "AI unavailable" on for that meeting's own retry, 1 to 30 minutes. Each further bad answer pushed that clock out again, and the line stayed on while any waiting meeting was in that state. Each failed meeting was asked again only on its own clock, even while the engine answered other meetings fine. On 2026-12-20 the owner saw this case, not a failed recovery: the outage ended, then the replies of a thinking model could not be read (D-053 removes that trigger). The owner: "It should auto-detect when the AI becomes available and fix its UI … reset the status as soon as an appointment comes back successfully reviewed by AI." A line that stays on when nothing is wrong teaches the owner to ignore it (D-031's reason, which still holds). The early re-ask is limited to once per meeting, so a meeting whose own invite always fails cannot trigger a re-ask after every other answer.
**Costs accepted:** The line can be hidden while one meeting is still decided by the rules because of its own invite. That meeting's reason shows it is the rules' verdict. A meeting with a bad invite costs one extra request after each recovery. The line can show briefly for one failed ask between two answers.
**Source:** the owner, 2026-12-20 (the rule "an answer clears the status", and no health check from the desktop). The "once per meeting" limit and the exact wording of the line rule are the product manager's choices.
