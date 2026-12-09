import { render, screen, within } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import ListReportDemo from "../../demos/list-report";
import { DEFAULT_EMAIL_DOMAINS } from "../../index";

/*
 * The List Report is a composition, not a component (React's demos/list-report.tsx):
 * FilterBar over DataTable with the draft/applied split held by the page. These
 * specs drive the Angular demo and expect the values React's built demo shows
 * for the same inputs (measured against /builder/list-report: 39, 7, 2, 48, 8).
 */

let ng0: string[] = [];
const origError = console.error;
beforeEach(() => {
  ng0 = [];
  console.error = (...args: unknown[]) => {
    const text = args.map(String).join(" ");
    if (text.includes("NG0")) ng0.push(text);
    origError(...args);
  };
});
afterEach(() => {
  console.error = origError;
  expect(ng0).toEqual([]);
});

const matching = () => screen.getByTestId("matching").textContent!.trim();
const draft = () => JSON.parse(screen.getByTestId("draft").textContent!);
const applied = () => JSON.parse(screen.getByTestId("applied").textContent!);
const bodyRows = () => [...document.querySelectorAll("table tbody tr")];
const cell = (row: Element, i: number) => row.querySelectorAll("td")[i]!.textContent!.trim();
const go = () => screen.getByRole("button", { name: "Go" });

describe("List Report (FilterBar + DataTable)", () => {
  it("opens on the last three months: 39 of 48 orders, eight to a page, badge and right-aligned amount", async () => {
    await render(ListReportDemo);
    expect(matching()).toBe("matching 39 of 48 orders");
    expect(bodyRows()).toHaveLength(8);
    const first = bodyRows()[0]!;
    expect(cell(first, 1)).toBe("PO-4208");
    expect(cell(first, 4)).toBe("blocked");
    expect(first.querySelectorAll("td")[4]!.querySelector("zen-badge, [class*='zen-rounded']")!.className).toContain("zen-text-zen-error");
    const amount = first.querySelectorAll("td")[6]!.querySelector("span")!;
    expect(amount.textContent!.trim()).toBe("$9,016");
    expect(getComputedStyle(amount).textAlign).toBe("right");
    expect(screen.getByText("0 of 39 row(s) selected.")).toBeTruthy();
    expect(applied()).toEqual({ supplier: "", status: "", date: { operator: "LAST_MONTHS", count: 3 } });
  });

  it("a changed filter moves the draft only; Go applies it and the table follows", async () => {
    await render(ListReportDemo);
    await realUser.click(screen.getByRole("combobox", { name: /Supplier/ }));
    await realUser.keyboard("Kestrel");
    await realUser.keyboard("{Enter}");
    expect(draft().supplier).toBe("Kestrel Metalworks");
    expect(applied().supplier).toBe("");
    expect(matching()).toBe("matching 39 of 48 orders");
    expect(bodyRows()).toHaveLength(8);

    await realUser.click(go());
    expect(applied().supplier).toBe("Kestrel Metalworks");
    expect(matching()).toBe("matching 7 of 48 orders");
    expect(bodyRows().map((r) => cell(r, 2))).toEqual(Array(7).fill("Kestrel Metalworks"));
  });

  it("works from the keyboard: pick a status with keys, press Go with Enter", async () => {
    await render(ListReportDemo);
    screen.getByRole("combobox", { name: /Status/ }).focus();
    await realUser.keyboard("{Enter}");
    await realUser.keyboard("ship");
    await realUser.keyboard("{Enter}");
    expect(draft().status).toBe("shipped");
    go().focus();
    await realUser.keyboard("{Enter}");
    expect(applied().status).toBe("shipped");
    expect(bodyRows().map((r) => cell(r, 4))).toEqual(Array(bodyRows().length).fill("shipped"));
    expect(matching()).toBe("matching 8 of 48 orders");
  });

  it("Clear empties both states; the hidden Amount filter comes in through Adapt filters", async () => {
    await render(ListReportDemo);
    await realUser.click(screen.getByRole("button", { name: "Clear" }));
    expect(draft()).toEqual({ supplier: "", status: "" });
    expect(applied()).toEqual({ supplier: "", status: "" });
    expect(matching()).toBe("matching 48 of 48 orders");
    expect(screen.queryByRole("spinbutton")).toBeNull();

    await realUser.click(screen.getByRole("button", { name: "Adapt filters" }));
    const dialog = screen.getByRole("dialog");
    await realUser.click(within(dialog).getByRole("checkbox", { name: "Amount at least" }));
    await realUser.click(within(dialog).getByRole("button", { name: "OK" }));
    const amount = screen.getByRole("spinbutton");
    await realUser.clear(amount);
    await realUser.type(amount, "40000");
    await realUser.keyboard("{Tab}");
    await realUser.click(go());
    expect(applied()).toEqual({ supplier: "", status: "", minAmount: 40000 });
    expect(matching()).toBe("matching 8 of 48 orders");

    await realUser.clear(amount);
    await realUser.type(amount, "99000");
    await realUser.keyboard("{Tab}");
    await realUser.click(go());
    expect(matching()).toBe("matching 0 of 48 orders");
    expect(document.querySelector("table tbody")!.textContent!.trim()).toBe("No orders match these filters.");
  });

  it("acts on a row: sorting, selection and export are the table's own", async () => {
    await render(ListReportDemo);
    const amountHead = [...document.querySelectorAll("table thead th")].find((th) => th.textContent!.trim() === "Amount")!;
    await realUser.click(within(amountHead as HTMLElement).getByRole("button"));
    expect(amountHead).toHaveAttribute("aria-sort", "descending");
    expect(cell(bodyRows()[0]!, 6)).toBe("$46,142");
    await realUser.click(within(bodyRows()[0] as HTMLElement).getByRole("checkbox"));
    expect(screen.getByText("1 of 39 row(s) selected.")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Export/ })).toBeTruthy();
  });
});

describe("DEFAULT_EMAIL_DOMAINS", () => {
  it("is React's list, exported from the package entry", () => {
    expect(DEFAULT_EMAIL_DOMAINS).toEqual(["gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "icloud.com"]);
  });
});
