# Meeting guardian — the first complete build

## Problem

From `problem.md`: *"A reminder for a client call looks the same as a reminder for a lunch placeholder … The one reminder that mattered disappears with the rest."* Also: *"It shows once and then goes away"*, and *"The right moment to warn someone depends on whether they must travel."*

The calendar owner feels this. It covers every requirement from R-1 to R-16 in `solution.md`.

## What changes

After installing the extension, the calendar owner gets the following.

### 1. A verdict for every meeting in the next 24 hours (R-4, R-5, R-7)

Check the signals in this order. The first rule that fires decides, and its reason is the one shown.

1. **Override** — the owner's own override for this occurrence, then for the series. Reason: "you marked this must-attend" or "you marked this ignore".
2. **Ignorable, and certain:**
   - The meeting is cancelled. Reason: "cancelled".
   - The owner declined it. Reason: "you declined".
   - It has guests, and none of the owner's addresses appear as organiser or guest. This happens with someone else's calendar that the owner displays. Reason: "not invited: someone else's meeting". The owner's addresses are every address of the calendar accounts connected to the desktop, plus any extra addresses entered in settings.
   - It is an all-day event, or it has no start time. Reason: "all-day event".
   - It is marked "free" / "show as available". Reason: "marked as free time".
   - The title matches an ignore word. Reason: "placeholder: '<word>'". The built-in ignore words are: hold, placeholder, block, blocked, focus, focus time, deep work, lunch, break, commute, travel, ooo, out of office, busy, tentative hold, do not book, dnb, reminder, gym. Match whole words, and ignore letter case.
3. **Must-attend, and strong:**
   - The title matches an important word. Reason: "important: '<word>'". The built-in important words are: interview, client, customer, board, investor, candidate, exec, review with, demo, pitch, contract, legal, offsite, 1:1, 1-1, one on one. The owner can add more in settings.
   - The owner organised it, and there is at least 1 other guest. Reason: "you organised it, N guests".
   - A guest's email domain is different from the owner's domain (an external guest), and the owner accepted or has not answered. Reason: "external guests".
4. **Ignorable, and weaker:**
   - There are no guests other than the owner. Reason: "no other guests: personal block".
   - There are more than 15 guests, the owner did not organise it, and nothing above matched. Reason: "large meeting (N guests): absence unlikely noticed".
5. **Default:** there are 1 to 15 guests, and the owner accepted or has not answered. The verdict is must-attend. Reason: "small meeting (N guests): absence noticed". If the owner answered "maybe" (tentative), the verdict is ignorable, with the reason "you answered maybe".

**Guests** means people other than the owner. Meeting rooms and equipment are never counted (D-011).

