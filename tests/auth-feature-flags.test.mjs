import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const accountControlSource = await readFile(new URL('../components/account-control.tsx', import.meta.url), 'utf8');

function loadAccountControlModule(spies = {}) {
  const transpiled = ts.transpileModule(accountControlSource, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  });

  const mod = { exports: {} };
  const fakeRequire = (id) => {
    if (id === 'react') return React;
    if (id === 'react/jsx-runtime') return require('react/jsx-runtime');
    if (id === 'lucide-react') {
      return new Proxy(
        {},
        {
          get: (_target, prop) =>
            function MockIcon() {
              return React.createElement('svg', { 'data-icon': String(prop) });
            },
        },
      );
    }
    if (id === 'react-dom') return { createPortal: (node) => node };
    if (id === '@/lib/auth-recovery.js' || id === './auth-recovery.js') return require('../lib/auth-recovery.js');
    if (id === '@/lib/error-safety.js' || id === './error-safety.js') return require('../lib/error-safety.js');
    if (id === '@/lib/supabase-browser') {
      const authRecovery = require('../lib/auth-recovery.js');
      const softLaunch = require('../lib/soft-launch.js');
      return {
        isSupabaseConfigured: () => !softLaunch.isSoftLaunchMode() && (spies.supabaseConfigured ?? true),
        isGoogleOAuthEnabled: () =>
          !softLaunch.isSoftLaunchMode() &&
          typeof process.env.NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH === 'string' &&
          process.env.NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH.trim() === 'true',
        isEmailAuthEnabled: () => !softLaunch.isSoftLaunchMode() && authRecovery.isEmailAuthFlagEnabled(),
        isSoftLaunchMode: () => softLaunch.isSoftLaunchMode(),
        getTurnstileSiteKey: () => authRecovery.getTurnstileSiteKey(),
        beginGoogleSignIn: spies.beginGoogleSignIn ?? (async () => {}),
        signInWithEmail: spies.signInWithEmail ?? (async () => ({ user: { id: 'u1', email: 'qa@example.com' } })),
        signUpWithEmail: spies.signUpWithEmail ?? (async () => ({ session: null, confirmationRequired: true })),
        requestPasswordReset: async () => {},
        updateAccountPassword: async () => {},
        signOut: spies.signOut ?? (async () => {}),
      };
    }
    return require(id);
  };

  const fn = new Function('exports', 'require', 'module', transpiled.outputText);
  fn(mod.exports, fakeRequire, mod);
  return mod.exports;
}

function renderDialogWithEnv({ googleFlag, emailFlag, language = 'en', session = null, supabaseConfigured = true }) {
  const prevGoogle = process.env.NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH;
  const prevEmail = process.env.NEXT_PUBLIC_ENABLE_EMAIL_AUTH;

  if (googleFlag === undefined) delete process.env.NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH;
  else process.env.NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH = googleFlag;

  if (emailFlag === undefined) delete process.env.NEXT_PUBLIC_ENABLE_EMAIL_AUTH;
  else process.env.NEXT_PUBLIC_ENABLE_EMAIL_AUTH = emailFlag;

  try {
    const { default: AccountControl } = loadAccountControlModule({ supabaseConfigured });
    return renderToStaticMarkup(
      React.createElement(AccountControl, {
        session,
        onAuthenticated: () => {},
        onSignedOut: () => {},
        language,
        initialOpen: true,
      }),
    );
  } finally {
    if (prevGoogle === undefined) delete process.env.NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH;
    else process.env.NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH = prevGoogle;

    if (prevEmail === undefined) delete process.env.NEXT_PUBLIC_ENABLE_EMAIL_AUTH;
    else process.env.NEXT_PUBLIC_ENABLE_EMAIL_AUTH = prevEmail;
  }
}

test('source statically references NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH and NEXT_PUBLIC_ENABLE_EMAIL_AUTH for Next.js build inlining', () => {
  assert.match(accountControlSource, /process\.env\.NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH/);
  assert.match(accountControlSource, /process\.env\.NEXT_PUBLIC_ENABLE_EMAIL_AUTH/);
});

test('Scenario 1: Google false / Email false hides both methods, keeps guest mode, and renders localized notice', () => {
  const htmlEn = renderDialogWithEnv({ googleFlag: 'false', emailFlag: 'false', language: 'en' });
  assert.doesNotMatch(htmlEn, /Continue with Google/);
  assert.doesNotMatch(htmlEn, /type="email"/);
  assert.doesNotMatch(htmlEn, /type="password"/);
  assert.doesNotMatch(htmlEn, /auth-divider/);
  assert.match(htmlEn, /Account sign-in is currently unavailable in this environment\. Guest Jaap remains available\./);
  assert.match(htmlEn, /Your account is optional\. Guest Jaap remains available\./);
  assert.match(htmlEn, /You are using guest mode\./);

  const htmlHi = renderDialogWithEnv({ googleFlag: 'false', emailFlag: 'false', language: 'hi' });
  assert.match(htmlHi, /इस वातावरण में अभी खाता साइन-इन उपलब्ध नहीं है। अतिथि जाप हमेशा उपलब्ध है।/);

  const htmlGu = renderDialogWithEnv({ googleFlag: 'false', emailFlag: 'false', language: 'gu' });
  assert.match(htmlGu, /આ વાતાવરણમાં હાલ એકાઉન્ટ સાઇન-ઇન ઉપલબ્ધ નથી\. ગેસ્ટ જાપ હંમેશાં ઉપલબ્ધ છે\./);
});

