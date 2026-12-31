import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import ts from 'typescript';
import * as healthModule from '../lib/supabase-health.js';

const require = createRequire(import.meta.url);
const browserSource = await readFile(new URL('../lib/supabase-browser.ts', import.meta.url), 'utf8');
const publicSource = await readFile(new URL('../lib/supabase-public.ts', import.meta.url), 'utf8');
const healthSource = await readFile(new URL('../lib/supabase-health.js', import.meta.url), 'utf8');
const healthRouteSource = await readFile(new URL('../app/api/health/route.ts', import.meta.url), 'utf8');
const siteUrlSource = await readFile(new URL('../lib/site-url.js', import.meta.url), 'utf8');

function loadTsModule(source, { createClientMock } = {}) {
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  });

  const mod = { exports: {} };
  const fakeRequire = (id) => {
    if (id === '@/lib/supabase-health.js' || id === './supabase-health.js') return healthModule;
    if (id.startsWith('@/lib/') || id.startsWith('./')) {
      const file = id.replace(/^@\/lib\/|^\.\//, '');
      return require(`../lib/${file}`);
    }
    if (id === '@supabase/supabase-js') {
      return {
        createClient: createClientMock ?? ((url, key, opts) => ({ url, key, opts })),
      };
    }
    return require(id);
  };

  const fn = new Function('exports', 'require', 'module', transpiled.outputText);
  fn(mod.exports, fakeRequire, mod);
  return mod.exports;
}

function withSupabaseEnv(vars, run) {
  const keys = [
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
  ];
  const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]));

  for (const k of keys) {
    if (vars[k] === undefined) delete process.env[k];
    else process.env[k] = vars[k];
  }

  return Promise.resolve()
    .then(run)
    .finally(() => {
      for (const k of keys) {
        if (saved[k] === undefined) delete process.env[k];
        else process.env[k] = saved[k];
      }
    });
}

test('Scenario 1-7: resolveSupabasePublicKey and resolveSupabasePublicConfig handle all key and URL combinations', async () => {
  const testUrl = 'https://synthetic.supabase.co';
  const anonKey = 'synthetic-anon-key-1';
  const pubKey = 'synthetic-publishable-key-2';

  // 1. ANON_KEY only
  await withSupabaseEnv(
    { NEXT_PUBLIC_SUPABASE_URL: testUrl, NEXT_PUBLIC_SUPABASE_ANON_KEY: anonKey, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: undefined },
    () => {
      assert.equal(healthModule.resolveSupabasePublicKey(), anonKey);
      assert.equal(healthModule.resolveSupabasePublicConfig().configured, true);
    },
  );

  // 2. PUBLISHABLE_KEY only
  await withSupabaseEnv(
    { NEXT_PUBLIC_SUPABASE_URL: testUrl, NEXT_PUBLIC_SUPABASE_ANON_KEY: undefined, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: pubKey },
    () => {
      assert.equal(healthModule.resolveSupabasePublicKey(), pubKey);
      assert.equal(healthModule.resolveSupabasePublicConfig().configured, true);
    },
  );

  // 3. Both keys present -> ANON_KEY takes priority
  await withSupabaseEnv(
    { NEXT_PUBLIC_SUPABASE_URL: testUrl, NEXT_PUBLIC_SUPABASE_ANON_KEY: anonKey, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: pubKey },
    () => {
      assert.equal(healthModule.resolveSupabasePublicKey(), anonKey);
      assert.equal(healthModule.resolveSupabasePublicConfig().key, anonKey);
    },
  );

  // 4. Neither key present -> unavailable / fail closed
  await withSupabaseEnv(
    { NEXT_PUBLIC_SUPABASE_URL: testUrl, NEXT_PUBLIC_SUPABASE_ANON_KEY: undefined, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: undefined },
    () => {
      assert.equal(healthModule.resolveSupabasePublicKey(), '');
      assert.equal(healthModule.resolveSupabasePublicConfig().configured, false);
    },
  );

  // 5. URL missing -> unavailable / fail closed
  await withSupabaseEnv(
    { NEXT_PUBLIC_SUPABASE_URL: undefined, NEXT_PUBLIC_SUPABASE_ANON_KEY: anonKey, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: pubKey },
    () => {
      assert.equal(healthModule.resolveSupabasePublicConfig().configured, false);
    },
  );

  // 6. Empty ANON_KEY with valid PUBLISHABLE_KEY -> fallback works
  await withSupabaseEnv(
    { NEXT_PUBLIC_SUPABASE_URL: testUrl, NEXT_PUBLIC_SUPABASE_ANON_KEY: '   ', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: `  ${pubKey}  ` },
    () => {
      assert.equal(healthModule.resolveSupabasePublicKey(), pubKey);
      assert.equal(healthModule.resolveSupabasePublicConfig().configured, true);
    },
  );

  // 7. Empty both keys -> unavailable
  await withSupabaseEnv(
    { NEXT_PUBLIC_SUPABASE_URL: testUrl, NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: '' },
    () => {
      assert.equal(healthModule.resolveSupabasePublicKey(), '');
      assert.equal(healthModule.resolveSupabasePublicConfig().configured, false);
    },
  );
});

