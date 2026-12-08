// Tests run in a real browser (Vitest browser mode, headless Chromium): CDK's
// focus trap and overlay need layout, which jsdom does not have. Testing
// Library still reads `process.env` for its debug settings, so give it one.
// Its own file, listed first in setupFiles, because imports are hoisted.
(globalThis as { process?: unknown }).process ??= { env: {} };
