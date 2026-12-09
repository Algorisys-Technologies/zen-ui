import { Component } from "@angular/core";
import { render } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { Search } from "../components/search/search";
import { Rating } from "../components/survey/rating";
import { DateInput } from "../components/date-input/date-input";
import { MaskInput } from "../components/mask-input/mask-input";
import { Select } from "../components/select/select";

/*
 * React's `defaultValue` seeds the state WITHOUT calling onValueChange — and a
 * later edit back to the pre-seed value ("" / 0 / null) DOES call it. The
 * first version of these components seeded a linkedSignal of the model, so the
 * model stayed at its pre-seed value and clearing a seeded field emitted
 * nothing. Each case below seeds, checks no emit, clears through the UI, and
 * expects exactly one emit of the cleared value.
 *
 * InputOTP takes the same fix but has no case here: its Backspace walks
 * "12" -> "1" -> "", so the model has already moved before it reaches "" and
 * the bug cannot show through its UI (measured: the case passed on the old code).
 */

const settle = (ms = 60) => new Promise((r) => setTimeout(r, ms));

describe("defaultValue seeds the model without emitting (seedModel)", () => {
  it("Search: the clear button reports '' after a seeded value", async () => {
    @Component({
      imports: [Search],
      template: `<zen-search aria-label="Find" defaultValue="bolts" (valueChange)="log.push($event)" />`,
    })
    class Host {
      log: string[] = [];
    }
    const { fixture, container } = await render(Host);
    expect(container.querySelector("input")!.value).toBe("bolts");
    expect(fixture.componentInstance.log).toEqual([]);
    await realUser.click(container.querySelector<HTMLElement>("button")!);
    await settle();
    expect(fixture.componentInstance.log).toEqual([""]);
  });

  it("Rating: clicking the seeded star clears it and reports 0", async () => {
    @Component({
      imports: [Rating],
      template: `<zen-rating label="Quality" [defaultValue]="3" (valueChange)="log.push($event)" />`,
    })
    class Host {
      log: number[] = [];
    }
    const { fixture, container } = await render(Host);
    expect(fixture.componentInstance.log).toEqual([]);
    const third = container.querySelectorAll<HTMLElement>('[role="radio"]')[2];
    expect(third.getAttribute("aria-checked")).toBe("true");
    await realUser.click(third);
    await settle();
    expect(fixture.componentInstance.log).toEqual([0]);
  });

  it("DateInput: emptying a seeded date reports null", async () => {
    @Component({
      imports: [DateInput],
      template: `<zen-date-input locale="en-US" aria-label="Ship" [defaultValue]="d" (valueChange)="log.push($event)" />`,
    })
    class Host {
      d = new Date(2026, 11, 9);
      log: (Date | null)[] = [];
    }
    const { fixture, container } = await render(Host);
    const input = container.querySelector("input")!;
    expect(input.value).not.toBe("");
    expect(fixture.componentInstance.log).toEqual([]);
    await realUser.clear(input);
    await realUser.keyboard("{Enter}");
    await settle();
    expect(fixture.componentInstance.log).toEqual([null]);
  });

  it("MaskInput: emptying a seeded mask reports ''", async () => {
    @Component({
      imports: [MaskInput],
      template: `<input zenMaskInput mask="99-99" aria-label="Code" defaultValue="1234" (valueChange)="log.push($event)" />`,
    })
    class Host {
      log: string[] = [];
    }
    const { fixture, container } = await render(Host);
    const input = container.querySelector("input")!;
    expect(input.value).toBe("12-34");
    expect(fixture.componentInstance.log).toEqual([]);
    await realUser.clear(input);
    await settle();
    expect(fixture.componentInstance.log.at(-1)).toBe("");
  });

  it("Select: defaultValue shows the option and reports nothing", async () => {
    @Component({
      imports: [Select],
      template: `<zen-select aria-label="Plan" defaultValue="pro" [options]="opts" (valueChange)="log.push($event)" (change)="log.push($event)" />`,
    })
    class Host {
      opts = [
        { value: "free", label: "Free" },
        { value: "pro", label: "Pro" },
      ];
      log: (string | null)[] = [];
    }
    const { fixture, container } = await render(Host);
    await settle();
    expect(container.querySelector('button[role="combobox"]')!.textContent?.trim()).toBe("Pro");
    expect(fixture.componentInstance.log).toEqual([]);
  });
});
