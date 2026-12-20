// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: 2026 Tony Malandain

// The exchanges with the engine as data (interfaces.md §6.7, §6.8): the chat
// request and the models list, what is sent, which key may go in the header,
// and what a response means. No I/O and no gi:// import, so it runs under Node
// and gjs alike.
import { SYSTEM_PROMPT, REPLY_JSON_SCHEMA, parseReply } from '../core/aiPrompt.js';
import { isSendableKey, normaliseModel } from '../core/aiEngine.js';

export { MAX_KEY_LENGTH } from '../core/aiEngine.js';

/** max_tokens in every request (interfaces §6.7, D-053). */
export const MAX_TOKENS = 2000;
/** The value of reasoning_effort when the thinking hint is sent (D-053). */
export const THINKING_HINT_EFFORT = 'low';

/**
 * @typedef {{responseFormat:boolean, thinkingHint:boolean}} ChatOptions  which optional fields a request carries
 */

const MAX_RETRY_AFTER_S = 86400;
// A hint refusal in any engine's words: OpenAI names reasoning_effort, Ollama says "does not support thinking".
const HINT_REFUSAL = /reasoning|think/i;
const RETRY_AFTER_SECONDS = /^\s*\d{1,9}\s*$/;

/**
 * @param {string} endpoint already normalised (configure was validated)
 * @returns {string} endpoint + '/chat/completions'
 */
export function chatUrl(endpoint) {
    return endpoint + '/chat/completions';
}

/**
 * The request body, keys in this order: model, messages, temperature, max_tokens,
 * then reasoning_effort only when options.thinkingHint, then response_format only when options.responseFormat.
 * messages = [{role:'system', content: SYSTEM_PROMPT}, {role:'user', content: JSON.stringify(invite)}].
 * temperature 0; response_format = {type:'json_schema', json_schema: REPLY_JSON_SCHEMA}.
 * No tools, functions or stream key, ever.
 *
 * @param {string} model
 * @param {object} invite a valid invite; serialised unchanged
 * @param {ChatOptions} options
 * @returns {string} JSON text
 */
export function chatRequestBody(model, invite, options) {
    const body = {
        model,
        messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: JSON.stringify(invite) },
        ],
        temperature: 0,
        max_tokens: MAX_TOKENS,
    };
    if (options.thinkingHint)
        body.reasoning_effort = THINKING_HINT_EFFORT;
    if (options.responseFormat)
        body.response_format = { type: 'json_schema', json_schema: REPLY_JSON_SCHEMA };
    return JSON.stringify(body);
}

/**
 * What a key lookup means for the request.
 *   found, key ''                          -> {bearer: null}   (an empty key is a keyless engine, ADR-0010)
 *   found, isSendableKey(key) (core: 1..MAX_KEY_LENGTH chars,
 *          every char in U+0021..U+007E)   -> {bearer: key}
 *   found, any other key                   -> {failure: 'config'}   (never sent: it could split a header)
 *   absent                                 -> {bearer: null}
 *   unavailable                            -> {failure: 'no-key'}
 *
 * @param {import('./service.js').KeyLookup} lookup
 * @returns {{bearer: string|null} | {failure: 'no-key'|'config'}}
 */
export function bearerFrom(lookup) {
    switch (lookup.state) {
    case 'found':
        if (lookup.key === '')
            return { bearer: null };
        return isSendableKey(lookup.key) ? { bearer: lookup.key } : { failure: 'config' };
    case 'absent':
        return { bearer: null };
    default:
        return { failure: 'no-key' };
    }
}

function readBody(body) {
    let obj;
    try {
        obj = JSON.parse(body);
    } catch {
        return { kind: 'failed', code: 'bad-reply' };
    }
    const choice = Array.isArray(obj?.choices) ? obj.choices[0] : undefined;
    const reply = parseReply(choice?.message?.content);
    if (reply === null)
        return { kind: 'failed', code: choice?.finish_reason === 'length' ? 'out-of-tokens' : 'bad-reply' };
    return { kind: 'verdict', verdict: reply.verdict, reason: reply.reason };
}

