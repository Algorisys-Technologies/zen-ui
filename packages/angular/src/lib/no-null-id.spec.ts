import { render } from "@testing-library/angular";
import { Search } from "../components/search/search";
import { NumberField } from "../components/number-field/number-field";
import { PasswordInput } from "../components/password-input/password-input";
import { AmountField } from "../components/amount-field/amount-field";

/*
 * `[id]="id() ?? null"` on a native element sets the PROPERTY, and
 * `input.id = null` writes the string "null": every Search / NumberField /
 * PasswordInput / AmountField without an id shared id="null". The binding is
 * `[attr.id]`, which removes the attribute for null.
 */
describe("no id given, no id attribute", () => {
  it("Search, NumberField, PasswordInput, AmountField", async () => {
    const { container } = await render(
      `<zen-search aria-label="a" /><zen-number-field aria-label="b" /><zen-password-input aria-label="c" /><zen-amount-field aria-label="d" />`,
      { imports: [Search, NumberField, PasswordInput, AmountField] },
    );
    const inputs = [...container.querySelectorAll("input")];
    expect(inputs.length).toBe(4);
    expect(inputs.map((i) => i.getAttribute("id"))).toEqual([null, null, null, null]);
  });

  it("an id given still lands on the input", async () => {
    const { container } = await render(`<zen-search id="find" aria-label="a" />`, { imports: [Search] });
    expect(container.querySelector("input")!.id).toBe("find");
  });
});
