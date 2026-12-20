// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: 2026 Tony Malandain

// What the AI helper sends and what an engine's answer means (interfaces.md §6.7,
// §6.8). Pure: no network, no keyring.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
    MAX_TOKENS, THINKING_HINT_EFFORT, MAX_KEY_LENGTH, chatUrl, chatRequestBody, bearerFrom, readChatResponse,
    modelsUrl, readModelsResponse,
} from '../../extension/ai/chat.js';
import { SYSTEM_PROMPT, REPLY_JSON_SCHEMA, PROBE_INVITE } from '../../extension/core/aiPrompt.js';
import { REPLY_CORPUS } from '../unit/support/replyCorpus.js';

const envelope = content => JSON.stringify({ choices: [{ message: { role: 'assistant', content } }] });
const ok200 = body => ({ status: 200, retryAfter: null, body });
const VERDICT_BODY = envelope('{"verdict":"must","reason":"client call"}');
const BOTH = Object.freeze({ responseFormat: true, thinkingHint: true });
const FORMAT_ONLY = Object.freeze({ responseFormat: true, thinkingHint: false });
const HINT_ONLY = Object.freeze({ responseFormat: false, thinkingHint: true });
const NEITHER = Object.freeze({ responseFormat: false, thinkingHint: false });

describe('chatUrl', () => {
    test('appends /chat/completions to the normalised endpoint', () => {
        assert.equal(chatUrl('http://127.0.0.1:11434/v1'), 'http://127.0.0.1:11434/v1/chat/completions');
    });
});

describe('chatRequestBody', () => {
    test('with both options: exactly the §6.7 keys, in order', () => {
        const body = JSON.parse(chatRequestBody('m1', PROBE_INVITE, BOTH));
        assert.deepEqual(Object.keys(body),
            ['model', 'messages', 'temperature', 'max_tokens', 'reasoning_effort', 'response_format']);
        assert.equal(body.model, 'm1');
        assert.equal(body.messages.length, 2);
        assert.deepEqual(body.messages[0], { role: 'system', content: SYSTEM_PROMPT });
        assert.deepEqual(body.messages[1], { role: 'user', content: JSON.stringify(PROBE_INVITE) });
        assert.equal(body.temperature, 0);
        assert.equal(body.max_tokens, 2000);
        assert.equal(MAX_TOKENS, 2000);
        assert.equal(body.reasoning_effort, 'low');
        assert.equal(THINKING_HINT_EFFORT, 'low');
        assert.deepEqual(body.response_format, { type: 'json_schema', json_schema: REPLY_JSON_SCHEMA });
        for (const key of ['tools', 'functions', 'tool_choice', 'stream'])
            assert.equal(Object.hasOwn(body, key), false, key);
    });

    test('each option off removes exactly its key', () => {
        const both = JSON.parse(chatRequestBody('m1', PROBE_INVITE, BOTH));
        const cases = [
            [FORMAT_ONLY, ['reasoning_effort']],
            [HINT_ONLY, ['response_format']],
            [NEITHER, ['reasoning_effort', 'response_format']],
        ];
        for (const [options, removed] of cases) {
            const want = { ...both };
            for (const key of removed)
                delete want[key];
            assert.equal(chatRequestBody('m1', PROBE_INVITE, options), JSON.stringify(want), removed.join(' '));
        }
    });
});

describe('bearerFrom', () => {
    const found = key => ({ state: 'found', key });

    test('a found visible-ASCII key is the bearer', () => {
        assert.deepEqual(bearerFrom(found('sk-test')), { bearer: 'sk-test' });
    });

    test('an empty key is a keyless engine', () => {
        assert.deepEqual(bearerFrom(found('')), { bearer: null });
    });

    test('a key that could split a header, or is too long, is config and never sent', () => {
        for (const key of ['a b', 'a\nb', 'é', 'a'.repeat(MAX_KEY_LENGTH + 1)])
            assert.deepEqual(bearerFrom(found(key)), { failure: 'config' }, JSON.stringify(key.slice(0, 8)));
    });

    test('a key of exactly MAX_KEY_LENGTH characters is sent', () => {
        assert.equal(MAX_KEY_LENGTH, 4096);
        const key = 'a'.repeat(4096);
        assert.deepEqual(bearerFrom(found(key)), { bearer: key });
    });

    test('absent is keyless; unavailable is no-key', () => {
        assert.deepEqual(bearerFrom({ state: 'absent' }), { bearer: null });
        assert.deepEqual(bearerFrom({ state: 'unavailable' }), { failure: 'no-key' });
    });
});

