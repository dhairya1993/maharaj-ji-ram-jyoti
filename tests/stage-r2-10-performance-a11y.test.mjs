import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('3D Mala defers heavy WebGL initialization until near viewport and keeps accessible label clean', async () => {
  const malaExperience = await readFile(new URL('../components/mala-3d-experience.tsx', import.meta.url), 'utf8');
  const ramJyotiApp = await readFile(new URL('../components/ram-jyoti-app.tsx', import.meta.url), 'utf8');

  assert.match(malaExperience, /new IntersectionObserver\(/);
  assert.match(malaExperience, /rootMargin:\s*'280px 0px'/);
  assert.match(malaExperience, /const \[shouldMount3d, setShouldMount3d\] = useState\(false\)/);
  assert.match(malaExperience, /className="mala-bead-badge" aria-hidden="true"/);
  assert.match(ramJyotiApp, /fetchPriority="high"/);
});