function rateLimited(retryAfter) {
    const out = { kind: 'failed', code: 'rate-limited' };
    if (typeof retryAfter === 'string' && RETRY_AFTER_SECONDS.test(retryAfter))
        out.retryAfterS = Math.min(Number(retryAfter.trim()), MAX_RETRY_AFTER_S);
    return out;
}

/**
 * The failure a status outside 2xx means (interfaces.md §6.7 HTTP mapping).
 *
 * @param {number} status
 * @param {string|null} retryAfter
 * @returns {{kind:'failed', code:string, retryAfterS?:number}}
 */
function failureForStatus(status, retryAfter) {
    // Redirects are not followed, so a 3xx means the endpoint is wrong.
    if (status >= 300 && status <= 399)
        return { kind: 'failed', code: 'config' };
    if (status === 401 || status === 403)
        return { kind: 'failed', code: 'auth' };
    if (status === 402 || status === 429)
        return rateLimited(retryAfter);
    if (status >= 400 && status <= 499)
        return { kind: 'failed', code: 'config' };
    return { kind: 'failed', code: 'server' };
}

/**
 * What one HTTP response means. Never throws. Reads only choices[0].message.content and
 * choices[0].finish_reason: no verdict in the content is out-of-tokens when the reply was cut off
 * ('length'), and bad-reply otherwise.
 * A refusal of an optional field is checked before the status mapping: a 400 naming response_format
 * while it was sent drops the format first; otherwise a 400 or 422 containing "reasoning" or "think"
 * (any case) while the hint was sent drops the hint (interfaces.md §6.7).
 *
 * @param {{status:number, retryAfter:string|null, body:string}} response
 * @param {ChatOptions} sent the options the request was built with
 * @returns {{kind:'verdict', verdict:'must'|'ignore', reason:string}
 *         | {kind:'failed', code:string, retryAfterS?:number}
 *         | {kind:'retry-without-format'}
 *         | {kind:'retry-without-hint'}}
 */
export function readChatResponse(response, sent) {
    const { status, retryAfter, body } = response;
    if (status >= 200 && status <= 299)
        return readBody(body);
    const namesFormat = sent.responseFormat && body.includes('response_format');
    if (status === 400 && namesFormat)
        return { kind: 'retry-without-format' };
    if ((status === 400 || status === 422) && !namesFormat && sent.thinkingHint && HINT_REFUSAL.test(body))
        return { kind: 'retry-without-hint' };
    return failureForStatus(status, retryAfter);
}

/**
 * @param {string} endpoint already normalised (configure was validated)
 * @returns {string} endpoint + '/models'
 */
export function modelsUrl(endpoint) {
    return endpoint + '/models';
}

/** The first listed model, when its id is a usable model name. Only data[0].id is read. */
function readModelsBody(body) {
    let obj;
    try {
        obj = JSON.parse(body);
    } catch {
        return { kind: 'failed', code: 'no-model' };
    }
    const id = Array.isArray(obj?.data) ? obj.data[0]?.id : undefined;
    if (typeof id !== 'string' || normaliseModel(id) !== id)
        return { kind: 'failed', code: 'no-model' };
    return { kind: 'model', model: id };
}

/**
 * What a models-list response means (interfaces.md §6.7, "The model"). Never throws.
 * A reachable engine with no usable list is no-model; an engine that cannot serve it yet (5xx) is server.
 *
 * @param {{status:number, retryAfter:string|null, body:string}} response
 * @returns {{kind:'model', model:string} | {kind:'failed', code:string, retryAfterS?:number}}
 */
export function readModelsResponse(response) {
    const { status, retryAfter, body } = response;
    if (status >= 200 && status <= 299)
        return readModelsBody(body);
    const failure = failureForStatus(status, retryAfter);
    // A 4xx that is not about the key or the quota: this engine has no models list (404) or will not give it.
    if (status >= 400 && status <= 499 && failure.code === 'config')
        return { kind: 'failed', code: 'no-model' };
    return failure;
}
