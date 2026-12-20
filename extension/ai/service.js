// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: 2026 Tony Malandain

// The AI helper's protocol conversation (interfaces.md §6.6, §6.7): holds the
// configuration, runs one request at a time, and answers each with exactly one
// line. Every I/O part is passed in, so this module has no gi:// import.
// Diagnostics carry codes and HTTP status numbers only, never meeting text,
// replies, the key or the endpoint.
import { parseAiShellLine, validateAiHelperMessage } from '../core/aiProtocol.js';
import { PROBE_INVITE } from '../core/aiPrompt.js';
import { mayCarryKey, FIRST_LISTED_MODEL } from '../core/aiEngine.js';
import { chatUrl, chatRequestBody, bearerFrom, readChatResponse, modelsUrl, readModelsResponse } from './chat.js';

/**
 * @typedef {{state:'found', key:string} | {state:'absent'} | {state:'unavailable'}} KeyLookup
 * @typedef {{url:string, body:string, bearer:string|null, timeoutMs:number}} ChatPost
 * @typedef {{url:string, bearer:string|null, timeoutMs:number}} ModelsGet
 * @typedef {{ok:true, status:number, retryAfter:string|null, body:string}
 *         | {ok:false, code:'timeout'|'network'|'tls'|'bad-reply'}} HttpResult
 */

/** The id of a raw judge or probe line, when a bad-request reply to it would be valid; else null. */
function replyableId(line) {
    let obj;
    try {
        obj = JSON.parse(line);
    } catch {
        return null;
    }
    if (typeof obj !== 'object' || obj === null || (obj.type !== 'judge' && obj.type !== 'probe'))
        return null;
    return validateAiHelperMessage({ type: 'failed', id: obj.id, code: 'bad-request' }).ok ? obj.id : null;
}

export class AiService {
    /**
     * @param {{send: (message:object) => void,
     *          diagnose: (code:string, detail?:string) => void,
     *          lookupKey: (endpoint:string) => Promise<KeyLookup>,
     *          post: (request:ChatPost) => Promise<HttpResult>,
     *          get: (request:ModelsGet) => Promise<HttpResult>,
     *          now: () => number,
     *          onFatal: () => void}} parts
     *   send formats through formatAiHelperMessage; lookupKey never rejects; post and get
     *   reject only on a programming error; now is in ms.
     */
    constructor(parts) {
        this._parts = parts;
        this._config = null;
        this._useResponseFormat = true;
        // A hint refusal belongs to the model (Ollama refuses it only for models that cannot think), and with an
        // empty Model field this helper outlives a model swap, so it is kept per model name (§6.7).
        this._hintRefusedBy = new Set();
        this._tail = Promise.resolve();
    }

    /**
     * One stdin line (without its newline).
     *
     * @param {string} line
     * @returns {Promise<void>} settles once this line's reply, if any, is written. Never rejects:
     *          an unexpected error calls parts.onFatal() instead.
     */
    handleLine(line) {
        try {
            return this._handle(line);
        } catch {
            this._parts.onFatal();
            return Promise.resolve();
        }
    }

    _handle(line) {
        const { send, diagnose } = this._parts;
        const result = parseAiShellLine(line);
        if (!result.ok) {
            diagnose('bad-command', result.code);
            const id = replyableId(line);
            if (id !== null)
                send({ type: 'failed', id, code: 'bad-request' });
            return Promise.resolve();
        }
        const message = result.message;
        if (message.type === 'configure') {
            // The shell respawns on any engine change (§6.5); switching engines under a running request would be a bug.
            if (this._config !== null) {
                diagnose('configure-again');
                return Promise.resolve();
            }
            this._config = { endpoint: message.endpoint, model: message.model, timeoutMs: message.timeoutMs };
            return Promise.resolve();
        }
        if (this._config === null) {
            diagnose('not-configured');
            send({ type: 'failed', id: message.id, code: 'config' });
            return Promise.resolve();
        }
        const invite = message.type === 'probe' ? PROBE_INVITE : message.invite;
        const done = this._tail.then(() => this._ask(message.id, invite));
        this._tail = done.catch(() => {});
        return done.catch(() => this._parts.onFatal());
    }

    _fail(id, code, { status, retryAfterS } = {}) {
        const message = { type: 'failed', id, code };
        if (retryAfterS !== undefined)
            message.retryAfterS = retryAfterS;
        this._parts.diagnose('request-failed', status === undefined ? code : `${code} ${status}`);
        this._parts.send(message);
    }

    async _ask(id, invite) {
        const { lookupKey, post, get, now, send } = this._parts;
        const { endpoint, timeoutMs } = this._config;
        const started = now();
        // One deadline covers the lookup, the models list, the chat request and its two single retries (§6.7).
        const remainingMs = () => timeoutMs - (now() - started);

        // A keyless private-network engine never touches the keyring, so a locked keyring cannot block it.
        let bearer = null;
        if (mayCarryKey(endpoint)) {
            const b = bearerFrom(await lookupKey(endpoint));
            if (b.failure !== undefined) {
                this._fail(id, b.failure);
                return;
            }
            bearer = b.bearer;
        }

        // With an empty model, the first model the engine lists, read at every ask: never kept, so a model
        // swapped on the engine is followed (§6.7, D-052).
        let model = this._config.model;
        if (model === FIRST_LISTED_MODEL) {
            const remaining = remainingMs();
            if (remaining < 1) {
                this._fail(id, 'timeout');
                return;
            }
            const result = await get({ url: modelsUrl(endpoint), bearer, timeoutMs: Math.floor(remaining) });
            if (!result.ok) {
                // A list over the body cap is no usable list, not an unusable chat reply.
                this._fail(id, result.code === 'bad-reply' ? 'no-model' : result.code);
                return;
            }
            const listed = readModelsResponse(result);
            if (listed.kind === 'failed') {
                this._fail(id, listed.code, { status: result.status, retryAfterS: listed.retryAfterS });
                return;
            }
            model = listed.model;
        }

        for (;;) {
            const remaining = remainingMs();
            if (remaining < 1) {
                this._fail(id, 'timeout');
                return;
            }
            const options = { responseFormat: this._useResponseFormat, thinkingHint: !this._hintRefusedBy.has(model) };
            const result = await post({
                url: chatUrl(endpoint),
                body: chatRequestBody(model, invite, options),
                bearer,
                timeoutMs: Math.floor(remaining),
            });
            if (!result.ok) {
                this._fail(id, result.code);
                return;
            }
            const outcome = readChatResponse(result, options);
            // Each retry is reachable only while its field was sent, and turns it off, so the loop ends.
            if (outcome.kind === 'retry-without-format') {
                // Off for the rest of the run (§6.7).
                this._useResponseFormat = false;
                continue;
            }
            if (outcome.kind === 'retry-without-hint') {
                // Off for this model for the rest of the run (§6.7).
                this._hintRefusedBy.add(model);
                continue;
            }
            if (outcome.kind === 'verdict') {
                send({ type: 'verdict', id, verdict: outcome.verdict, reason: outcome.reason, model });
                return;
            }
            this._fail(id, outcome.code, { status: result.status, retryAfterS: outcome.retryAfterS });
            return;
        }
    }
}
