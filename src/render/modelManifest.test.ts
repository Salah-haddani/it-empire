import { describe, expect, it } from 'vitest';
import { MODEL_IDS, MODEL_MANIFEST } from './modelManifest';

const PUBLIC_MODEL_FILES = new Set(
  Object.keys(import.meta.glob('/public/models/**/*')),
);

function manifestFiles(): string[] {
  return [
    ...new Set(
      MODEL_IDS.flatMap((id) => [
        MODEL_MANIFEST[id].url,
        ...MODEL_MANIFEST[id].sidecars,
      ]).map((url) => `/public${url}`),
    ),
  ].sort();
}

describe('model manifest', () => {
  it('lists every file in public/models and only those files', () => {
    expect(manifestFiles()).toEqual([...PUBLIC_MODEL_FILES].sort());
  });

  it('uses unique model URLs and shared /models sidecars', () => {
    const modelUrls = MODEL_IDS.map((id) => MODEL_MANIFEST[id].url);
    const allUrls = MODEL_IDS.flatMap((id) => [
      MODEL_MANIFEST[id].url,
      ...MODEL_MANIFEST[id].sidecars,
    ]);

    expect(allUrls.every((url) => url.startsWith('/models/'))).toBe(true);
    expect(new Set(modelUrls).size).toBe(modelUrls.length);
  });
});
