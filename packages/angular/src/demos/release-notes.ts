import { ChangeDetectionStrategy, Component } from "@angular/core";
import { notesFor, recentReleaseNotes, type ReleaseNoteKind } from "../release-notes";
import { version as ZEN_VERSION } from "../../package.json";
import { Badge } from "../components/badge/badge";
import { Link } from "../components/link/link";
import { Separator } from "../components/separator/separator";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "../components/dialog/dialog";

const LIMIT = 10;
const KIND_LABEL: Record<ReleaseNoteKind, string> = { new: "New", improved: "Improved", fixed: "Fixed", breaking: "Breaking" };
/** Badge colours carry the meaning here, so they track the semantics. */
const KIND_COLOR: Record<ReleaseNoteKind, "primary" | "success" | "warning" | "error"> = {
  new: "primary",
  improved: "success",
  fixed: "warning",
  breaking: "error",
};

/**
 * The footer's version chip, and what it opens. Built from zen-ui's own
 * Dialog / Badge / Link / Separator, like the React and Solid ones — the demo
 * asking people to use these components should be using them.
 */
@Component({
  selector: "zen-release-notes",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Badge, Link, Separator, Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription],
  template: `
    <zen-dialog>
      <button type="button" zenDialogTrigger class="app-version" [title]="chipTitle">v{{ version }}</button>
      <ng-template zenDialogContent panelClass="zen-max-w-2xl">
        <zen-dialog-header>
          <h2 zenDialogTitle>What's new in zen-ui</h2>
          <p zenDialogDescription>The {{ notes.length }} most recent, with anything breaking first.</p>
        </zen-dialog-header>
        <div class="zen-max-h-[60vh] zen-overflow-y-auto zen-pr-1">
          <ul class="zen-m-0 zen-flex zen-list-none zen-flex-col zen-gap-4 zen-p-0">
            @for (n of notes; track $index) {
              <li class="zen-flex zen-flex-col zen-gap-1">
                <div class="zen-flex zen-items-center zen-gap-2">
                  <zen-badge [color]="kindColor[n.kind]" variant="soft">{{ kindLabel[n.kind] }}</zen-badge>
                  <span class="zen-text-sm zen-font-medium">{{ n.title }}</span>
                </div>
                @if (n.detail) {
                  <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg">{{ n.detail }}</p>
                }
                <span class="zen-text-xs zen-text-zen-muted-fg">v{{ n.version }} · {{ n.date }}</span>
              </li>
            }
          </ul>
        </div>
        <zen-separator class="zen-my-3" />
        <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">
          @if (hidden > 0) {
            {{ hidden }} older {{ hidden === 1 ? "note" : "notes" }} not shown.
          }
          The complete record, including the parts only a maintainer could love, is in the
          <a zenLink href="https://github.com/Algorisys-Technologies/zen-ui/blob/main/CHANGELOG.md" external inline>changelog</a>.
        </p>
      </ng-template>
    </zen-dialog>
  `,
})
export class ReleaseNotes {
  protected readonly version = ZEN_VERSION;
  protected readonly chipTitle = `@algorisys/zen-ui-angular ${ZEN_VERSION} — what's new`;
  protected readonly notes = recentReleaseNotes(LIMIT, "angular");
  protected readonly hidden = notesFor("angular").length - this.notes.length;
  protected readonly kindLabel = KIND_LABEL;
  protected readonly kindColor = KIND_COLOR;
}
