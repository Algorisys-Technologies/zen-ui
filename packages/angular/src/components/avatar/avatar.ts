import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  type OnInit,
  computed,
  contentChildren,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";

/**
 * Avatar — the Angular port of React's Radix-backed compound Avatar.
 *
 *   <zen-avatar>
 *     <img zenAvatarImage src="/me.jpg" alt="Rajesh Pillai" />
 *     <zen-avatar-fallback>RP</zen-avatar-fallback>
 *   </zen-avatar>
 *
 * Radix's behaviour, not Radix: the root tracks the image's loading status
 * (`idle | loading | loaded | error`); the image is shown only once it has
 * loaded, and the fallback shows until then — and for good on an error or no
 * `src`. `delayMs` on the fallback holds it back, to avoid a flash on fast
 * networks.
 *
 * `AvatarImage` is an attribute on the native `<img>` (PORTING.md: one native
 * element). Radix keeps the `<img>` out of the DOM until it loads and probes
 * the URL off-DOM; here the `<img>` is the probe, so it stays in the DOM with
 * `display: none` until it loads. Same for the fallback once the image is in.
 *
 * For grouped / stacked avatars use `<zen-avatar-group>`.
 */
export type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";
export type ImageLoadingStatus = "idle" | "loading" | "loaded" | "error";
type AvatarGroupSpacing = "tight" | "default" | "loose";

const SIZES: Record<AvatarSize, string> = {
  xs: "zen-h-6 zen-w-6 zen-text-xs",
  sm: "zen-h-8 zen-w-8 zen-text-xs",
  md: "zen-h-10 zen-w-10 zen-text-sm",
  lg: "zen-h-12 zen-w-12 zen-text-base",
  xl: "zen-h-16 zen-w-16 zen-text-lg",
};

const SPACING: Record<AvatarGroupSpacing, string> = {
  tight: "-zen-ml-3",
  default: "-zen-ml-2",
  loose: "-zen-ml-1",
};

const STACKED = "zen-ring-2 zen-ring-zen-background zen-rounded-zen-full";

@Component({
  selector: "zen-avatar",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "classes()",
    "[style.display]": "hiddenByGroup() ? 'none' : null",
  },
  template: `<ng-content />`,
})
export class Avatar {
  readonly size = input<AvatarSize>("md");
  readonly userClass = input<string>("", { alias: "class" });

  /** The image's loading status; set by `AvatarImage`, read by `AvatarFallback`. */
  readonly imageStatus = signal<ImageLoadingStatus>("idle");

  // Inside a group, React wraps each child in a ringed <div>; projected
  // content cannot be wrapped, so the group's classes go on the avatar itself.
  private readonly group = inject(AvatarGroup, { optional: true });
  private readonly groupIndex = computed(() => this.group?.avatars().indexOf(this) ?? -1);
  protected readonly hiddenByGroup = computed(() => {
    const max = this.group?.max();
    return typeof max === "number" && this.groupIndex() >= max;
  });
  protected readonly classes = computed(() => {
    const i = this.groupIndex();
    return cn(
      "zen-relative zen-inline-flex zen-shrink-0 zen-overflow-hidden zen-rounded-zen-full",
      SIZES[this.size()],
      i >= 0 && STACKED,
      i > 0 && this.group && SPACING[this.group.spacing()],
      this.userClass(),
    );
  });
}

@Directive({
  selector: "img[zenAvatarImage]",
  host: {
    "[attr.src]": "src() || null",
    "[class]": "classes()",
    "[style.display]": "status() === 'loaded' ? null : 'none'",
    "(load)": "setStatus('loaded')",
    "(error)": "setStatus('error')",
  },
})
export class AvatarImage {
  readonly src = input<string | undefined>(undefined);
  readonly userClass = input<string>("", { alias: "class" });
  /** Radix's `onLoadingStatusChange`. */
  readonly loadingStatusChange = output<ImageLoadingStatus>();

  private readonly avatar = inject(Avatar, { optional: true });
  private readonly ownStatus = signal<ImageLoadingStatus>("idle");
  protected readonly status = this.ownStatus.asReadonly();
  protected readonly classes = computed(() =>
    cn("zen-aspect-square zen-h-full zen-w-full zen-object-cover", this.userClass()),
  );

  constructor() {
    effect(() => {
      const src = this.src();
      untracked(() => this.setStatus(src ? "loading" : "error"));
    });
    inject(DestroyRef).onDestroy(() => this.avatar?.imageStatus.set("idle"));
  }

  protected setStatus(next: ImageLoadingStatus): void {
    if (this.ownStatus() === next) return;
    this.ownStatus.set(next);
    this.avatar?.imageStatus.set(next);
    this.loadingStatusChange.emit(next);
  }
}

@Component({
  selector: "zen-avatar-fallback",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "classes()",
    "[style.display]": "shown() ? null : 'none'",
  },
  template: `<ng-content />`,
})
export class AvatarFallback implements OnInit {
  /** Wait this long before showing the fallback (Radix's `delayMs`). */
  readonly delayMs = input<number | undefined>(undefined);
  readonly userClass = input<string>("", { alias: "class" });

  private readonly avatar = inject(Avatar, { optional: true });
  private readonly destroyRef = inject(DestroyRef);
  private readonly delayElapsed = signal(true);
  protected readonly shown = computed(() => this.delayElapsed() && this.avatar?.imageStatus() !== "loaded");
  protected readonly classes = computed(() =>
    cn(
      "zen-flex zen-h-full zen-w-full zen-items-center zen-justify-center zen-bg-zen-muted zen-text-zen-muted-fg zen-font-medium",
      this.userClass(),
    ),
  );

  ngOnInit(): void {
    const delay = this.delayMs();
    if (delay === undefined) return;
    this.delayElapsed.set(false);
    const id = setTimeout(() => this.delayElapsed.set(true), delay);
    this.destroyRef.onDestroy(() => clearTimeout(id));
  }
}

/**
 * AvatarGroup — stacked avatars, the tail beyond `max` collapsed into "+N".
 *
 *   <zen-avatar-group [max]="3" spacing="tight">
 *     <zen-avatar>…</zen-avatar> …
 *   </zen-avatar-group>
 *
 * Counts its direct `<zen-avatar>` children. `size` sizes the "+N" avatar.
 */
@Component({
  selector: "zen-avatar-group",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Avatar, AvatarFallback],
  host: { "[class]": "classes()" },
  template: `
    <ng-content />
    @if (overflow() > 0) {
      <div [class]="overflowClasses()">
        <zen-avatar [size]="size()">
          <zen-avatar-fallback>+{{ overflow() }}</zen-avatar-fallback>
        </zen-avatar>
      </div>
    }
  `,
})
export class AvatarGroup {
  /** Maximum number of avatars to show. Excess collapses to "+N". */
  readonly max = input<number | undefined>(undefined);
  /** Spacing between stacked avatars (negative left margin on all but the first). */
  readonly spacing = input<AvatarGroupSpacing>("default");
  readonly size = input<AvatarSize>("md");
  readonly userClass = input<string>("", { alias: "class" });

  /** The stacked avatars, in order. */
  readonly avatars = contentChildren(Avatar);
  protected readonly overflow = computed(() => {
    const max = this.max();
    const n = this.avatars().length;
    return typeof max === "number" && n > max ? n - max : 0;
  });
  protected readonly classes = computed(() => cn("zen-flex zen-items-center", this.userClass()));
  protected readonly overflowClasses = computed(() => cn(STACKED, SPACING[this.spacing()]));
}
