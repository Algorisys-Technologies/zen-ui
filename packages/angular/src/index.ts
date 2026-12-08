// Explicit named re-exports only — check:parity reads `export { … }` and cannot
// see `export *`.

export { Button, buttonVariants } from "./components/button/button";
export type { ButtonVariantProps } from "./components/button/button";

export { Checkbox } from "./components/checkbox/checkbox";
export type { CheckboxSize } from "./components/checkbox/checkbox";

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants, tabsTriggerVariants } from "./components/tabs/tabs";
export type { TabsListVariant, TabsOrientation } from "./components/tabs/tabs";

export {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogClose,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
  DialogContainer,
} from "./components/dialog/dialog";
export type { DialogContentVariant } from "./components/dialog/dialog";

export { LocaleProvider, injectLocale, provideLocale, ZEN_LOCALE } from "./components/locale/locale";
export type { LocaleContextValue, LocaleSettings, MessageKey, ZenMessages } from "./components/locale/locale";

export { Table, TableHeader, TableBody, TableFooter, TableHead, TableRow, TableCell, TableCaption } from "./components/data-table/table";
export { DataTable } from "./components/data-table/data-table";
