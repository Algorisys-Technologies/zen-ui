// Runs before every spec file. Testing Library unmounts between tests when it
// can see an afterEach; Vitest globals are on (tsconfig.spec.json), so it can.
import "@testing-library/jest-dom/vitest";