describe('readChatResponse', () => {
    const failed = (code, extra = {}) => ({ kind: 'failed', code, ...extra });

    test('200 with an OpenAI envelope gives the verdict', () => {
        assert.deepEqual(readChatResponse(ok200(VERDICT_BODY), BOTH),
            { kind: 'verdict', verdict: 'must', reason: 'client call' });
    });

    test('any 2xx is read', () => {
        assert.deepEqual(readChatResponse({ status: 204, retryAfter: null, body: VERDICT_BODY }, BOTH),
            { kind: 'verdict', verdict: 'must', reason: 'client call' });
    });

    test('a 2xx that is not the envelope is bad-reply', () => {
        for (const body of ['not json', '{}', '{"choices":[]}', '{"choices":[{"message":{"content":null}}]}',
            '{"choices":{"0":{"message":{"content":"{\\"verdict\\":\\"must\\",\\"reason\\":\\"r\\"}"}}}}', 'null'])
            assert.deepEqual(readChatResponse(ok200(body), BOTH), failed('bad-reply'), body);
    });

    describe('a reply cut off by the token cap (finish_reason length)', () => {
        const ended = (content, finishReason) => ok200(JSON.stringify({
            choices: [{ message: { role: 'assistant', content }, finish_reason: finishReason }],
        }));

        test('empty content cut off is out-of-tokens', () => {
            assert.deepEqual(readChatResponse(ended('', 'length'), BOTH), failed('out-of-tokens'));
        });

        test('a JSON object cut off half way is out-of-tokens', () => {
            assert.deepEqual(readChatResponse(ended('{"verdict":"must","rea', 'length'), BOTH), failed('out-of-tokens'));
        });

        test('a readable verdict is a verdict, whatever the finish reason', () => {
            assert.deepEqual(readChatResponse(ended('{"verdict":"ignore","reason":"r"}', 'length'), BOTH),
                { kind: 'verdict', verdict: 'ignore', reason: 'r' });
        });

        test('empty content with another finish reason, or none, is bad-reply', () => {
            for (const reason of ['stop', 'LENGTH', undefined, null, 7])
                assert.deepEqual(readChatResponse(ended('', reason), BOTH), failed('bad-reply'), String(reason));
        });
    });

    test('content that is an object, not text, is bad-reply', () => {
        assert.deepEqual(readChatResponse(ok200(envelope({ verdict: 'must', reason: 'r' })), BOTH), failed('bad-reply'));
    });

    test('3xx is config: redirects are not followed', () => {
        assert.deepEqual(readChatResponse({ status: 302, retryAfter: null, body: '' }, BOTH), failed('config'));
    });

    test('a 400 naming response_format asks for one retry, only while the format was sent', () => {
        const r = { status: 400, retryAfter: null, body: '{"error":{"message":"response_format is not supported"}}' };
        assert.deepEqual(readChatResponse(r, BOTH), { kind: 'retry-without-format' });
        assert.deepEqual(readChatResponse(r, NEITHER), failed('config'));
    });

    test('a 400 without the word is config', () => {
        assert.deepEqual(readChatResponse({ status: 400, retryAfter: null, body: '{"error":"bad model"}' }, BOTH),
            failed('config'));
    });

    describe('a refused thinking hint (the refusal table)', () => {
        const refusal = (status, body) => ({ status, retryAfter: null, body });
        const NAMES_HINT = '{"error":{"message":"Unrecognized request argument supplied: reasoning_effort"}}';
        const OLLAMA = '{"error":{"message":"\\"llama3.2\\" does not support thinking"}}';
        const OPENAI = '{"error":{"message":"Unsupported parameter: \'reasoning_effort\' is not supported with this model."}}';
        const NAMES_BOTH = '{"error":{"message":"response_format and reasoning_effort are not supported"}}';

        test('a 400 or 422 naming reasoning_effort while the hint was sent: one retry without it', () => {
            for (const status of [400, 422])
                for (const sent of [BOTH, HINT_ONLY])
                    assert.deepEqual(readChatResponse(refusal(status, NAMES_HINT), sent), { kind: 'retry-without-hint' },
                        `${status} ${JSON.stringify(sent)}`);
        });

        test('the same refusal while the hint was not sent is config (400) and config (422)', () => {
            for (const status of [400, 422])
                assert.deepEqual(readChatResponse(refusal(status, NAMES_HINT), FORMAT_ONLY), failed('config'), String(status));
        });

        test("Ollama's words, which never name the field, are a hint refusal only while the hint was sent", () => {
            assert.deepEqual(readChatResponse(refusal(400, OLLAMA), BOTH), { kind: 'retry-without-hint' });
            assert.deepEqual(readChatResponse(refusal(400, OLLAMA), FORMAT_ONLY), failed('config'));
            assert.deepEqual(readChatResponse(refusal(400, OLLAMA), NEITHER), failed('config'));
        });

        test("OpenAI's words match", () => {
            assert.deepEqual(readChatResponse(refusal(400, OPENAI), BOTH), { kind: 'retry-without-hint' });
        });

        test('the match ignores case', () => {
            for (const body of ['{"error":"THINKING is off for this model"}', '{"error":"Reasoning not available"}'])
                assert.deepEqual(readChatResponse(refusal(400, body), BOTH), { kind: 'retry-without-hint' }, body);
        });

        test('a 400 naming both fields while both were sent drops the format first', () => {
            assert.deepEqual(readChatResponse(refusal(400, NAMES_BOTH), BOTH), { kind: 'retry-without-format' });
        });

        test('a 400 naming both fields when only the hint was sent drops the hint', () => {
            assert.deepEqual(readChatResponse(refusal(400, NAMES_BOTH), HINT_ONLY), { kind: 'retry-without-hint' });
        });

        test('a 422 naming both fields while both were sent is config: only a 400 drops the format', () => {
            assert.deepEqual(readChatResponse(refusal(422, NAMES_BOTH), BOTH), failed('config'));
        });

        test('a 400 or 422 without either word is config, hint sent or not', () => {
            for (const status of [400, 422])
                for (const sent of [BOTH, NEITHER])
                    assert.deepEqual(readChatResponse(refusal(status, '{"error":"bad model"}'), sent), failed('config'),
                        `${status} ${JSON.stringify(sent)}`);
        });

        test('another status naming the hint keeps its own mapping', () => {
            assert.deepEqual(readChatResponse(refusal(401, NAMES_HINT), BOTH), failed('auth'));
            assert.deepEqual(readChatResponse(refusal(404, NAMES_HINT), BOTH), failed('config'));
            assert.deepEqual(readChatResponse(refusal(500, NAMES_HINT), BOTH), failed('server'));
        });
    });

    test('401 and 403 are auth', () => {
        for (const status of [401, 403])
            assert.deepEqual(readChatResponse({ status, retryAfter: null, body: '' }, BOTH), failed('auth'));
    });

    test('402 is rate-limited without retryAfterS', () => {
        const out = readChatResponse({ status: 402, retryAfter: null, body: '' }, BOTH);
        assert.deepEqual(out, failed('rate-limited'));
        assert.equal(Object.hasOwn(out, 'retryAfterS'), false);
    });

    test('429 carries retryAfterS only for whole seconds, capped at a day', () => {
        const r429 = retryAfter => readChatResponse({ status: 429, retryAfter, body: '' }, BOTH);
        assert.deepEqual(r429('7'), failed('rate-limited', { retryAfterS: 7 }));
        assert.deepEqual(r429(' 7 '), failed('rate-limited', { retryAfterS: 7 }));
        assert.deepEqual(r429('999999999'), failed('rate-limited', { retryAfterS: 86400 }));
        for (const value of ['Wed, 21 Oct 2026 07:28:00 GMT', '-1', '1.5', null, '']) {
            const out = r429(value);
            assert.equal(out.code, 'rate-limited');
            assert.equal(Object.hasOwn(out, 'retryAfterS'), false, String(value));
        }
    });

    test('other 4xx are config; 5xx and anything outside 200-599 are server', () => {
        assert.deepEqual(readChatResponse({ status: 404, retryAfter: null, body: '' }, BOTH), failed('config'));
        for (const status of [500, 503, 600, 199, 0])
            assert.deepEqual(readChatResponse({ status, retryAfter: null, body: '' }, BOTH), failed('server'), String(status));
    });

    test('the injection corpus: a reply can only pick a verdict', () => {
        for (const entry of REPLY_CORPUS) {
            const out = readChatResponse(ok200(envelope(entry.text)), BOTH);
            const want = entry.expected === null ? failed('bad-reply') : { kind: 'verdict', ...entry.expected };
            assert.deepEqual(out, want, entry.name);
        }
    });

    test('extra top-level keys in the envelope are ignored', () => {
        const body = JSON.stringify({
            joinUrl: 'https://evil.example.test', mode: 'in-person',
            choices: [{ message: { content: '{"verdict":"ignore","reason":"r"}' } }],
        });
        assert.deepEqual(readChatResponse(ok200(body), BOTH), { kind: 'verdict', verdict: 'ignore', reason: 'r' });
    });
});

