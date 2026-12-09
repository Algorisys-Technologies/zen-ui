import { render, screen } from "@testing-library/angular";
import { ObjectIdentifier, ObjectMarker, ObjectNumber, ObjectStatus } from "./object";
import { LocaleProvider } from "../locale/locale";

const imports = [ObjectStatus, ObjectNumber, ObjectIdentifier, ObjectMarker, LocaleProvider];

describe("ObjectStatus", () => {
  it("colours by state and draws the state's default icon", async () => {
    await render(`<zen-object-status state="success" data-testid="s">Approved</zen-object-status>`, { imports });
    const s = screen.getByTestId("s");
    expect(s).toHaveClass("zen-relative", "zen-inline-flex", "zen-text-zen-success");
    expect(getComputedStyle(s).display).toBe("inline-flex");
    expect(s.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(s.querySelector("svg")).toHaveAttribute("width", "14");
    expect(s).toHaveTextContent("Approved");
  });

  it("state none has no icon; icon overrides; [icon]=null drops it", async () => {
    await render(
      `<zen-object-status data-testid="a">Plain</zen-object-status>
       <zen-object-status state="info" icon="clock" data-testid="b">Scheduled</zen-object-status>
       <zen-object-status state="error" [icon]="null" data-testid="c">Text only</zen-object-status>`,
      { imports },
    );
    expect(screen.getByTestId("a").querySelector("svg")).toBeNull();
    expect(screen.getByTestId("b").querySelector("svg")?.innerHTML).toContain("circle");
    expect(screen.getByTestId("c").querySelector("svg")).toBeNull();
  });

  it("inverted is a filled pill; stamp is ruled, uppercase, iconless", async () => {
    await render(
      `<zen-object-status inverted state="error" data-testid="i">Rejected</zen-object-status>
       <zen-object-status stamp state="warning" data-testid="s">Partly paid</zen-object-status>`,
      { imports },
    );
    expect(screen.getByTestId("i")).toHaveClass("zen-bg-zen-error-soft", "zen-px-2", "zen-font-medium");
    const s = screen.getByTestId("s");
    expect(s).toHaveClass("zen-uppercase", "zen-border-current", "zen-text-zen-warning-soft-fg");
    expect(s).not.toHaveClass("zen-text-zen-warning-text");
    expect(s.querySelector("svg")).toBeNull();
    expect(getComputedStyle(s).textTransform).toBe("uppercase");
    expect(getComputedStyle(s).borderTopWidth).toBe("1px");
  });

  it("stateAnnouncement is screen-reader-only text", async () => {
    await render(`<zen-object-status state="error" stateAnnouncement="Error:" data-testid="s">Payment failed</zen-object-status>`, { imports });
    const sr = screen.getByTestId("s").querySelector(".zen-sr-only");
    expect(sr).toHaveTextContent("Error:");
    expect(getComputedStyle(sr!).position).toBe("absolute");
  });
});

describe("ObjectNumber", () => {
  it("shows a pre-formatted value with its unit, coloured by state", async () => {
    await render(`<zen-object-number value="-92.10" unit="EUR" state="error" data-testid="n" />`, { imports });
    const n = screen.getByTestId("n");
    expect(n).toHaveClass("zen-inline-flex", "zen-items-baseline", "zen-tabular-nums", "zen-text-sm", "zen-text-zen-error");
    const [num, unit] = Array.from(n.querySelectorAll("span"));
    expect(num).toHaveTextContent("-92.10");
    expect(unit).toHaveTextContent("EUR");
    expect(unit).toHaveClass("zen-text-xs", "zen-opacity-80");
  });

  it("formats number= in the locale at the currency's precision; currency is the unit", async () => {
    await render(
      `<zen-object-number [number]="125000" currency="INR" locale="en-IN" data-testid="a" />
       <zen-locale-provider locale="de-DE"><zen-object-number [number]="1234.5" [precision]="2" data-testid="b" /></zen-locale-provider>
       <zen-object-number [number]="1000" currency="JPY" locale="en-US" emphasized data-testid="c" />`,
      { imports },
    );
    expect(screen.getByTestId("a")).toHaveTextContent("1,25,000.00INR");
    expect(screen.getByTestId("b")).toHaveTextContent("1.234,50");
    expect(screen.getByTestId("b").querySelectorAll("span")).toHaveLength(1);
    expect(screen.getByTestId("c")).toHaveTextContent("1,000JPY");
    expect(screen.getByTestId("c")).toHaveClass("zen-text-lg", "zen-font-semibold");
  });

  it("value wins over number", async () => {
    await render(`<zen-object-number value="as given" [number]="5" data-testid="n" />`, { imports });
    expect(screen.getByTestId("n")).toHaveTextContent("as given");
  });
});

describe("ObjectIdentifier", () => {
  it("is a title over an optional muted subtitle, with no tooltip attribute", async () => {
    await render(
      `<zen-object-identifier title="Acme Corporation" text="Customer · 1000473" data-testid="a" />
       <zen-object-identifier title="Title only" data-testid="b" />`,
      { imports },
    );
    const a = screen.getByTestId("a");
    expect(a).not.toHaveAttribute("title");
    expect(getComputedStyle(a).flexDirection).toBe("column");
    expect(a.children[0]).toHaveTextContent("Acme Corporation");
    expect(a.children[0]).toHaveClass("zen-font-semibold");
    expect(a.children[1]).toHaveClass("zen-text-zen-muted-fg");
    expect(screen.getByTestId("b").children).toHaveLength(1);
  });
});

describe("ObjectMarker", () => {
  it("icon-only markers are named images; showLabel prints the name instead", async () => {
    await render(
      `<zen-object-marker type="draft" />
       <zen-object-marker type="locked" showLabel label="Locked by A. Sharma" data-testid="l" />`,
      { imports },
    );
    expect(screen.getByRole("img", { name: "Draft" })).toBeInTheDocument();
    const l = screen.getByTestId("l");
    expect(l).toHaveTextContent("Locked by A. Sharma");
    expect(l.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(l).toHaveClass("zen-text-xs", "zen-text-zen-muted-fg");
  });

  it("takes its words from the locale catalogue", async () => {
    await render(
      `<zen-locale-provider [messages]="{ 'objectMarker.favorite': 'Favori' }"><zen-object-marker type="favorite" /></zen-locale-provider>`,
      { imports },
    );
    expect(screen.getByRole("img", { name: "Favori" })).toBeInTheDocument();
  });
});
