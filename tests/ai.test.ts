import { describe, expect, it, vi } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { parseDraft, providerText, createPrompt } = require('../electron/ai.cjs');

describe('AI provider adapters', () => {
  it.each([
    ['openai', { output: [{ content: [{ type: 'output_text', text: '{"text":"özet","items":[]}' }] }] }, 'https://api.openai.com/v1/responses'],
    ['anthropic', { content: [{ type: 'text', text: '{"text":"özet","items":[]}' }] }, 'https://api.anthropic.com/v1/messages'],
    ['gemini', { candidates: [{ content: { parts: [{ text: '{"text":"özet","items":[]}' }] } }] }, 'https://generativelanguage.googleapis.com/v1beta/models/test-model:generateContent'],
  ])('%s yanıtını çözer', async (provider, response, url) => {
    const fetcher = vi.fn(async (_url: string, _options: unknown) => ({ ok: true, json: async () => response }));
    const raw = await providerText({ provider, model: 'test-model', key: 'secret-value', prompt: 'test', fetcher });
    expect(parseDraft(raw)).toEqual({ text: 'özet', items: [] });
    expect(fetcher.mock.calls[0][0]).toBe(url);
    expect(JSON.stringify(fetcher.mock.calls[0][1])).toContain('secret-value');
  });

  it('hata, boş yanıt ve geçersiz taslağı reddeder', async () => {
    await expect(providerText({ provider: 'openai', model: 'm', key: 'k', prompt: 'p', fetcher: async () => ({ ok: false, status: 401 }) })).rejects.toThrow('401');
    await expect(providerText({ provider: 'gemini', model: 'm', key: 'k', prompt: 'p', fetcher: async () => ({ ok: true, json: async () => ({}) }) })).rejects.toThrow('boş');
    expect(() => parseDraft('{"text":"x","items":[9]}')).toThrow('taslak');
    expect(() => parseDraft('{"toolRequest":{"serverId":"s","name":"n","arguments":[]}}')).toThrow('araç');
  });

  it('iptal sinyalini sağlayıcıya geçirir ve kapsamı sınırlar', async () => {
    const controller = new AbortController(); controller.abort();
    await expect(providerText({ provider: 'openai', model: 'm', key: 'k', prompt: 'p', signal: controller.signal, fetcher: (_url: string, options: { signal: AbortSignal }) => { expect(options.signal.aborted).toBe(true); throw new DOMException('aborted', 'AbortError'); } })).rejects.toThrow();
    expect(() => createPrompt({ task: 'summary', scope: 'card', context: 'x'.repeat(35001) })).toThrow('geçersiz');
    expect(createPrompt({ task: 'triage', scope: 'triage', context: 'Talep ayrıntıları' })).toContain('Öncelik');
    expect(createPrompt({ task: 'project-update', scope: 'project', context: 'Proje durumu' })).toContain('risk');
  });
});
