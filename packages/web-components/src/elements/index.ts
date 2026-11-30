/**
 * Registers every <zen-*> custom element as a side effect of importing this
 * module. Each element file calls defineZenElement() at eval time.
 *
 * Importing "@algorisys/zen-ui-web-components" pulls this in (see ../index.ts), so
 * a consumer gets every element defined just by importing the package. package.json
 * marks src/elements/** sideEffectful so a bundler keeps these imports.
 *
 * Generated: one import line per family file in this directory.
 */
import { registeredTags } from "../lib/define";

// First, so a provider is defined before the elements inside it upgrade and find it.
import "./locale-provider";
import "./accordion";
import "./collapsible";
import "./paper";
import "./alert";
import "./alert-dialog";
import "./avatar";
import "./badge";
import "./banner";
import "./bound-fields";
import "./breadcrumb";
import "./button";
import "./button-family";
import "./camera";
import "./card";
import "./carousel";
import "./chart";
import "./analytic-chart";
import "./checkbox";
import "./color-picker";
import "./combobox";
import "./data-table";
import "./tree-table";
import "./media-timeline";
import "./micro-chart";
import "./timeline";
import "./countdown";
import "./code-editor";
import "./spreadsheet-grid";
import "./proctor";
import "./chunk-uploader";
import "./diagram-canvas";
import "./diff-view";
import "./document-viewer";
import "./splitter";
import "./sortable-list";
import "./upload-collection";
import "./planning-calendar";
import "./event-calendar";
import "./recurrence-picker";
import "./reminder-picker";
import "./date-picker";
import "./date-input";
import "./date-range-picker";
import "./date-time-picker";
import "./context-menu";
import "./dialog";
import "./divider";
import "./dropdown-menu";
import "./dynamic-date-range";
import "./dynamic-page";
import "./empty-state";
import "./fab";
import "./file-upload";
import "./filter-bar";
import "./flexible-column-layout";
import "./form";
import "./gantt";
import "./icon";
import "./input";
import "./likert";
import "./label";
import "./native-select";
import "./link";
import "./loading";
import "./map";
import "./mask-input";
import "./multi-combobox";
import "./notifications-inbox";
import "./nps";
import "./number-field";
import "./amount-field";
import "./object";
import "./object-page";
import "./otp";
import "./page";
import "./page-header";
import "./pagination";
import "./password-input";
import "./phone-input";
import "./pivot";
import "./popover";
import "./production-schedule";
import "./state-pill";
import "./production-progress";
import "./live-indicator";
import "./status-bar";
import "./line-card";
import "./oee-gauge";
import "./state-timeline";
import "./andon";
import "./rate-bars";
import "./planned-vs-actual";
import "./shift-navigator";
import "./measurement-input";
import "./step-runner";
import "./scan-input";
import "./reason-code-picker";
import "./capacity-heatmap";
import "./column-mapper";
import "./genealogy-graph";
import "./routing-graph";
import "./schedule-backlog";
import "./progress";
import "./qr-scanner";
import "./barcode";
import "./radio-group";
import "./rating";
import "./rich-text";
import "./scroll-area";
import "./search";
import "./select";
import "./select-dialog";
import "./sheet";
import "./shellbar";
import "./shortcuts";
import "./sidebar";
import "./skeleton";
import "./skip-to-content";
import "./slider";
import "./stack";
import "./theme";
import "./direction";
import "./message-popover";
import "./stat-card";
import "./tile";
import "./stepper";
import "./switch";
import "./tabs";
import "./tag-input";
import "./textarea";
import "./time-picker";
import "./toast";
import "./toolbar";
import "./document-tabs";
import "./filter-builder";
import "./tooltip";
import "./tree";
import "./tree-select";
import "./lookup-field";
import "./value-help";
import "./view-settings";
import "./view-manager";
import "./virtualized-items";
import "./waveform";

/**
 * Idempotent: the elements self-register on the imports above. Returns the list of
 * registered tags so a consumer can enumerate or assert what is available.
 */
export function defineZenElements(): readonly string[] {
  return registeredTags;
}