test('Scenario 8 & browser client: lib/supabase-browser initializes with ANON_KEY, falls back to PUBLISHABLE_KEY, and fails closed cleanly', async () => {
  const captured = [];
  const browserMod = loadTsModule(browserSource, {
    createClientMock: (url, key, opts) => {
      captured.push({ url, key, flowType: opts?.auth?.flowType });
      return { url, key };
    },
  });

  const testUrl = 'https://synthetic.supabase.co';
  const anonKey = 'synthetic-anon-browser';
  const pubKey = 'synthetic-publishable-browser';

  await withSupabaseEnv(
    { NEXT_PUBLIC_SUPABASE_URL: testUrl, NEXT_PUBLIC_SUPABASE_ANON_KEY: undefined, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: pubKey },
    () => {
      assert.equal(browserMod.isSupabaseConfigured(), true);
      const client = browserMod.getSupabaseBrowserClient();
      assert.ok(client);
      assert.equal(captured.at(-1).key, pubKey);
      assert.equal(captured.at(-1).flowType, 'pkce');
    },
  );

  await withSupabaseEnv(
    { NEXT_PUBLIC_SUPABASE_URL: testUrl, NEXT_PUBLIC_SUPABASE_ANON_KEY: anonKey, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: pubKey },
    () => {
      assert.equal(browserMod.isSupabaseConfigured(), true);
      const client = browserMod.getSupabaseBrowserClient();
      assert.ok(client);
      assert.equal(captured.at(-1).key, anonKey);
    },
  );

  await withSupabaseEnv(
    { NEXT_PUBLIC_SUPABASE_URL: testUrl, NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: '' },
    () => {
      assert.equal(browserMod.isSupabaseConfigured(), false);
      assert.equal(browserMod.getSupabaseBrowserClient(), null);
    },
  );

  await withSupabaseEnv(
    { NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: anonKey, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: pubKey },
    () => {
      assert.equal(browserMod.isSupabaseConfigured(), false);
      assert.equal(browserMod.getSupabaseBrowserClient(), null);
    },
  );
});

test('Scenario 9: health check and /api/health use shared dual-key resolution without exposing privileged keys', async () => {
  const seenAuth = [];
  const fakeFetch = async (_input, init = {}) => {
    seenAuth.push(init.headers?.apikey);
    return new Response(JSON.stringify({ external: {} }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  await withSupabaseEnv(
    {
      NEXT_PUBLIC_SUPABASE_URL: 'https://synthetic.supabase.co',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: '',
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'synthetic-health-pub',
    },
    async () => {
      const result = await healthModule.checkSupabaseHealth({ fetchImpl: fakeFetch });
      assert.equal(result.schemaStatus, 'ready');
      assert.equal(seenAuth[0], 'synthetic-health-pub');
    },
  );

  await withSupabaseEnv(
    {
      NEXT_PUBLIC_SUPABASE_URL: 'https://synthetic.supabase.co',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: undefined,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: undefined,
    },
    async () => {
      const result = await healthModule.checkSupabaseHealth({ fetchImpl: fakeFetch });
      assert.equal(result.configured, false);
      assert.equal(result.schemaStatus, 'invalid_config');
    },
  );

  assert.match(healthRouteSource, /checkSupabaseHealth\(\)/);
});

test('Scenario 10: public client uses dual-key resolution and never references privileged keys or breaks Option 3A', async () => {
  const publicMod = loadTsModule(publicSource);
  const originalFetch = globalThis.fetch;
  const seenApiKeys = [];

  globalThis.fetch = async (_input, init = {}) => {
    seenApiKeys.push(init.headers?.apikey);
    return new Response(
      JSON.stringify({ total_jaap: 108, total_mala: 1, total_jyoti: 1, today_jaap: 108, participants: 1 }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  };

  try {
    await withSupabaseEnv(
      {
        NEXT_PUBLIC_SUPABASE_URL: 'https://synthetic.supabase.co',
        NEXT_PUBLIC_SUPABASE_ANON_KEY: '',
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'synthetic-public-pub',
      },
      async () => {
        const res = await publicMod.fetchGlobalJaapTotals();
        assert.equal(res.configured, true);
        assert.equal(res.totals?.total_jaap, 108);
        assert.equal(seenApiKeys.at(-1), 'synthetic-public-pub');
      },
    );

    await withSupabaseEnv(
      {
        NEXT_PUBLIC_SUPABASE_URL: 'https://synthetic.supabase.co',
        NEXT_PUBLIC_SUPABASE_ANON_KEY: 'synthetic-public-anon',
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'synthetic-public-pub',
      },
      async () => {
        const res = await publicMod.fetchGlobalJaapTotals();
        assert.equal(res.configured, true);
        assert.equal(seenApiKeys.at(-1), 'synthetic-public-anon');
      },
    );

    await withSupabaseEnv(
      {
        NEXT_PUBLIC_SUPABASE_URL: 'https://synthetic.supabase.co',
        NEXT_PUBLIC_SUPABASE_ANON_KEY: '',
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: '',
      },
      async () => {
        const res = await publicMod.fetchGlobalJaapTotals();
        assert.deepEqual(res, { configured: false, totals: null, message: 'not_configured' });
      },
    );
  } finally {
    globalThis.fetch = originalFetch;
  }

  for (const src of [browserSource, publicSource, healthSource]) {
    assert.doesNotMatch(src, /SERVICE_ROLE|SUPABASE_SECRET|sb_secret_|DATABASE_URL/);
  }
  assert.match(browserSource, /resolveSupabasePublicConfig/);
  assert.match(publicSource, /resolveSupabasePublicConfig/);
  assert.match(siteUrlSource, /process\.env\.NEXT_PUBLIC_SITE_URL/);
});
