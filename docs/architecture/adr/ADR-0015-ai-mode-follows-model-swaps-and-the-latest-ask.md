# ADR-0015 — AI mode follows the engine's model and the engine's latest ask: an empty model is the first listed, resolved per ask by the AI helper; protocol version 2; the status follows the latest ask, with one early re-ask
- **Date:** 2026-12-20
- **Kind:** reversible. The protocol bump is internal (both ends ship in one zip). The `ai-model` stored format does not change; only the meaning of `''` does.
- **Amends:** ADR-0010 (its D-031 amendment: the status rule; its Settings: an empty model is no longer "not set up"). ADR-0007 is unchanged: still one OpenAI-compatible client of our own.
- **Product decisions:** D-052 (empty Model field = first listed model), D-053 (asks that work with thinking models), D-054 (replaces D-031's status rule, keeps its 5-minute recovery). Requirements R-23, R-24. Tickets PG-22 (part A), PG-23 (part B), two pull requests in either order.

## Context

On 2026-12-20 the owner swapped the model on their local engine. The new model
thinks before answering: half its replies were cut off at 400 tokens and read
as `bad-reply`. When the engine came back after a restart, the menu kept "AI
unavailable" for up to 30 minutes while the engine answered, because D-031's
status rule held the line on while any meeting waited out its own retry. The
owner set three limits: no health check from the shell, the AI helper stays the
only thing that talks to the engine, and alerts never wait on the AI (D-019).

## Options

1. **Resolve the model in the AI helper at every ask; the status follows the
   latest ask, and one verdict grants each failed meeting one early re-ask.**
   Forever cost: one extra local GET per ask with an empty field; two more
   pieces of queue state; a protocol version.
2. **Cache the listed model per helper run, re-list on failure; keep D-031's
   status rule and shorten per-meeting retries instead.** Forever cost: a
   stale name after a swap is refused with a 4xx (`config`, a 30-minute pause
   D-052 forbids) unless a second "re-list and retry" path and its
   invalidation are added; shorter retries cost budget on every bad invite and
   still leave the line on while one meeting waits.
3. **A health check (a models request or a ping) from the shell or the
   helper.** Forbidden by the owner, and proves only that the address answers
   (ADR-0010's D-031 amendment).

## Decision

**Option 1.** The deciding reason: **the asks payAttention already makes are
the only signal, so the model is read where the ask is made and the status is
read from the ask's own outcome; no new process, request shape or shell code
is needed.** In detail (contract in `interfaces.md` §6.4 to §6.7, §6.9, §7.2,
§7.3):

- **Blank model = first listed, per ask [PG-22].** With `ai-model` empty, the
  helper sends `GET <endpoint>/models` at the start of every ask, under the
  ask's one deadline and the chat request's key, proxy and redirect rules, and
  uses `data[0].id`. Nothing is cached. The engine tag stays `<endpoint>|`, so
  a swap re-asks nothing and shares one budget. A list that cannot be served
  yet (5xx) is unreachable (90 s pause); a reachable engine with no usable
  list is `no-model`, a setup failure (30 min pause).
- **Reasoning hint and 2 000-token cap [PG-22].** Every chat request carries
  `reasoning_effort: "low"` and `max_tokens: 2000`. An engine refusing the hint
  (400/422 whose body says `reasoning` or `think`; Ollama's words are "does not
  support thinking") is asked once more without it, and the hint stays off
  for that model name for the helper's run. A reply cut off
  (`finish_reason: "length"`) with no readable verdict is `out-of-tokens`,
  handled as `bad-reply`. `PROMPT_VERSION` does not change.
- **Protocol version 2 [PG-22].** `configure.model` may be `""`; `verdict`
  carries the `model` it used (shown by "Test connection"); two failure codes,
  `no-model` and `out-of-tokens`. An old shell meeting a new helper stops at
  `protocol-mismatch` until the next login.
- **Status follows the latest ask, one early re-ask [PG-23].** The menu line
  shows while a meeting waits and the engine is down or its latest ask
  failed; the first verdict clears it. That verdict marks every failed waiting
  meeting *due* for one ask without waiting for its retry, soonest first, one
  at a time, through the unchanged pause and budget gates; the mark is spent
  when that meeting's own ask advances its retry, and renewed only by its own
  verdict. Withholding stays keyed on failed keys and engine down.

## Consequences

- Easier: a model swap on a local engine needs nothing; thinking models
  answer; the line means "the engine is not answering right now"; a recovery
  re-asks meetings that failed with unreadable replies within minutes.
- Harder: with an empty field the engine sees up to four HTTP requests per ask
  (one GET, three POSTs); the budget still counts asks. On an engine listing
  several models (Ollama lists every installed model, assumed from its documentation, not measured), the first listed may
  not be the loaded one: product-accepted (D-052), shown by "Test connection".
- Accepted (D-054): the line can be off while one meeting is still decided by
  the rules because of its own invite; a meeting whose invite always fails,
  with nothing else waiting, keeps the line on until it passes the cutoff, as
  under D-031.
- No longer possible without a new decision: choosing a model by any rule but
  "first listed"; tracking which model gave a stored answer (the tag holds the
  setting).

## Revisit when

- An engine the owner uses lists an empty models list during a swap (that
  would start the 30-minute pause D-052 forbids).
- The per-ask models request is measured as a material share of ask latency
  or of a cloud provider's rate limit.
- The owner asks for the menu to say which model judged a meeting, or for
  re-asks on a model swap.
