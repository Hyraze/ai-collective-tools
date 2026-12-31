import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildArdManifest, buildMcpServerCard } from './ard.mjs';
import { createTextHandler } from './text-handler.mjs';

function response() {
  return {
    headers: {},
    setHeader(k, v) {
      this.headers[k] = v;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    send(body) {
      this.body = body;
      return this;
    },
    end() {
      return this;
    },
  };
}

describe('ARD manifest', () => {
  const manifest = JSON.parse(buildArdManifest());

  it('carries specVersion, a closed host object and entries', () => {
    expect(manifest.specVersion).toBe('1.0');
    expect(Object.keys(manifest.host).sort()).toEqual([
      'displayName',
      'documentationUrl',
      'identifier',
      'logoUrl',
    ]);
    expect(manifest.entries.length).toBeGreaterThanOrEqual(6);
    expect(manifest).not.toHaveProperty('collections');
  });

  it('every entry satisfies the ARD entry schema', () => {
    for (const e of manifest.entries) {
      expect(e.identifier).toMatch(
        /^urn:air:collectiveai\.tools:[a-z-]+:[a-z-]+$/
      );
      expect(e.displayName).toBeTruthy();
      expect(e.type).toMatch(/^[a-z]+\/[a-z0-9.+-]+(;.*)?$/);
      expect(Boolean(e.url) !== Boolean(e.data)).toBe(true);
      expect(e.url).toMatch(/^https:\/\/collectiveai\.tools\//);
      expect(e.representativeQueries.length).toBeGreaterThanOrEqual(2);
      expect(e.representativeQueries.length).toBeLessThanOrEqual(5);
    }
  });

  it('lists the MCP server first with recommend_tools capability', () => {
    const [mcp] = manifest.entries;
    expect(mcp.type).toBe('application/mcp-server-card+json');
    expect(mcp.url).toBe(
      'https://collectiveai.tools/.well-known/mcp-server-card.json'
    );
    expect(mcp.capabilities[0]).toBe('recommend_tools');
    expect(mcp.description).toContain('https://collectiveai.tools/mcp');
  });

  it('lists openapi, agents, llms, guides and sitemap resources', () => {
    const urls = manifest.entries.map(e => e.url);
    expect(urls).toContain('https://collectiveai.tools/openapi.json');
    expect(urls).toContain('https://collectiveai.tools/agents');
    expect(urls).toContain('https://collectiveai.tools/llms.txt');
    expect(urls).toContain('https://collectiveai.tools/guides');
    expect(urls).toContain('https://collectiveai.tools/sitemap.xml');
  });
});

describe('MCP server card', () => {
  it('names the server and its streamable-http remote', () => {
    const card = JSON.parse(buildMcpServerCard());
    expect(card.name).toBe('io.github.hanishrao/collective-ai-tools');
    expect(card.version).toBeTruthy();
    expect(card.description).toContain('recommend_tools');
    expect(card.remotes).toEqual([
      { type: 'streamable-http', url: 'https://collectiveai.tools/mcp' },
    ]);
  });
});

describe('ARD serving', () => {
  it.each([
    ['ai-catalog', 'application/ai-catalog+json; charset=utf-8'],
    ['ard', 'application/ai-catalog+json; charset=utf-8'],
    ['mcp-server-card', 'application/mcp-server-card+json; charset=utf-8'],
  ])('serves kind=%s as JSON, not SPA HTML', async (kind, contentType) => {
    const res = response();
    await createTextHandler()({ method: 'GET', query: { kind } }, res);
    expect(res.statusCode).toBe(200);
    expect(res.headers['Content-Type']).toBe(contentType);
    expect(() => JSON.parse(res.body)).not.toThrow();
    expect(res.body).not.toContain('<!DOCTYPE');
  });

  it('serves identical bytes at both manifest paths', async () => {
    const bodies = [];
    for (const kind of ['ai-catalog', 'ard']) {
      const res = response();
      await createTextHandler()({ method: 'GET', query: { kind } }, res);
      bodies.push(res.body);
    }
    expect(bodies[0]).toBe(bodies[1]);
  });

  it('routes both well-known paths before the SPA fallback', () => {
    const config = JSON.parse(readFileSync('vercel.json', 'utf8'));
    const index = source =>
      config.rewrites.findIndex(r => r.source === source);
    for (const [source, kind] of [
      ['/.well-known/ai-catalog.json', 'ai-catalog'],
      ['/.well-known/ard.json', 'ard'],
      ['/.well-known/mcp-server-card.json', 'mcp-server-card'],
    ]) {
      expect(index(source)).toBeGreaterThanOrEqual(0);
      expect(index(source)).toBeLessThan(index('/(.*)'));
      expect(config.rewrites[index(source)].destination).toBe(
        `/api/render-text?kind=${kind}`
      );
    }
  });

  it('advertises the manifest in the head and robots.txt', () => {
    const html = readFileSync('index.html', 'utf8');
    expect(html).toContain(
      '<link rel="ai-catalog" type="application/ai-catalog+json" href="/.well-known/ai-catalog.json" />'
    );
    expect(html).toContain(
      '<link rel="ard" type="application/ai-catalog+json" href="/.well-known/ard.json" />'
    );
    expect(readFileSync('public/robots.txt', 'utf8')).toContain(
      'Agentmap: https://collectiveai.tools/.well-known/ard.json'
    );
  });
});