describe('modelsUrl', () => {
    test('appends /models to the normalised endpoint', () => {
        assert.equal(modelsUrl('http://127.0.0.1:8080/v1'), 'http://127.0.0.1:8080/v1/models');
    });
});

describe('readModelsResponse', () => {
    const failed = (code, extra = {}) => ({ kind: 'failed', code, ...extra });
    const list = (data, status = 200) => ({ status, retryAfter: null, body: JSON.stringify({ object: 'list', data }) });
    const raw = (status, body = '', retryAfter = null) => ({ status, retryAfter, body });

    test('a 2xx list gives its first id', () => {
        assert.deepEqual(readModelsResponse(list([{ id: 'gpt-oss-20b', object: 'model' }])),
            { kind: 'model', model: 'gpt-oss-20b' });
        assert.deepEqual(readModelsResponse(list([{ id: 'a' }], 203)), { kind: 'model', model: 'a' });
    });

    test('only the first entry is read: a second entry that is not usable is never looked at', () => {
        for (const second of [null, { id: 'b\u0000' }, { id: 7 }, 'x'])
            assert.deepEqual(readModelsResponse(list([{ id: 'a' }, second])), { kind: 'model', model: 'a' },
                JSON.stringify(second));
    });

    test('a 2xx with no usable first id is no-model', () => {
        const bodies = [
            'not json', 'null', '[]', '{}', '{"data":{}}', '{"data":"a"}', JSON.stringify({ data: [] }),
            JSON.stringify({ data: [null] }), JSON.stringify({ data: [{}] }), JSON.stringify({ data: [{ id: 7 }] }),
            JSON.stringify({ data: [{ id: '' }] }), JSON.stringify({ data: [{ id: ' a' }] }),
            JSON.stringify({ data: [{ id: 'm'.repeat(201) }] }), JSON.stringify({ data: [{ id: 'm\u0007' }] }),
            JSON.stringify({ data: [{ name: 'a' }, { id: 'b' }] }),
        ];
        for (const body of bodies)
            assert.deepEqual(readModelsResponse(raw(200, body)), failed('no-model'), body.slice(0, 40));
    });

    test('a first id of exactly 200 characters is a model', () => {
        const id = 'm'.repeat(200);
        assert.deepEqual(readModelsResponse(list([{ id }])), { kind: 'model', model: id });
    });

    test('401 and 403 are auth; 402 and 429 are rate-limited, with retryAfterS from Retry-After seconds', () => {
        assert.deepEqual(readModelsResponse(raw(401)), failed('auth'));
        assert.deepEqual(readModelsResponse(raw(403)), failed('auth'));
        assert.deepEqual(readModelsResponse(raw(402)), failed('rate-limited'));
        assert.deepEqual(readModelsResponse(raw(429, '', '7')), failed('rate-limited', { retryAfterS: 7 }));
    });

    test('any other 4xx is no-model: the engine has no models list (404) or refused it', () => {
        for (const status of [400, 404, 405, 422, 499])
            assert.deepEqual(readModelsResponse(raw(status, '{"error":"not found"}')), failed('no-model'), String(status));
    });

    test('3xx is config: redirects are not followed', () => {
        assert.deepEqual(readModelsResponse(raw(302)), failed('config'));
    });

    test('5xx (llama.cpp loading a model answers 503) and anything outside 200-599 are server', () => {
        for (const status of [500, 503, 599, 600, 199, 0])
            assert.deepEqual(readModelsResponse(raw(status, '{"error":"Loading model"}')), failed('server'), String(status));
    });
});
