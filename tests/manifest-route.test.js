import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

test('manifest compile route is wired through controller and app', () => {
  assert.equal(existsSync('src/controllers/manifestController.js'), true);
  assert.equal(existsSync('src/routes/manifest.js'), true);

  const controller = readFileSync('src/controllers/manifestController.js', 'utf8');
  const route = readFileSync('src/routes/manifest.js', 'utf8');
  const app = readFileSync('src/app.js', 'utf8');

  assert.match(controller, /compileManifest/);
  assert.match(route, /router\.post\('\/compile'/);
  assert.match(route, /compileManifestController/);
  assert.match(app, /\/api\/manifest/);
});