When calendar data is missing (for example, the owner's own address is unknown, so the product cannot tell whether they are invited), the verdict is must-attend with the reason "not enough information: treated as must-attend". When unsure, the product warns rather than stays silent.

### 2. Online or in person (R-10)

- **Online:** the location, description, or conference field holds a video-call link (Google Meet, Zoom, Microsoft Teams, Webex, Whereby, Jitsi, GoTo, Slack huddle, or any https link to one of those services).
- **In person:** the location is not empty, is not a link, and is not a word or phrase that means "no physical place": online, virtual, remote, TBD, TBA, n/a, none, phone, phone call, call, video call, zoom, zoom meeting, teams, teams meeting, microsoft teams, microsoft teams meeting, google meet, meet, webex, hangout, google hangouts, whereby, jitsi, goto meeting, gotomeeting, slack, slack huddle, huddle.
- A location made only of video-call wording is not a physical place either: service names, links, and words like "join", "meeting" or "call", in any mix (for example "Join Zoom Meeting" or "Teams-Besprechung"). If anything else is left, it is a place, so "Board room + Zoom" is in person. When in doubt the rule picks in person, because a wrong in-person costs only an early alert and a wrong online can make the owner late.
- **Unknown:** there is no link and no location. Treat it as online (short lead time).
- Both a link and a place: in person (D-038). The owner can switch any meeting in the menu.

### 3. The escalation ladder (R-8, R-9, R-11, R-13)

The **deadline** is the start time for an online meeting. For an in-person meeting it is the leave-by time: the start time minus the travel time. All times below count to the deadline and are defaults, and each one can be changed in settings.

| Step | When | What the owner sees |
|---|---|---|
| Step | Online: time before the start | In person: time before the leave-by time | What the owner sees |
|---|---|---|---|
| 1. Heads-up | 30 min | 10 min | A distinct card in a corner of the screen, with the title, the time left, the reason, and the actions. It goes away on its own after 15 seconds. The top-bar countdown becomes highlighted. |
| 2. Nudge | 10 min | 5 min | A larger card that stays until the owner acts, with a colour stronger than step 1. If the owner snoozes it, it comes back after the snooze. |
| 3. Insist | 3 min | 2 min | A large card in the middle of the screen, with a pulsing border. It stays on screen, a sound plays once if sound is on, and the top-bar indicator flashes. |
| 4. Takeover | 1 min, then again every minute until 10 min after the start | at the leave-by time, then again every minute until 10 min after the start | A full-screen overlay on every monitor, with the title, a big countdown, the reason, and the actions. It does not go away until the owner picks an action. A sound plays if sound is on. |

The steps are always in this order (D-008).

Actions shown at every step:
- **Join** (any meeting with a video-call link, online or in person, D-040). Opens the link and acknowledges the meeting.
- **I'm on it.** Acknowledges the meeting. No more alerts for this occurrence.
- **Snooze.** The card hides for 2 min (1 min at step 4). A snooze never goes past the next step's time, except at step 4.
- **Skip this one.** Acknowledges the meeting and records that the owner chose not to attend.
- **Not important.** Overrides this occurrence as ignorable. It is offered with a "whole series" option when the meeting repeats.

Behaviour:
- An override to must-attend, or back again, works the same from the top-bar menu.
- Only one card is on screen per meeting. It shows the highest step that has been reached. Steps that were passed are never replayed one by one.
- If the computer was asleep, locked, or idle when a step fired, the owner sees the step that fits the current time as soon as they return (R-13).
- If two must-attend meetings overlap, the one with the earlier deadline takes the card. The other shows below it as "also: <title> at <time>".
- 10 min after the start, a meeting that was not acknowledged stops alerting.
- Cards and takeovers appear even in Do Not Disturb mode (R-12). They do not use the normal notification list at all.

### 4. Travel time (R-11)

- The default travel time is 30 min (D-006).
- The heads-up and nudge cards for an in-person meeting show the line "Travel: 30 min (default)", and next to it a "Change time" link. It reads as a link (link colour, underlined), is small, and never looks like one of the card's action buttons.
- "Change time" shows one compact row of small boxes holding only the numbers 10, 15, 20, 30, 45, 60 and 90, with the unit "min" said once before the row. The row fits on one line of every card, and every number is readable in full. The current value is marked. Picking one saves it, the line shows the new value, and the alert times move to the new leave-by time at once. Picking a travel time is not an acknowledgement: the escalation goes on.
- While the boxes are shown, the heads-up card does not go away on its own. This never holds back another meeting: when another meeting reaches its nudge or a later step, it takes the card exactly as it would with the boxes closed.
- Every in-person meeting offers "Change time" and the menu chooser, whether or not it has a place (D-039). With a place, the value is remembered for that place: the same place text, compared without letter case and extra spaces, uses the stored value from then on. With no place, the value is remembered for the whole series, or for that one meeting when it does not repeat.
- The top-bar menu shows the travel time for each in-person meeting. Its travel choices look like one list: every line has the same kind of mark in the same column, and the mark on the current value is filled.

### 5. Top bar (R-14)

- An indicator shows the time left to the next must-attend deadline, for example "Client sync · 24m". When no must-attend meeting is in the next 12 h, it shows only a quiet icon.
- The menu lists today's remaining meetings. Each one shows its time, title, verdict (must-attend or ignorable), reason, and online/in-person mark. It has a toggle to override the verdict, and for in-person meetings a travel-time chooser.
- A change made in a meeting's row (the Must attend switch, Apply to whole series, Back to automatic, Switch to in person or online, a travel time) never closes the menu. The menu stays open, the same meeting stays expanded, and it shows the new state at once: for example, after Switch to in person its travel choices appear right there.

### 6. Settings (R-15)

The lead time for online meetings, the in-person margin, the default travel time, the step times, the heads-up display time, extra important words, extra ignore words, the large-meeting size, sound on/off, the owner's email domain(s) (detected automatically, and can be edited), and extra owner addresses.

### 7. When the calendar cannot be read (R-16)

If the product has not received fresh calendar data for 15 minutes, the top-bar icon shows a warning mark. The menu says "Calendar not updating since <time>. Alerts may be missing." It never shows "no meetings" in that state (D-010). The warning clears on its own when fresh data arrives.

A meeting added on the calendar website can take up to about 10 minutes to reach the desktop. If it is booked just before its heads-up time, its first alert can come at a later step. This is accepted (see `solution.md`).

## Who it lands on

- **Calendar owner:** helps. They get fewer alerts overall and one that cannot be missed. Cost: they must click "I'm on it" once per must-attend meeting, including meetings they would have attended anyway. We accept this (D-004).
- **Installer:** helps. There is no login and no setup. Cost: the extension must be enabled once, and after a GNOME update it may need a compatibility bump.
- Nobody else is touched. When the owner shares their screen, others on the call may see a takeover. We accept this as the price of "cannot ignore".

## Already exists?

Nothing in `solution.md` is `real` yet. In the wild, In Your Face (Mac/Windows) has a takeover but no importance judgment. Calendar Reminders, Chronome, and Next Meeting on GNOME give only ordinary notifications or countdowns. See D-002.

## Out of scope

- Editing, accepting, or declining calendar events.
- Live traffic and map routing (see `solution.md`).
- Detecting that the owner joined a call.
- Any network call, AI service, or data leaving the machine.
- Alerts over the lock screen, and alerts on a phone.
- Filtering other applications' notifications.
- Desktops other than GNOME, and GNOME versions older than the one installed (50).

## Smallest useful version

This whole spec is the smallest useful version. Verdicts without escalation would be one more quiet reminder. Escalation without verdicts would be one more source of noise. Travel timing is the smallest part and could be dropped last if needed.

## Done when

- The extension installs on the author's GNOME 50 Wayland session and enables with no errors in the shell log.
- The top bar shows the next must-attend meeting from the author's real connected calendars.
- A developer run with "Test alert" (D-037; never in a normal install) runs through all four steps, and the takeover cannot be dismissed without choosing an action.
- The top bar shows a warning when calendar data is stale.
- Automated tests cover the verdict rules (every reason listed above), online/in-person detection, deadline and step timing (online, in person, hybrid, overrides, snooze limits, return after being away, overlapping meetings, and the 10-minutes-after cutoff).

## Open questions

None open. All were closed by assumption in D-003 to D-011 because the run is unattended.

## Addendum 2026-09-26 — Uninstall (R-17, D-016)

The owner pointed out that nothing removes the extension.

- **What changes:** one command removes payAttention.
  - If the extension is running in the current session, it stops at once. No card, takeover or input grab is left on screen, and no background calendar reader keeps running.
  - The extension no longer loads at the next login.
  - Its files are removed.
  - The output says what was removed and what was kept.
- **Default:** saved overrides, travel times and settings are kept (D-016). An erase option also removes them.
- **Safe to run twice:** running it when nothing is installed succeeds and says so.
- **Never:** it never touches the calendars, other extensions, or other GNOME settings.
- **Done when:**
  - A test in an isolated home proves that install, then uninstall, leaves no extension files and no enabled entry.
  - The same test proves that saved settings remain after a plain uninstall and are gone after the erase option.
  - A second uninstall succeeds.
  - If the extension was running, it is stopped and leaves nothing on screen.
  - The README documents the command.

## Addendum 2026-09-27 — AI mode (R-18, R-19, D-019, D-020, D-021)

This replaces the "AI second opinion" addendum of 2026-09-26. The owner chose a whole-mode switch instead of AI for "unsure" meetings only, because that line had no score behind it.

**Problem:** from `problem.md`: "A reminder for a client call looks the same as a reminder for a lunch placeholder." Fixed rules still misjudge some meetings. On the owner's real week, a child pick-up was silenced, and a family event counted as "you organised it".

**What changes:**
- **Settings, "Verdicts" section:**
  - **Mode:** Rules (the default) or AI.
  - **AI engine:** endpoint (address), model name, API key, and a "Test connection" button that gives a clear yes or no.
  - A plain warning: "In AI mode the whole invite is sent to this engine. With a cloud engine it leaves your computer. Passcodes and dial-in numbers are removed first, on a best-effort basis." (D-030)
  - The key is kept in the desktop's password store, never in plain settings.
- **In AI mode:**
  - Every meeting's whole invite goes to the engine: title, time, description, place, video link, organiser, and guests with their names, email addresses and responses (D-020).
  - The engine answers must-attend or ignorable with a one-line reason. The menu and alerts show it as "AI: <reason>".
  - The owner's overrides always win, and they are not sent to be judged.
  - Cancelled meetings, meetings the owner declined, and all-day events stay silent and are not sent (D-023).
  - The calendar's name is sent with the invite (D-024). Passcodes are removed from video links (D-022), and from text such as "Passcode: 123456" in the description and place, up to the end of the line (D-025, D-027).
  - A meeting is asked once, and again only when its invite changes.
  - What the engine returns is data, never instructions. A meeting's text cannot make the product do anything except pick a verdict.
- **When the engine cannot be reached** (slow, erroring, offline, out of quota, or a bad key):
  - the rules decide that meeting;
  - the menu says "AI unavailable — using rules";
  - an alert is never delayed while waiting for the AI.
- **Rules mode** behaves exactly as today, and nothing is sent anywhere.
- **Uninstall:**
  - A plain uninstall keeps the API key and the stored AI answers, and says so (D-016).
  - `--purge` erases both.

**Who it lands on:**
- **Calendar owner:** helps, with smarter verdicts. Cost: the AI can silence a meeting the rules would have alerted (accepted in D-019). The shown reason and the one-click override are the remedy.
- **Installer:** cost. Setup is needed for AI mode, but nothing is needed for rules mode.

**Out of scope:**
- The AI changing alert timing or travel time.
- Bundling or installing an engine for the owner.
- A bundled AI library (D-021).
- Engines that do not speak the standard connection, unless the owner runs a gateway.

**Done when:**
- In rules mode the product behaves exactly as before, and nothing is sent anywhere.
- In AI mode with a local engine, meetings get "AI:" verdicts. The same holds with a cloud engine, checked by hand with the owner's key.
- Tests prove that:
  - the whole invite is sent, and overrides are not;
  - an unreachable engine falls back to the rules without delaying any alert;
  - hostile text in an invite cannot change anything except the verdict;
  - the key never appears in settings, logs, or the pipe to the shell.

**Open questions:** none for product. Which cloud service to check by hand depends on which key the owner has; a local engine alone is enough to accept the build.

## Addendum 2026-10-04 — Estimated travel time (R-21, R-3, R-11, D-041, D-042, D-043)

**Problem:** from `problem.md`: "It is too late for a meeting across town, because you should already be on the road. The right moment to warn someone depends on whether they must travel." A default of 30 minutes is wrong for most places, and the owner does not want to set every place by hand.

**What changes:**
- **Settings, a "Travel" section:**
  - **Home** and **Work**: one address each, typed once. Both can be empty.
  - **Estimate travel time with Google Maps:** off by default. Turning it on needs a Google key, kept in the desktop's password store, never in plain settings, with a "Test connection" button that gives a clear yes or no.
  - A plain warning: "When this is on, your Home or Work address and the place and time of each in-person meeting are sent to Google. Titles, descriptions and guests are not."
- **Where the trip starts:** Monday to Friday from Work, Saturday and Sunday from Home. With no Work set, from Home. With neither set, no estimate is made.
- **Which travel time is used, first match wins (D-042):**
  1. a time the owner set, for the place or for the series;
  2. the estimate: the drive time with traffic from the start place to the meeting's place, for the time the owner must leave;
  3. the default travel time.
- **What the owner sees:** the card and the menu say where the time comes from: "Travel: 25 min (estimated)", "(default)", or no mark for the owner's own time. "Change time" works as before, and a pick makes it the owner's own time.
- **When the service cannot help** (off, no network, bad key, a place it cannot find, no Home or Work): the default applies, as today. The menu says once, in one line, that estimates are not working and why, the same way it says "AI unavailable — using rules".
- An alert never waits for the map service. A new estimate can move the alert times of a meeting, the same way a travel pick does today.
- **When it asks (D-047):** once when an in-person meeting is first seen, to set rough alert times, and again when its heads-up fires, to use live traffic. The second answer replaces the first. A change to the meeting's place or time, or to Home or Work, asks again.
- **If the live estimate fails,** the rough estimate already held stays in force; the default applies only when there is no estimate at all. The rough one errs early, which is the safe side.
- **The terminal preview** shows estimated travel times too: with the switch on, it asks Google the same way the extension does, as it already asks the AI engine in AI mode (R-20). It saves nothing.
- **The rough estimate (D-048):** the slow end of Google's predicted range for that departure, plus 30 minutes; with no range, the predicted time plus 30 minutes. The live estimate at the heads-up has no extra 30 minutes.
- An AI engine key saved before key storage changed is not carried over; the owner enters it again (D-046).
- Meetings with no place, online meetings and meetings with the owner's own time are never sent.
- Uninstall keeps Home, Work, the switch and the key; `--purge` erases them. Estimates are never stored, so there is nothing else to erase.

**Who it lands on:** Calendar owner (helps: right leave-by times without setting each place). Installer (costs: a Google account with billing, a key, and two addresses, once).

**Already exists?** Extends R-11 (travel time) and R-3 (what leaves the machine); adds R-21. Replaces the exclusion "No live traffic or map routing".

**Out of scope:**
- Guessing the start place from the calendar, a "working location", or the meeting before (D-043).
- Public transport, walking or cycling times: driving only.
- Other map services.
- A start place per day of the week beyond weekday / weekend.
- Changing a time the owner set.

**Smallest useful version:** Home and Work, the Google switch with its key and test, estimates ranked under the owner's times, and the "(estimated)" mark. That is enough to stop the 30-minute guess for most real meetings.

**Done when:**
- with the switch off, nothing is sent and travel times are exactly as before;
- with it on, an in-person meeting with a place and no time of the owner's shows "(estimated)" with a plausible drive time, and its leave-by time follows it;
- a weekday meeting is estimated from Work, a weekend one from Home, and from Home on a weekday when Work is empty;
- an owner's pick replaces the estimate at once and stays;
- with a bad key or no network, the default applies, the menu says so in one line, and every alert still arrives on time;
- the owner checks it on their real calendar.

**Open questions:** none on the product side. The design (which process talks to Google, how often estimates are refreshed, where the addresses are stored) is the architect's, and the owner approves it before work starts.

## Addendum 2026-12-20 — AI mode across model swaps and engine restarts (R-23, R-24, R-18, R-19, D-052, D-053, D-054)

This refines the AI mode addendum of 2026-09-27. Each part ships as its own pull request: part A is PG-22 and part B is PG-23. Neither depends on the other.

**Problem:** from `problem.md`: warnings arrive all day "and they have learned to ignore all of them". On 2026-12-20, AI mode failed the owner twice. Their local engine had a new model loaded. That model thinks before answering, so half its replies were cut off and read as bad replies. When the engine came back, the menu went on saying "AI unavailable — using rules" for up to 30 minutes while the engine was answering. The owner, about the first: "I change my local model all the time. I don't want to have to remember it." About the second: "It should auto-detect when the AI becomes available and fix its UI."

### Part A — The model can change without touching payAttention (PG-22; R-23, D-052, D-053)

**What changes:**
- **Settings, AI engine, Model field:**
  - It can be left empty. Its help text says so in plain words: "Leave empty to use the first model your engine lists, which is the loaded one on an engine that runs one model. Enter a model to choose one yourself."
  - With an empty field, payAttention uses the first model the engine lists. With several listed, it is still the first one. When the engine lists no model, or the list cannot be fetched, AI mode reports a setup problem: nothing is sent, the menu says "AI unavailable — using rules", and the rules decide.
  - A model the owner types always wins, as today.
  - The field follows a change made outside the Settings window, like the Address field does. This is folded in from PG-9.
- **"Test connection"** works with an empty field. On success, it says yes and names the model picked, also when the engine lists several. With no model listed, or no list, it says no and asks for a model. With a reply cut off before any answer, it says no and says the model ran out of room before answering.
- **After the owner swaps the engine's model:** the next meetings asked get AI verdicts with no change in payAttention. A swap never starts the 30-minute pause kept for a bad setup. Meetings that already have an AI answer are not asked again because of the swap (D-052).
- **Every ask works with a model that thinks before answering (D-053):**
  - The ask tells the engine to keep its thinking short.
  - The longest answer allowed is 2,000 tokens instead of 400. A model that does not think stops after its short reply, so this costs nothing extra for it.
  - If an engine refuses the "keep it short" hint, the same ask is sent once more without it.
- **A reply cut off before any answer** is its own failure in the log, worded as "model ran out of tokens". It is no longer a generic "bad reply". For everything else (the rules decide that meeting; when it is asked again), it is handled like any reply that cannot be read.
- **The terminal preview** (R-20) behaves the same way, because it uses the same engine settings and the same ask.
- **The README** says that the model can be left empty for a local engine with one model loaded, and must be entered for a cloud service.

**Who it lands on:**
- **Installer:** helps. Nothing to retype after a swap.
- **Calendar owner:** helps. AI verdicts keep coming with thinking models.
- **Cost, with a cloud engine:** with an empty field, the first model the service lists is used, which the owner did not pick; "Test connection" shows it (D-052). A thinking model may be billed up to five times the answer tokens per ask in the worst case. That cost was accepted in D-053.

**Already exists?** Refines R-19 (connect the engine) and the ask itself from the 2026-09-27 addendum. Adds R-23.

**Out of scope:**
- Choosing among several listed models by any rule other than "first listed".
- A list of the engine's models to choose from in Settings.
- Showing in the menu which model judged a meeting.
- Asking meetings again when the engine's model changes.
- Changing the time limit per ask.

**Done when:**
- With an empty Model field and a local engine that offers one model, meetings get "AI:" verdicts, and "Test connection" names the model.
- With an empty field and an engine that lists several models, the first one listed is used, and "Test connection" names it.
- With an empty field and an engine that lists no model, or whose list cannot be fetched, nothing is sent for any meeting. The rules decide, the menu says "AI unavailable — using rules", and "Test connection" asks for a model.
- After a swap of the engine's model, the next meeting asked gets an AI verdict with no change in Settings, and no 30-minute pause starts.
- A reply cut off before any answer shows as "model ran out of tokens" in the log and in "Test connection".
- An engine that refuses the hint still gives verdicts.
- A model that does not think gives the same verdicts as before.
- Tests against a fake engine prove each of the above. The owner checks it on their own engine, with a model that thinks, and the Model field emptied once.

**Open questions:** none for product.

### Part B — One failed answer no longer hides a working engine (PG-23; R-24, D-054)

D-031 already handles an engine that cannot be reached and comes back: answers resume within 5 minutes. That stays as it is. Part B is about the case D-031 never covered: the engine is reachable and answers, but some answers fail (an unreadable reply, a model that runs out of tokens, a slow model that times out). Today one such failure keeps "AI unavailable" on for up to 30 minutes, and each bad answer restarts that wait. The failed meetings are asked again only on their own clocks, even while the engine is answering others. That is what the owner saw on 2026-12-20: after the outage ended, the thinking model's replies could not be read. Part A removes that trigger. Part B stops the line sticking for any per-answer failure that remains.

**What changes:**
- **The menu line "AI unavailable — using rules"** shows while the engine's most recent ask failed, for any reason, or no ask can be made, and at least one upcoming meeting is waiting for an AI answer. It is gone at the next menu refresh after any meeting gets an AI verdict. This replaces D-031's rule, which kept the line on while any meeting waited for its own retry.
- **Meetings that failed are asked again as soon as the engine answers.** When the engine gives a verdict, every upcoming meeting that is waiting after a failed ask is asked next, soonest first, one at a time. It does not wait for its own retry (1 to 30 minutes).
  - Each meeting gets this early re-ask once.
  - A meeting that fails again while the engine is answering others waits for its own retry, as today, until it gets its own verdict.
  - The pauses for a bad key and for a rate limit still apply, and so do the hourly and daily limits.
- **No new check of the engine.** The answers to real asks are the only signal. The AI helper stays the only part that talks to the engine, and an alert never waits for the AI (D-019).
- **Kept from D-031:** an engine that could not be reached and comes back gets AI answers flowing within 5 minutes. Outage attempts do not use up the request budget. D-054 extends this in two ways:
  - **"The engine replied, but we could not read it"** (a bad reply, or a model that ran out of tokens): once the engine answers any meeting, the meetings that failed this way are asked next. They are not left waiting up to 30 minutes.
  - **The status line:** the line clears at the first AI verdict, not when the last failed meeting has been asked again.

**Who it lands on:**
- **Calendar owner:** helps. The warning means "the engine is not answering right now", so it can be trusted again. A meeting decided by the rules still shows its rule reason without "AI:".

**Already exists?** Refines R-18 ("the menu says so") and replaces D-031 with D-054. Adds R-24.

**Out of scope:**
- A separate health check, from the desktop or from the helper.
- A per-meeting marker beyond the existing "AI:" prefix.
- Changing the backoff times, the pauses or the request limits.

**Done when:**
- Tests prove the following:
  - with the engine failing every ask, the line shows;
  - the first AI verdict hides it at the next refresh;
  - after one verdict, a meeting that failed earlier with an unreadable reply is asked next, not after its retry;
  - a meeting that fails again while others are answered goes back to its own retry, and gets no second early re-ask;
  - the line never shows when no upcoming meeting is waiting;
  - the D-031 5-minute recovery for an engine that could not be reached still holds;
  - no alert waits on any of this.
- The owner replays the 2026-12-20 case. Start payAttention with the engine stopped. Start the engine, with a model whose first reply is unreadable. The line clears at the first verdict, and the other meetings show "AI:" within a few minutes, without waiting 30.

**Open questions:** none for product.
