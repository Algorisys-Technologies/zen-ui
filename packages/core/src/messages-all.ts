/**
 * Every default string, base and groups together, as data: for the checks, and
 * for an app that wants the full English catalogue (to seed a translation, say).
 * Components do not import this; it would put every word back in every bundle.
 */
import { BASE_MESSAGES } from "./messages";
import { CALENDAR_MESSAGES } from "./messages-calendar";
import { EDITOR_MESSAGES } from "./messages-editor";

export const DEFAULT_MESSAGES = { ...BASE_MESSAGES, ...CALENDAR_MESSAGES, ...EDITOR_MESSAGES } as const;