test('Scenario 2: Google true / Email false renders Google OAuth only and hides email controls', () => {
  const html = renderDialogWithEnv({ googleFlag: 'true', emailFlag: 'false' });
  assert.match(html, /Continue with Google/);
  assert.doesNotMatch(html, /type="email"/);
  assert.doesNotMatch(html, /type="password"/);
  assert.doesNotMatch(html, /auth-divider/);
  assert.doesNotMatch(html, /Create account/);
  assert.match(html, /You are using guest mode\./);
});

test('Scenario 3: Google false / Email true renders Email/Password controls only and hides Google button', () => {
  const html = renderDialogWithEnv({ googleFlag: 'false', emailFlag: 'true' });
  assert.doesNotMatch(html, /Continue with Google/);
  assert.doesNotMatch(html, /auth-divider/);
  assert.match(html, /type="email"/);
  assert.match(html, /type="password"/);
  assert.match(html, /New here\? Create an account/);
  assert.match(html, /You are using guest mode\./);
});

test('Scenario 4: Google true / Email true preserves both auth methods and divider', () => {
  const html = renderDialogWithEnv({ googleFlag: 'true', emailFlag: 'true' });
  assert.match(html, /Continue with Google/);
  assert.match(html, /auth-divider/);
  assert.match(html, /type="email"/);
  assert.match(html, /type="password"/);
  assert.match(html, /New here\? Create an account/);
  assert.match(html, /You are using guest mode\./);
});

test('Scenarios 5 & 6: missing Google or Email flags fail closed to disabled', () => {
  const mod = loadAccountControlModule();
  assert.deepEqual(mod.resolveAuthFlags(undefined, 'true'), {
    googleOAuthEnabled: false,
    emailAuthEnabled: true,
  });
  assert.deepEqual(mod.resolveAuthFlags('true', undefined), {
    googleOAuthEnabled: true,
    emailAuthEnabled: false,
  });
  assert.deepEqual(mod.resolveAuthFlags(undefined, undefined), {
    googleOAuthEnabled: false,
    emailAuthEnabled: false,
  });

  const html = renderDialogWithEnv({ googleFlag: undefined, emailFlag: undefined });
  assert.doesNotMatch(html, /Continue with Google/);
  assert.doesNotMatch(html, /type="email"/);
  assert.match(html, /Account sign-in is currently unavailable in this environment\./);
});

test('Scenario 7: empty and invalid flag values always fail closed', () => {
  const mod = loadAccountControlModule();
  const invalidValues = [undefined, '', '   ', 'false', 'FALSE', '0', '1', 'yes', 'on', 'TRUE', 'True', 'enabled'];
  for (const val of invalidValues) {
    assert.equal(mod.isAuthFlagEnabled(val), false, `Expected "${String(val)}" to fail closed`);
    assert.deepEqual(mod.resolveAuthFlags(val, val), {
      googleOAuthEnabled: false,
      emailAuthEnabled: false,
    });
  }
  assert.equal(mod.isAuthFlagEnabled('true'), true);
});

test('Scenario 8: guest mode remains available in every combination and existing signed-in session keeps sign-out intact', () => {
  const combos = [
    ['false', 'false'],
    ['true', 'false'],
    ['false', 'true'],
    ['true', 'true'],
  ];
  for (const [googleFlag, emailFlag] of combos) {
    const html = renderDialogWithEnv({ googleFlag, emailFlag });
    assert.match(html, /Your account is optional\. Guest Jaap remains available\./);
    assert.match(html, /You are using guest mode\./);
  }

  const signedInHtml = renderDialogWithEnv({
    googleFlag: 'false',
    emailFlag: 'false',
    session: { user: { id: 'qa-user', email: 'qa@example.com' } },
  });
  assert.match(signedInHtml, /qa@example\.com/);
  assert.match(signedInHtml, /Sign out/);
});

test('Scenarios 9 & 10: disabled Google and Email actions cannot initiate underlying auth calls', async () => {
  let googleCalls = 0;
  let emailCalls = 0;
  const mod = loadAccountControlModule({
    beginGoogleSignIn: async () => {
      googleCalls += 1;
    },
  });

  await assert.rejects(
    () =>
      mod.attemptGoogleSignIn(false, async () => {
        googleCalls += 1;
      }),
    /Google sign-in is disabled/i,
  );
  assert.equal(googleCalls, 0);

  await assert.rejects(
    () =>
      mod.attemptEmailAuth(false, async () => {
        emailCalls += 1;
        return null;
      }),
    /Email sign-in is disabled/i,
  );
  assert.equal(emailCalls, 0);

  await mod.attemptGoogleSignIn(true, async () => {
    googleCalls += 1;
  });
  assert.equal(googleCalls, 1);

  await mod.attemptEmailAuth(true, async () => {
    emailCalls += 1;
    return 'ok';
  });
  assert.equal(emailCalls, 1);
});
