import { ChangeDetectionStrategy, Component, ElementRef, ViewEncapsulation, signal, viewChild } from "@angular/core";
import { render } from "@testing-library/angular";
import { collapsibleHeight, measureCollapsibleHeight, presence, whenExitAnimationEnds } from "./presence";

// A keyframe of our own, so these specs do not depend on any shipped class.
const STYLE = `
  .probe[data-state=closed].animated { animation: probe-out 300ms linear; }
  .probe[data-state=open].animated { animation: probe-in 300ms linear; }
  @keyframes probe-out { from { opacity: 1 } to { opacity: 0 } }
  @keyframes probe-in { from { height: 0 } to { height: var(--zen-collapsible-content-height) } }
`;

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: STYLE,
  encapsulation: ViewEncapsulation.None,
  template: `
    <div
      #el
      class="probe"
      [class.animated]="animated()"
      [attr.data-state]="p.state()"
      [attr.data-present]="p.present()"
      [hidden]="!p.present()"
    >
      <div style="height: 80px">content</div>
    </div>
  `,
})
class Host {
  readonly open = signal(true);
  readonly animated = signal(false);
  readonly el = viewChild.required<ElementRef<HTMLElement>>("el");
  readonly p = presence(this.open, () => this.el().nativeElement);
}

const nextAnimationEnd = (el: HTMLElement) =>
  new Promise<void>((resolve) => el.addEventListener("animationend", () => resolve(), { once: true }));

describe("presence()", () => {
  it("is present at once when open, and absent at once when closed with no exit animation", async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    expect(host.el().nativeElement).toHaveAttribute("data-present", "true");
    host.open.set(false);
    await fixture.whenStable();
    expect(host.el().nativeElement).toHaveAttribute("data-state", "closed");
    expect(host.el().nativeElement).toHaveAttribute("data-present", "false");
    expect(host.el().nativeElement).not.toBeVisible();
  });

  it("stays present until the exit animation ENDS, then goes", async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.animated.set(true);
    await fixture.whenStable();
    const el = host.el().nativeElement;
    host.open.set(false);
    await fixture.whenStable();
    // Mid-exit: closed state, still on screen.
    expect(el).toHaveAttribute("data-state", "closed");
    expect(el).toHaveAttribute("data-present", "true");
    expect(el).toBeVisible();
    await nextAnimationEnd(el);
    // Between animationend and the render that hides it, the exit's last frame
    // is held — else the browser paints one frame at full size (Radix does this).
    expect(el.style.animationFillMode).toBe("forwards");
    await fixture.whenStable();
    expect(el).toHaveAttribute("data-present", "false");
    expect(el.style.animationFillMode).toBe("");
  });

  it("re-opening mid-exit cancels the pending removal", async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.animated.set(true);
    await fixture.whenStable();
    const el = host.el().nativeElement;
    host.open.set(false);
    await fixture.whenStable();
    host.open.set(true);
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r, 250));
    await fixture.whenStable();
    expect(el).toHaveAttribute("data-state", "open");
    expect(el).toHaveAttribute("data-present", "true");
  });

  it("starts absent when closed at mount, with nothing to wait for, and appears on open", async () => {
    @Component({
      changeDetection: ChangeDetectionStrategy.OnPush,
      template: `<div #el [attr.data-state]="p.state()" [attr.data-present]="p.present()"></div>`,
    })
    class ClosedHost {
      readonly open = signal(false);
      readonly el = viewChild.required<ElementRef<HTMLElement>>("el");
      readonly p = presence(this.open, () => this.el().nativeElement);
    }
    const { fixture } = await render(ClosedHost);
    const el = fixture.componentInstance.el().nativeElement;
    expect(el).toHaveAttribute("data-present", "false");
    expect(el).toHaveAttribute("data-state", "closed");
    fixture.componentInstance.open.set(true);
    await fixture.whenStable();
    expect(el).toHaveAttribute("data-present", "true");
  });

  it("closes at once when the element is not there (an unattached overlay panel)", async () => {
    @Component({
      changeDetection: ChangeDetectionStrategy.OnPush,
      template: `<i [attr.data-present]="p.present()"></i>`,
    })
    class NoElement {
      readonly open = signal(true);
      readonly p = presence(this.open, () => null);
    }
    const { fixture, container } = await render(NoElement);
    fixture.componentInstance.open.set(false);
    await fixture.whenStable();
    expect(container.querySelector("i")).toHaveAttribute("data-present", "false");
  });
});

