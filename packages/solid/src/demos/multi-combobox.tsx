import { createSignal } from "solid-js";
import { MultiCombobox } from "../components/combobox/multi-combobox";
import type { ComboboxOption } from "../components/combobox/combobox";
import { DemoPage, DemoSection } from "./demo-helpers";

const SKILLS = [
  { value: "ts", label: "TypeScript" },
  { value: "rs", label: "Rust" },
  { value: "go", label: "Go" },
  { value: "py", label: "Python" },
  { value: "swift", label: "Swift" },
  { value: "kotlin", label: "Kotlin" },
  { value: "elixir", label: "Elixir" },
];

/* Fake server lookup for the async demo: a large in-memory list, filtered
 * after a 300 ms delay. */
const ALL_USERS: ComboboxOption[] = Array.from({ length: 200 }, (_, i) => ({
  value: `user-${i + 1}`,
  label: `User ${i + 1}`,
  keywords: [`u${i + 1}`],
}));
const fakeSearch = (q: string): Promise<ComboboxOption[]> =>
  new Promise((res) =>
    setTimeout(() => {
      const needle = q.toLowerCase();
      res(
        ALL_USERS.filter(
          (o) => o.label.toLowerCase().includes(needle) || o.value.toLowerCase().includes(needle),
        ).slice(0, 30),
      );
    }, 300),
  );

const NewMultiComboboxDemo = () => {
  const [many, setMany] = createSignal<string[]>(["ts", "rs", "go", "py"]);
  const [users, setUsers] = createSignal<string[]>([]);
  const [picks, setPicks] = createSignal<string[]>([]);
  const [tags, setTags] = createSignal([
    { value: "bug", label: "bug" },
    { value: "docs", label: "docs" },
  ]);
  const [picked, setPicked] = createSignal<string[]>([]);
  return (
    <DemoPage
      title="MultiCombobox"
      description="Searchable multi-select with removable chips."
    >
      <DemoSection
        title="Creatable"
        codeTitle="Create a tag and keep going"
        codeDescription="Same contract as Combobox, one difference that follows from the selection model: returning the new option APPENDS it to the selection rather than replacing it, and the popover stays open — creating one tag usually means creating another. Adding the option to your list is still yours."
        code={`const [tags, setTags] = createSignal([{ value: "bug", label: "bug" }, …]);
const [picked, setPicked] = createSignal<string[]>([]);

<MultiCombobox
  options={tags()}
  value={picked()}
  onValueChange={setPicked}
  creatable
  onCreate={(label) => {
    const opt = { value: label.toLowerCase(), label };
    setTags((prev) => [...prev, opt]);   // adding is always yours
    return opt;                           // returning it appends to the selection
  }}
/>`}
      >
        <div style={{ display: "flex", "flex-direction": "column", gap: "10px" }}>
          <MultiCombobox
            options={tags()}
            value={picked()}
            onValueChange={setPicked}
            creatable
            onCreate={(label) => {
              const opt = { value: label.toLowerCase(), label };
              setTags((prev) => [...prev, opt]);
              return opt;
            }}
            placeholder="Pick or create tags"
            searchPlaceholder="Type a tag…"
            width={280}
          />
          <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">
            selected → <code>{picked().join(", ") || "none"}</code>
            {"  ·  "}
            all tags → <code>{tags().map((t) => t.label).join(", ")}</code>
          </p>
        </div>
      </DemoSection>

      <DemoSection
        title="Controlled"
        codeTitle="value as string[] + onValueChange"
        codeDescription="Selected options render as removable chips in the trigger; picking an option in the popover toggles it instead of closing."
        code={`const SKILLS = [
  { value: "ts", label: "TypeScript" },
  { value: "rs", label: "Rust" },
  { value: "go", label: "Go" },
];

const [picks, setPicks] = createSignal<string[]>([]);

<MultiCombobox
  options={SKILLS}
  value={picks()}
  onValueChange={setPicks}
  placeholder="Pick some skills"
/>

<div class="zen-text-xs zen-text-zen-muted-fg">
  Picked: {picks().join(", ") || "—"}
</div>`}
      >
        <MultiCombobox
          options={SKILLS}
          value={picks()}
          onValueChange={setPicks}
          placeholder="Pick some skills"
        />
        <div class="zen-text-xs zen-text-zen-muted-fg">
          Picked: {picks().join(", ") || "—"}
        </div>
      </DemoSection>

      <DemoSection
        title="Overflow"
        codeTitle="maxDisplayed caps the chips, then +N more"
        codeDescription="With many selections the control would otherwise grow without limit. Unset, every chip shows."
        code={`<MultiCombobox
  options={SKILLS}
  value={many()}
  onValueChange={setMany}
  maxDisplayed={2}
/>`}
      >
        <MultiCombobox options={SKILLS} value={many()} onValueChange={setMany} maxDisplayed={2} aria-label="Skills, at most two chips shown" />
      </DemoSection>

      <DemoSection
        title="Async"
        codeTitle="onSearch replaces options"
        codeDescription="Called with the typed text after debounceMs of quiet, and with an empty string on first open. A slow answer to an older query is dropped. Chips keep their labels when the result page changes, and a selection the current page does not show is kept when you pick another."
        code={`<MultiCombobox
  onSearch={async (q) => (await fetch(\`/api/users?q=\${q}\`)).json()}
  value={users()}
  onValueChange={setUsers}
  debounceMs={300}
/>`}
      >
        <MultiCombobox
          onSearch={fakeSearch}
          value={users()}
          onValueChange={setUsers}
          debounceMs={300}
          placeholder="Assign users"
          aria-label="Assign users"
        />
        <div class="zen-text-xs zen-text-zen-muted-fg">
          Picked: {users().join(", ") || "—"}
        </div>
      </DemoSection>

      <DemoSection
        title="Clear all"
        codeTitle="showClearAll adds a Clear all row"
        codeDescription="Under the options while anything is selected. Off unless you set it."
        code={`<MultiCombobox
  options={SKILLS}
  defaultValue={["ts", "go"]}
  showClearAll
/>`}
      >
        <MultiCombobox options={SKILLS} defaultValue={["ts", "go"]} showClearAll aria-label="Skills, with Clear all" />
      </DemoSection>
    </DemoPage>
  );
};

export default NewMultiComboboxDemo;
