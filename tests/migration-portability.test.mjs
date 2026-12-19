import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';

const migrationsDir = new URL('../supabase/migrations/', import.meta.url);
const files = (await readdir(migrationsDir)).filter((name) => name.endsWith('.sql')).sort();

test('all migration filenames have unique numeric version prefixes', () => {
  const versions = files.map((file) => {
    const match = file.match(/^(\d+)_/);
    assert.ok(match, `Migration ${file} must start with numeric version prefix`);
    return match[1];
  });
  assert.equal(new Set(versions).size, versions.length);
  assert.equal(files.includes('0009_fix_guest_import_date_regex.sql'), true);
  assert.equal(files.includes('20261214181054_fix_guest_import_jsonb_key_count.sql'), true);
  assert.equal(files.includes('20261218201500_consolidate_guest_import_rpc.sql'), true);
});

test('final lexicographical migration defining import_guest_jaap_snapshot preserves both PG17 and regex fixes', async () => {
  const contents = await Promise.all(
    files.map(async (file) => ({
      file,
      sql: await readFile(new URL(file, migrationsDir), 'utf8'),
    })),
  );

  const defining = contents.filter((item) => /create\s+or\s+replace\s+function\s+public\.import_guest_jaap_snapshot\s*\(/i.test(item.sql));
  assert.equal(defining.length > 0, true);
  const last = defining[defining.length - 1];

  assert.equal(last.file, '20261218201500_consolidate_guest_import_rpc.sql');
  assert.match(last.sql, /from\s+jsonb_object_keys\(v_daily\)/i);
  assert.match(last.sql, /\^\[0-9\]\{4\}-\[0-9\]\{2\}-\[0-9\]\{2\}\$/);
  assert.match(last.sql, /security\s+definer/i);
  assert.match(last.sql, /set\s+search_path\s*=\s*public,\s*pg_temp/i);
  assert.match(last.sql, /revoke\s+all\s+on\s+function\s+public\.import_guest_jaap_snapshot\(uuid,\s*jsonb\)\s+from\s+public,\s*anon/i);
  assert.match(last.sql, /grant\s+execute\s+on\s+function\s+public\.import_guest_jaap_snapshot\(uuid,\s*jsonb\)\s+to\s+authenticated/i);
});
