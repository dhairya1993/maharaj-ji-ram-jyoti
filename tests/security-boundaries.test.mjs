import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { fetchPublicGlobalJaapTotals } from '../lib/soft-launch.js';
import { toSafeUserError } from '../lib/error-safety.js';

const migrationsDir = new URL('../supabase/migrations/', import.meta.url);
const migrationFiles = (await readdir(migrationsDir)).filter((name) => name.endsWith('.sql')).sort();
const migrationContents = await Promise.all(
  migrationFiles.map(async (file) => ({
    file,
    sql: await readFile(new URL(file, migrationsDir), 'utf8'),
  })),
);

const finalDualModeSql = migrationContents.find((m) => m.file === '20261219180000_dual_mode_cloud_jaap.sql')?.sql ?? '';
const wallSql = migrationContents.find((m) => m.file === '0004_sankalp_wall_privacy.sql')?.sql ?? '';
const appUi = await readFile(new URL('../components/ram-jyoti-app.tsx', import.meta.url), 'utf8');
const phaseFiveUi = await readFile(new URL('../components/phase-five-tools.tsx', import.meta.url), 'utf8');
const phaseSixUi = await readFile(new URL('../components/phase-six-admin.tsx', import.meta.url), 'utf8');

/**
 * Extracts the final CREATE OR REPLACE FUNCTION block for a given function name
 * across ordered migrations so superseded historical definitions are not misread.
 */
function getLatestFunctionBlock(fnName) {
  let latest = null;
  const pattern = new RegExp(
    `create\\s+or\\s+replace\\s+function\\s+public\\.${fnName}\\s*\\([\\s\\S]*?\\$\\$;`,
    'gi',
  );
  for (const item of migrationContents) {
    const matches = item.sql.match(pattern);
    if (matches && matches.length > 0) {
      latest = { file: item.file, sql: matches[matches.length - 1] };
    }
  }
  return latest;
}

