import { Component, TemplateRef, signal, viewChild } from "@angular/core";
import { render, screen } from "@testing-library/angular";
// Real keys: the F8 hotkey and Escape are document listeners, Tab is the browser's.
import { userEvent as realUser } from "vitest/browser";
import { Toast, ToastAction, ToastClose, ToastDescription, ToastProvider, ToastTitle, ToastViewport } from "./toast";
import { Toaster } from "./toaster";
import { toast, useToast } from "./use-toast";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const items = () => [...document.querySelectorAll<HTMLLIElement>("[role=region] ol > li")].filter((li) => !li.hidden);
const texts = () => items().map((li) => li.textContent?.replace(/\s+/g, " ").trim());
const region = () => screen.getByRole("region");

async function mount(position = "") {
  return render(`<button>Outside</button><zen-toaster ${position} />`, { imports: [Toaster] });
}

describe("Toast", () => {
  afterEach(() => toast.remove());

  it("toast('…') renders an open <li> in a 'Notifications (F8)' region's <ol>, with a localised Close", async () => {
    await mount();
    const id = toast("Saved");
    expect(typeof id).toBe("string");
    await wait(20);
    const r = region();
    expect(r).toHaveAttribute("aria-label", "Notifications (F8)");
    expect(r).toHaveAttribute("tabindex", "-1");
    const ol = r.querySelector("ol")!;
    expect(ol).toHaveAttribute("tabindex", "-1");
    expect(ol.className).toContain("zen-fixed");
    expect(ol.className).toContain("zen-top-0");
    expect(ol.className).toContain("zen-right-0");
    const [li] = items();
    expect(li).toHaveAttribute("data-state", "open");
    expect(li).toHaveAttribute("tabindex", "0");
    expect(li).toHaveAttribute("data-swipe-direction", "right");
    expect(li.className).toContain("zen-bg-zen-background");
    expect(li.querySelector(".zen-font-semibold")?.textContent?.trim()).toBe("Saved");
    const close = screen.getByRole("button", { name: "Close" });
    expect(close).toHaveAttribute("toast-close");
    expect(close).toHaveAttribute("type", "button");
  });

  it("an empty viewport lets clicks through; one with toasts does not", async () => {
    await mount();
    await wait(10);
    expect(region().style.pointerEvents).toBe("none");
    toast("Hi");
    await wait(20);
    expect(region().style.pointerEvents).toBe("");
  });

  it("stacks newest LAST in the DOM, as React's portals append, and keeps at most five", async () => {
    await mount();
    for (const n of [1, 2, 3, 4, 5, 6]) toast(`T${n}`);
    await wait(20);
    expect(texts()).toEqual(["T2", "T3", "T4", "T5", "T6"]);
  });

  it("the object form returns { id, update, dismiss } and the variants colour it", async () => {
    await mount();
    const t = toast({ title: "Uploading…", description: "0%", duration: Infinity });
    await wait(20);
    expect(texts()).toEqual(["Uploading… 0%"]);
    t.update({ variant: "success", title: "Uploaded", description: "All files saved." });
    await wait(20);
    expect(texts()).toEqual(["Uploaded All files saved."]);
    expect(items()[0].className).toContain("zen-bg-zen-success-soft");
    toast.error("Nope");
    await wait(20);
    expect(items()[1].className).toContain("zen-bg-zen-error-soft");
    t.dismiss();
    await wait(20);
    expect(texts()).toEqual(["Nope"]);
  });

  it("closes itself after its duration; loading stays until replaced in place", async () => {
    await mount();
    toast("Quick", { duration: 120 });
    const id = toast.loading("Saving…", { duration: undefined });
    await wait(30);
    expect(texts()).toEqual(["Quick", "Saving…"]);
    expect(items()[1].querySelector("svg.zen-animate-spin")).not.toBeNull();
    await wait(200);
    expect(texts()).toEqual(["Saving…"]);
    toast.success("Saved", { id, duration: 120 });
    await wait(30);
    expect(texts()).toEqual(["Saved"]);
    expect(items()[0].querySelector("svg.zen-animate-spin")).toBeNull();
    expect(items()[0].className).toContain("zen-bg-zen-success-soft");
    await wait(200);
    expect(texts()).toEqual([]);
  });

  it("toast.promise goes loading → success, and loading → error with a function message", async () => {
    await mount();
    let resolve!: (v: string) => void;
    const ok = new Promise<string>((r) => (resolve = r));
    toast.promise(ok, { loading: "Saving…", success: (v) => `Saved ${v}`, error: "x" });
    const bad = Promise.reject(new Error("offline"));
    const ret = toast.promise(bad, { loading: "Loading…", success: "y", error: (e) => `Failed: ${(e as Error).message}` });
    await ret.catch(() => {});
    await wait(20);
    expect(texts()).toEqual(["Saving…", "Failed: offline"]);
    resolve("draft");
    await wait(20);
    expect(texts()).toEqual(["Saved draft", "Failed: offline"]);
  });

  it("Close closes one toast; dismiss() with no id closes all; remove() drops them at once", async () => {
    await mount();
    toast("A");
    toast("B");
    await wait(20);
    const closeB = items()[1].querySelector<HTMLButtonElement>("button[toast-close]")!;
    await realUser.click(closeB);
    await wait(20);
    expect(texts()).toEqual(["A"]);
    toast("C");
    await wait(20);
    toast.dismiss();
    await wait(20);
    expect(texts()).toEqual([]);
    expect(useToast().toasts().length).toBe(3); // dismissed, still leaving (B too)
    toast.remove();
    expect(useToast().toasts().length).toBe(0);
  });

  it("Escape pressed anywhere closes the NEWEST toast only", async () => {
    await mount();
    toast("Old");
    toast("New");
    await wait(20);
    screen.getByRole("button", { name: "Outside" }).focus();
    await realUser.keyboard("{Escape}");
    await wait(20);
    expect(texts()).toEqual(["Old"]);
    await realUser.keyboard("{Escape}");
    await wait(20);
    expect(texts()).toEqual([]);
  });

  it("F8 focuses the viewport list; Tab then reaches the newest toast, then its Close", async () => {
    await mount();
    toast("Old");
    toast("New");
    await wait(20);
    screen.getByRole("button", { name: "Outside" }).focus();
    await realUser.keyboard("{F8}");
    const ol = region().querySelector("ol")!;
    expect(document.activeElement).toBe(ol);
    await realUser.keyboard("{Tab}");
    expect(document.activeElement).toBe(items()[1]);
    await realUser.keyboard("{Tab}");
    expect(document.activeElement).toBe(items()[1].querySelector("button[toast-close]"));
    await realUser.keyboard("{Tab}");
    expect(document.activeElement).toBe(items()[0]);
  });

  it("pauses every timer while the pointer is over the viewport, and resumes when it leaves", async () => {
    await mount();
    toast("Paused", { duration: 150 });
    await wait(20);
    const r = region();
    r.dispatchEvent(new PointerEvent("pointermove", { bubbles: true }));
    await wait(250);
    expect(texts()).toEqual(["Paused"]);
    r.dispatchEvent(new PointerEvent("pointerleave"));
    await wait(250);
    expect(texts()).toEqual([]);
  });

  it("announces a new toast in a short-lived status region, leaving out the Close button", async () => {
    await mount();
    toast({ title: "Saved", description: "Profile updated." });
    await expect.poll(() => document.querySelector("body > span[role=status]")?.textContent).toBe("Notification Saved Profile updated.");
    const live = [...document.querySelectorAll("body > span[role=status]")];
    expect(live.length).toBe(1);
    expect(live[0]).toHaveAttribute("aria-live", "assertive");
    await wait(1100);
    expect(document.querySelectorAll("body > span[role=status]").length).toBe(0);
  });

  it("bottom-center sits at the bottom, centred", async () => {
    await mount(`position="bottom-center"`);
    toast("Here");
    await wait(30);
    const ol = region().querySelector("ol")!;
    expect(ol.className).toContain("zen-bottom-0");
    expect(ol.className).toContain("zen-top-auto");
    expect(ol.className).toContain("-zen-translate-x-1/2");
    expect(ol.className).not.toContain("zen-right-0");
    // Geometry against the page is measured in the demo (the test frame offsets
    // fixed boxes); here, the rules that place it.
    const cs = getComputedStyle(ol);
    expect(cs.bottom).toBe("0px");
    expect(cs.transform).toBe(`matrix(1, 0, 0, 1, ${-ol.offsetWidth / 2}, 0)`);
  });

  it("a swipe right past the threshold closes the toast; a short one snaps back", async () => {
    await mount();
    toast("Swipe me", { duration: Infinity });
    await wait(20);
    const li = items()[0];
    const at = (type: string, x: number) =>
      li.dispatchEvent(new PointerEvent(type, { bubbles: true, button: 0, clientX: x, clientY: 10, pointerId: 1, pointerType: "mouse" }));
    at("pointerdown", 100);
    at("pointermove", 110);
    at("pointermove", 120);
    expect(li).toHaveAttribute("data-swipe", "move");
    expect(li.style.getPropertyValue("--radix-toast-swipe-move-x")).toBe("20px");
    at("pointerup", 120);
    await wait(20);
    expect(li).toHaveAttribute("data-swipe", "cancel");
    expect(texts()).toEqual(["Swipe me"]);
    at("pointerdown", 100);
    at("pointermove", 110);
    at("pointermove", 200);
    at("pointerup", 200);
    await wait(20);
    expect(li).toHaveAttribute("data-swipe", "end");
    expect(texts()).toEqual([]);
  });

  it("an action template's ToastAction runs its handler, closes its toast, and is announced by altText", async () => {
    @Component({
      imports: [Toaster, ToastAction],
      template: `<zen-toaster /><ng-template #undo><button zenToastAction altText="Undo the delete" (click)="undone.set(true)">Undo</button></ng-template>`,
    })
    class Host {
      readonly undo = viewChild.required<TemplateRef<unknown>>("undo");
      readonly undone = signal(false);
    }
    const { fixture } = await render(Host);
    toast({ title: "Item deleted", action: fixture.componentInstance.undo(), duration: Infinity });
    // Filled two frames after mount: poll rather than guess a frame time under load.
    await expect.poll(() => document.querySelector("body > span[role=status]")?.textContent).toBe("Notification Item deleted Undo the delete");
    const undo = screen.getByRole("button", { name: "Undo" });
    expect(undo.className).toContain("zen-ml-auto");
    await realUser.click(undo);
    await wait(20);
    expect(fixture.componentInstance.undone()).toBe(true);
    expect(texts()).toEqual([]);
  });

  it("compound parts: a zenToast declared beside the viewport moves into its list, and [(open)] round-trips", async () => {
    @Component({
      imports: [ToastProvider, ToastViewport, Toast, ToastTitle, ToastDescription, ToastClose],
      template: `
        <zen-toast-provider [duration]="100000">
          <li zenToast variant="info" [(open)]="open" class="extra">
            <div><div zenToastTitle>Hello</div><div zenToastDescription>World</div></div>
            <button zenToastClose aria-label="Dismiss"></button>
          </li>
          <zen-toast-viewport class="zen-left-0" />
        </zen-toast-provider>`,
    })
    class Host {
      readonly open = signal(true);
    }
    const { fixture } = await render(Host);
    await wait(20);
    const li = items()[0];
    expect(li.parentElement).toBe(region().querySelector("ol"));
    expect(li.className).toContain("zen-bg-zen-info-soft");
    expect(li.className).toContain("extra");
    expect(region().querySelector("ol")!.className).toContain("zen-left-0");
    await realUser.click(screen.getByRole("button", { name: "Dismiss" }));
    await wait(20);
    expect(fixture.componentInstance.open()).toBe(false);
    expect(li.hidden).toBe(true);
    expect(li).toHaveAttribute("data-state", "closed");
    fixture.componentInstance.open.set(true);
    await wait(20);
    expect(li.hidden).toBe(false);
  });

  it("a toast fired before any Toaster exists shows when one mounts", async () => {
    toast("Early");
    await mount();
    await wait(20);
    expect(texts()).toEqual(["Early"]);
  });
});
