import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

test('the image builds with the same Node as .nvmrc', async () => {
  const [dockerfile, nvmrc] = await Promise.all(['../../Dockerfile', '../.nvmrc'].map((path) => readFile(new URL(path, import.meta.url), 'utf8')));
  assert.equal(dockerfile.match(/ node:([\d.]+)-/)[1], nvmrc.trim());
});