describe("whenExitAnimationEnds()", () => {
  it("ignores a CHILD's animationend, and its cancel stops the wait", async () => {
    const style = document.createElement("style");
    style.textContent = STYLE;
    document.head.append(style);
    const el = document.createElement("div");
    el.className = "probe animated";
    el.setAttribute("data-state", "closed");
    const child = document.createElement("span");
    el.append(child);
    document.body.append(el);
    const done = vi.fn();
    whenExitAnimationEnds(el, done);
    child.dispatchEvent(new AnimationEvent("animationend", { bubbles: true }));
    expect(done).not.toHaveBeenCalled();
    await nextAnimationEnd(el);
    expect(done).toHaveBeenCalledTimes(1);

    const done2 = vi.fn();
    el.className = "probe";
    void el.offsetWidth;
    el.className = "probe animated";
    const cancel = whenExitAnimationEnds(el, done2);
    cancel();
    await nextAnimationEnd(el);
    expect(done2).not.toHaveBeenCalled();
    el.remove();
    style.remove();
  });

  it("ignores the ENTRY animation's late cancel/end on the element itself; only the exit ends the wait", async () => {
    // Swapping probe-in for probe-out cancels probe-in, and Chrome can deliver
    // that animationcancel after the wait has started. Dispatched by hand so
    // the late arrival happens every run, not only under load.
    const style = document.createElement("style");
    style.textContent = STYLE;
    document.head.append(style);
    const el = document.createElement("div");
    el.className = "probe animated";
    el.setAttribute("data-state", "closed");
    document.body.append(el);
    const done = vi.fn();
    whenExitAnimationEnds(el, done);
    el.dispatchEvent(new AnimationEvent("animationcancel", { animationName: "probe-in" }));
    el.dispatchEvent(new AnimationEvent("animationend", { animationName: "probe-in" }));
    expect(done).not.toHaveBeenCalled();
    // The real 300 ms probe-out has not ended yet: these ran synchronously.
    await nextAnimationEnd(el);
    expect(done).toHaveBeenCalledTimes(1);
    el.remove();
    style.remove();
  });

  it("calls done synchronously when nothing animates", () => {
    const el = document.createElement("div");
    document.body.append(el);
    const done = vi.fn();
    whenExitAnimationEnds(el, done);
    expect(done).toHaveBeenCalledTimes(1);
    el.remove();
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: STYLE,
  encapsulation: ViewEncapsulation.None,
  template: `
    <div #el class="probe animated" style="overflow: hidden" [attr.data-state]="p.state()" [hidden]="!p.present()">
      <div style="height: 64px">content</div>
    </div>
  `,
})
class CollapsibleHost {
  readonly open = signal(true);
  readonly el = viewChild.required<ElementRef<HTMLElement>>("el");
  readonly p = presence(this.open, () => this.el().nativeElement);
  constructor() {
    collapsibleHeight(this.open, () => this.el().nativeElement);
  }
}

describe("collapsibleHeight()", () => {
  it("publishes the natural height, and does NOT animate the content open at mount", async () => {
    const { fixture } = await render(CollapsibleHost);
    const el = fixture.componentInstance.el().nativeElement;
    expect(el.style.getPropertyValue("--zen-collapsible-content-height")).toBe("64px");
    // Radix's isMountAnimationPrevented: open-at-mount content just appears.
    expect(getComputedStyle(el).animationName).toBe("none");
  });

  it("animates later toggles, re-measuring first", async () => {
    const { fixture } = await render(CollapsibleHost);
    const host = fixture.componentInstance;
    const el = host.el().nativeElement;
    host.open.set(false);
    await fixture.whenStable();
    expect(getComputedStyle(el).animationName).toBe("probe-out");
    await nextAnimationEnd(el);
    await fixture.whenStable();
    expect(el).not.toBeVisible();
    (el.firstElementChild as HTMLElement).style.height = "90px";
    host.open.set(true);
    await fixture.whenStable();
    expect(el.style.getPropertyValue("--zen-collapsible-content-height")).toBe("90px");
    expect(getComputedStyle(el).animationName).toBe("probe-in");
  });

  it("measureCollapsibleHeight reads the natural height even mid-animation", async () => {
    const { fixture } = await render(CollapsibleHost);
    const host = fixture.componentInstance;
    const el = host.el().nativeElement;
    host.open.set(false);
    await fixture.whenStable();
    host.open.set(true);
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r, 30));
    measureCollapsibleHeight(el);
    expect(el.style.getPropertyValue("--zen-collapsible-content-height")).toBe("64px");
    expect(getComputedStyle(el).animationName).toBe("probe-in");
  });
});

