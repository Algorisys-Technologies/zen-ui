/**
 * Where a binding's `t()` finds a word when neither the component nor the app
 * supplied one: the base catalogue, plus any group a component registered.
 *
 * Groups are registered by the module that needs them, at load:
 *
 *   registerMessages(CALENDAR_MESSAGES);
 *
 * An explicit call, deliberately: a component module whose export is used is
 * evaluated in full, so the call runs and the group is in the bundle. A bare
 * `import "./messages-calendar"` relies on the bundler keeping a module with no
 * used exports, which `sideEffects: false` tells it not to, and the words would
 * vanish in a consumer's build while every demo looked fine.
 *
 * A key with no default anywhere answers with the key itself, so a missing
 * registration shows up on screen instead of as an empty label.
 */
import { BASE_MESSAGES, type MessageKey } from "./messages";

const registered: Partial<Record<MessageKey, string>> = {};

export function registerMessages(group: Partial<Record<MessageKey, string>>): void {
  Object.assign(registered, group);
}

export function defaultMessage(key: MessageKey): string {
  return registered[key] ?? (BASE_MESSAGES as Partial<Record<MessageKey, string>>)[key] ?? key;
}