test('Public RPC get_global_jaap_totals() returns aggregate metrics only with zero user PII or anonymous rows', async () => {
  const globalFn = getLatestFunctionBlock('get_global_jaap_totals');
  assert.ok(globalFn, 'get_global_jaap_totals must be defined in migrations');
  assert.equal(globalFn.file, '20261219180000_dual_mode_cloud_jaap.sql');

  for (const key of ['total_jaap', 'total_mala', 'total_jyoti', 'today_jaap', 'participants']) {
    assert.match(globalFn.sql, new RegExp(`'${key}'`));
  }
  assert.match(globalFn.sql, /coalesce\(s\.is_anonymous_owner,\s*false\)\s*=\s*false/i);
  assert.doesNotMatch(globalFn.sql, /email|display_name|entry_text|raw_user_meta_data|app_metadata|jaap_events/i);
  assert.doesNotMatch(globalFn.sql, /jsonb_build_object\([^)]*'user_id'/i);
  assert.match(globalFn.sql, /security\s+definer/i);
  assert.match(globalFn.sql, /set\s+search_path\s*=\s*public,\s*pg_temp/i);
  assert.match(finalDualModeSql, /revoke\s+all\s+on\s+function\s+public\.get_global_jaap_totals\(\)\s+from\s+public;/i);
  assert.match(finalDualModeSql, /grant\s+execute\s+on\s+function\s+public\.get_global_jaap_totals\(\)\s+to\s+anon,\s*authenticated;/i);

  // Runtime data minimization: extra PII or negative/unexpected fields returned by transport are stripped cleanly.
  const result = await fetchPublicGlobalJaapTotals({
    url: 'https://tbxnnhmkwtohcxlwhzza.supabase.co',
    anonKey: 'sb_publishable_test_only',
    softLaunch: 'false',
    fetchImpl: async () =>
      new Response(
        JSON.stringify({
          total_jaap: 216,
          total_mala: 2,
          total_jyoti: 2,
          today_jaap: 108,
          participants: 1,
          user_id: '00000000-0000-0000-0000-000000000001',
          email: 'private@example.com',
          pending_entries: [{ entry_text: 'hidden' }],
          bad_count: -5,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
  });

  assert.equal(result.configured, true);
  assert.deepEqual(Object.keys(result.totals).sort(), [
    'participants',
    'today_jaap',
    'total_jaap',
    'total_jyoti',
    'total_mala',
  ]);
  assert.equal('user_id' in result.totals, false);
  assert.equal('email' in result.totals, false);
  assert.equal('pending_entries' in result.totals, false);
});

test('Public RPC get_approved_ram_wall() minimizes output columns and never leaks pending/rejected rows or user_id', () => {
  const wallFnMatch = wallSql.match(/create\s+or\s+replace\s+function\s+public\.get_approved_ram_wall\(\)[\s\S]*?\$\$;/i);
  assert.ok(wallFnMatch, 'get_approved_ram_wall must be defined in 0004_sankalp_wall_privacy.sql');
  const fnSql = wallFnMatch[0];

  assert.match(fnSql, /returns\s+table\s*\(\s*id\s+uuid,\s*entry_text\s+text,\s*created_at\s+timestamptz\s*\)/i);
  assert.match(fnSql, /where\s+w\.status\s*=\s*'approved'/i);
  assert.match(fnSql, /security\s+definer/i);
  assert.match(fnSql, /set\s+search_path\s*=\s*public,\s*pg_temp/i);
  const selectListMatch = fnSql.match(/select\s+([\s\S]*?)\s+from\s+public\.ram_wall_submissions/i);
  assert.ok(selectListMatch, 'Expected SELECT projection from public.ram_wall_submissions');
  assert.doesNotMatch(selectListMatch[1], /\b(user_id|status|moderated_at|email|display_name)\b/i);
  assert.match(wallSql, /revoke\s+all\s+on\s+function\s+public\.get_approved_ram_wall\(\)\s+from\s+public;/i);
  assert.match(wallSql, /grant\s+execute\s+on\s+function\s+public\.get_approved_ram_wall\(\)\s+to\s+anon,\s*authenticated;/i);
});

test('All 15 SECURITY DEFINER functions pin search_path and never rely on user_metadata for authorization', () => {
  const allSecurityDefinerFunctions = [
    'handle_new_ram_jyoti_user',
    'get_global_jaap_totals',
    'get_approved_ram_wall',
    'record_jaap_batch',
    'record_one_jaap',
    'reset_current_mala',
    'import_guest_jaap_snapshot',
    'transfer_guest_jaap_to_account',
    'delete_my_personal_seva_data',
    'start_my_sankalp',
    'end_my_sankalp',
    'submit_ram_wall_entry',
    'get_my_ram_wall_submissions',
    'get_pending_ram_wall_entries',
    'moderate_ram_wall_entry',
  ];

  for (const name of allSecurityDefinerFunctions) {
    const block = getLatestFunctionBlock(name) ?? (name === 'get_approved_ram_wall' ? { file: '0004', sql: wallSql.match(/create\s+or\s+replace\s+function\s+public\.get_approved_ram_wall\(\)[\s\S]*?\$\$;/i)?.[0] ?? '' } : null);
    assert.ok(block && block.sql, `Missing SQL definition for ${name}`);
    assert.match(block.sql, /security\s+definer/i, `${name} must declare SECURITY DEFINER`);
    assert.match(block.sql, /set\s+search_path\s*=\s*public,\s*pg_temp/i, `${name} must pin search_path = public, pg_temp`);
  }

  for (const { file, sql } of migrationContents) {
    // Only non-authorization display_name fallback in profile bootstrap may touch raw_user_meta_data.
    const roleMatches = sql.match(/user_metadata[^;\n]*(admin|role)/gi);
    assert.equal(roleMatches, null, `${file} must never inspect user_metadata for role or admin decisions`);
  }
});

test('Negative authz contract: unauthenticated, anonymous, cross-user, and non-admin callers are blocked across restricted RPCs', () => {
  // 1. Trigger function is never callable via public/anon/authenticated APIs.
  assert.match(finalDualModeSql, /revoke\s+all\s+on\s+function\s+public\.handle_new_ram_jyoti_user\(\)\s+from\s+public,\s*anon,\s*authenticated;/i);

  // 2. All 12 non-public RPCs revoke anon & public EXECUTE and verify auth.uid().
  const authenticatedOnlySignatures = [
    'record_jaap_batch\\(uuid,\\s*integer,\\s*date\\)',
    'record_one_jaap\\(uuid\\)',
    'reset_current_mala\\(\\)',
    'import_guest_jaap_snapshot\\(uuid,\\s*jsonb\\)',
    'transfer_guest_jaap_to_account\\(uuid,\\s*uuid,\\s*jsonb,\\s*text,\\s*jsonb\\)',
    'delete_my_personal_seva_data\\(\\)',
    'start_my_sankalp\\(integer\\)',
    'end_my_sankalp\\(\\)',
    'submit_ram_wall_entry\\(text\\)',
    'get_my_ram_wall_submissions\\(\\)',
    'get_pending_ram_wall_entries\\(\\)',
    'moderate_ram_wall_entry\\(uuid,\\s*text\\)',
  ];
  for (const sig of authenticatedOnlySignatures) {
    assert.match(
      finalDualModeSql,
      new RegExp(`revoke\\s+all\\s+on\\s+function\\s+public\\.${sig}\\s+from\\s+public,\\s*anon;`, 'i'),
      `${sig} must revoke EXECUTE from public and anon`,
    );
    assert.match(
      finalDualModeSql,
      new RegExp(`grant\\s+execute\\s+on\\s+function\\s+public\\.${sig}\\s+to\\s+authenticated;`, 'i'),
      `${sig} must grant EXECUTE to authenticated`,
    );
  }

  // 3. Anonymous JWTs (is_anonymous = true) are rejected (42501) from registered-only RPCs and restricted by RLS.
  for (const fnName of [
    'transfer_guest_jaap_to_account',
    'start_my_sankalp',
    'end_my_sankalp',
    'submit_ram_wall_entry',
    'get_my_ram_wall_submissions',
    'get_pending_ram_wall_entries',
    'moderate_ram_wall_entry',
  ]) {
    const fn = getLatestFunctionBlock(fnName);
    assert.ok(fn, `${fnName} must exist`);
    assert.match(fn.sql, /is_anonymous/, `${fnName} must check JWT is_anonymous`);
    assert.match(fn.sql, /errcode\s*=\s*'42501'/, `${fnName} must fail closed with SQLSTATE 42501`);
  }

  // 4. Cross-user protection: guest transfer refuses non-anonymous source accounts & already-claimed guests.
  const transferFn = getLatestFunctionBlock('transfer_guest_jaap_to_account');
  assert.match(transferFn.sql, /if\s+p_source_user_id\s*=\s*v_user\s+then/i);
  assert.match(transferFn.sql, /select\s+u\.is_anonymous\s+into\s+v_source_is_anon\s+from\s+auth\.users\s+u\s+where\s+u\.id\s*=\s*p_source_user_id/i);
  assert.match(transferFn.sql, /if\s+v_source_is_anon\s+is\s+distinct\s+from\s+true\s+then/i);
  assert.match(transferFn.sql, /Guest session has already been transferred to another account/i);

  // 5. Non-admin enforcement uses strictly app_metadata.role = 'admin'.
  for (const adminFnName of ['get_pending_ram_wall_entries', 'moderate_ram_wall_entry']) {
    const adminFn = getLatestFunctionBlock(adminFnName);
    assert.match(adminFn.sql, /auth\.jwt\(\)\s*->\s*'app_metadata'\s*->>\s*'role',\s*''\)\s*<>\s*'admin'/i);
    assert.doesNotMatch(adminFn.sql, /user_metadata/i);
  }
});

test('Client UI enforces anonymous-session UI isolation and strips sensitive details in error messages', () => {
  assert.match(appUi, /registeredSession = isRegisteredSession\(session\) \? session : null/);
  assert.match(appUi, /<PhaseFiveTools language=\{language\} session=\{registeredSession\}/);
  assert.match(appUi, /<PhaseSixAdmin language=\{language\} session=\{registeredSession\} \/>/);
  assert.match(phaseFiveUi, /if\s*\(!session\s*\|\|\s*!isValidSankalpTarget\(target\)\)\s*return;/);
  assert.match(phaseSixUi, /error\.code\s*===\s*'42501'\s*\?\s*t\.denied/);

  // Safe error helper must mask raw database/JWT errors with fallback user text.
  const leaked = toSafeUserError(
    { code: '42501', message: 'new row violates row-level security policy for relation "jaap_stats" eyJhbGciOiJIUzI1NiJ9.payload' },
    'Access denied.',
  );
  assert.equal(leaked, 'Access denied.');
});

test('Phase 17A.24 migration optimizes all 15 RLS policies using initplan subselects without weakening conditions', () => {
  const rlsOptSql = migrationContents.find((m) => m.file === '20261222181500_optimize_rls_initplan.sql')?.sql ?? '';
  assert.ok(rlsOptSql, '20261222181500_optimize_rls_initplan.sql must exist');

  const expectedPolicies = [
    'profiles_select_own',
    'profiles_insert_own',
    'profiles_update_own',
    'jaap_stats_select_own',
    'jaap_events_select_own',
    'daily_stats_select_own',
    'mala_select_own',
    'jaap_sync_batches_select_own',
    'sankalp_select_own',
    'guest_imports_select_own',
    'sankalp_plans_select_own',
    'ram_wall_select_own',
    'sankalp_plans_registered_only',
    'ram_wall_registered_only',
    'guest_imports_registered_only',
  ];

  for (const policyName of expectedPolicies) {
    assert.match(rlsOptSql, new RegExp(`drop policy if exists "${policyName}"`, 'i'), `Missing idempotent drop for ${policyName}`);
    assert.match(rlsOptSql, new RegExp(`create policy "${policyName}"`, 'i'), `Missing create policy for ${policyName}`);
  }

  // Every auth.uid() and auth.jwt() inside executable SQL (ignoring comment lines) must be wrapped as (select auth.<fn>()).
  const nonCommentSql = rlsOptSql
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n');
  const bareUidMatches = nonCommentSql.match(/(?<!\(select\s)auth\.uid\(\)/gi);
  const bareJwtMatches = nonCommentSql.match(/(?<!\(select\s)auth\.jwt\(\)/gi);
  assert.equal(bareUidMatches, null, 'All auth.uid() calls must be wrapped as (select auth.uid())');
  assert.equal(bareJwtMatches, null, 'All auth.jwt() calls must be wrapped as (select auth.jwt())');
  assert.equal((nonCommentSql.match(/as restrictive/gi) ?? []).length, 3);
  assert.doesNotMatch(nonCommentSql, /disable row level security|drop table|truncate\b/i);
});
