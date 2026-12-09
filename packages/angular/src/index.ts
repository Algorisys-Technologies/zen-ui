// Explicit named re-exports only — check:parity reads `export { … }` and cannot
// see `export *`.

export { Button, buttonVariants } from "./components/button/button";
export type { ButtonVariantProps } from "./components/button/button";

export { Checkbox } from "./components/checkbox/checkbox";
export type { CheckboxSize } from "./components/checkbox/checkbox";

export { RadioGroup, RadioGroupItem } from "./components/radio-group/radio-group";
export { Select } from "./components/select/select";
export type { SelectOption } from "./components/select/select";
export type { RadioSize } from "./components/radio-group/radio-group";

export { Slider } from "./components/slider/slider";
export type { SliderMark } from "./components/slider/slider";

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

// Theme — scopes a theme to a subtree. The document-wide switch is applyTheme()
// in core; injectTheme() is React's useTheme().
export { Theme } from "./components/theme/theme";
export { injectTheme, applyTheme, getInitialTheme, THEMES } from "./lib/theme";
export type { ThemeName, ThemeDescriptor } from "./lib/theme";

// DirectionProvider — `dir` for the DOM-reading components, Directionality for CDK.
export { DirectionProvider } from "./components/direction/direction";
export type { Direction } from "./components/direction/direction";

export { Table, TableHeader, TableBody, TableFooter, TableHead, TableRow, TableCell, TableCaption } from "./components/data-table/table";
export { DataTable } from "./components/data-table/data-table";
export { TreeTable } from "./components/tree-table/tree-table";
export {
  UrlDataTable,
  parseSortParam,
  serializeSortParam,
  parseFilterParam,
  serializeFilterParam,
} from "./components/url-data-table/url-data-table";
export type {
  UrlDataTableColumn,
  UrlDataTableFilter,
  UrlDataTableFilterOption,
  UrlDataTableParamNames,
} from "./components/url-data-table/url-data-table";
// Keyboard movement through rows and grid cells (DataTable's keyboard rows;
// any editable grid a consumer builds). Pure; shared by every binding.
export { rowKeyTarget, cellKeyTarget, ownsArrowKeys, ROW_PAGE_STEP } from "@algorisys/zen-ui-core/row-keys";
export type { GridCell } from "@algorisys/zen-ui-core/row-keys";
export type { TreeTableLoadError } from "./components/tree-table/tree-table";
export type {
  CellContext,
  CellEditPayload,
  Column,
  ColumnDef,
  ColumnFilter,
  ColumnFiltersState,
  ColumnMeta,
  ColumnOrderState,
  ColumnPinningState,
  ColumnSizingState,
  ColumnSort,
  DataTableApi,
  DataTableBulkContext,
  DataTableCell,
  DataTableManualPagination,
  DataTableMenuTarget,
  EditVariant,
  ExpandedState,
  FilterVariant,
  GroupingState,
  HeaderContext,
  NumberFilterValue,
  NumberOp,
  NumberRangeFilterValue,
  PaginationState,
  Renderable,
  Row,
  RowPinningState,
  RowSelectionState,
  SortingState,
  TextFilterValue,
  TextOp,
  Updater,
  VisibilityState,
} from "./components/data-table/types";

export {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from "./components/dialog/alert-dialog";

// Sheet / Drawer — Dialog's machinery with a slide-from-edge panel.
export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
  sheetContentVariants,
} from "./components/sheet/sheet";

// DropdownMenu — Radix's menu rules on the CDK overlay (machinery in components/menu).
export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuGroup,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuRadioGroup,
} from "./components/dropdown-menu/dropdown-menu";
// ContextMenu — DropdownMenu's rows, opened at the pointer / from the menu key.
export {
  ContextMenu,
  ContextMenuTrigger,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuCheckboxItem,
  ContextMenuRadioItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuGroup,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuRadioGroup,
} from "./components/context-menu/context-menu";
// Popover — CDK overlay: side/align with flip, separate anchor, modal.
export { Popover, PopoverTrigger, PopoverContent, PopoverAnchor } from "./components/popover/popover";
export type { PopoverSide, PopoverAlign } from "./components/popover/popover";

// MessagePopover — aggregated validation summary on the Popover; a message with a targetId lands on its field.
export { MessagePopover } from "./components/message-popover/message-popover";
export type { Message, MessageType } from "./components/message-popover/message-popover";

// NotificationsInbox — bell + Popover panel, grouped by day, unread badge, per-row action templates.
export { NotificationsInbox } from "./components/notifications-inbox/notifications-inbox";
export type { Notification } from "./components/notifications-inbox/notifications-inbox";

// Tooltip — CDK overlay: Radix's delays, skip window, hoverable content, arrow.
export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "./components/tooltip/tooltip";

export { Input } from "./components/input/input";
export { DEFAULT_EMAIL_DOMAINS } from "./components/input/input.constants";
export { Textarea } from "./components/textarea/textarea";
export { NativeSelect } from "./components/native-select/native-select";
export { Label, labelVariants } from "./components/label/label";
export { Switch } from "./components/switch/switch";
export type { SwitchSize } from "./components/switch/switch";
export { Badge, badgeVariants } from "./components/badge/badge";
export type { BadgeVariantProps } from "./components/badge/badge";
export { Separator } from "./components/separator/separator";
export { Icon, ZEN_ICON_NAMES } from "./components/icon/icon";
export type { IconName } from "./components/icon/icon";
export { Link, linkVariants } from "./components/link/link";
export type { LinkSize } from "./components/link/link";
export { Search } from "./components/search/search";
export type { SearchSize } from "./components/search/search";

// Calendar + DatePicker — react-day-picker's grid, keys and stylesheet, written out; the picker in a Popover.
export { Calendar } from "./components/calendar/calendar";
export { DatePicker } from "./components/date-picker/date-picker";
// DateInput — a typed date in the locale's order; the calendar as a second way in.
export { DateInput, isTypedDate } from "./components/date-input/date-input";
export type { DateOrder } from "./components/date-input/date-input";
// DateRangePicker — a range Calendar (two months) in a Popover, applied with Done.
export { DateRangePicker } from "./components/date-range-picker/date-range-picker";
export type { DateRange } from "./components/date-range-picker/date-range-picker";
// InputOTP — one <input> per digit, zero-dependency.
export { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator } from "./components/otp/otp";
// MaskInput — fixed-template input; engine shared via core.
export { MaskInput } from "./components/mask-input/mask-input";
export type { MaskRules } from "./components/mask-input/mask-input";

// Survey primitives: Rating (stars), NPS (0–10), Likert (agree/disagree scale).
export { Rating } from "./components/survey/rating";
export { NPS } from "./components/survey/nps";
export { Likert } from "./components/survey/likert";
export type { LikertOption } from "./components/survey/likert";

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter, cardVariants } from "./components/card/card";
export type { CardVariantProps } from "./components/card/card";
export { SelectableCard, SelectableCardGroup } from "./components/card/selectable-card";
export { Paper, PaperHeader, PaperTitle, PaperDescription, PaperContent, PaperFooter } from "./components/paper/paper";
export type { PaperVariantProps } from "./components/paper/paper";
export {
  EmptyState,
  EmptyStateIcon,
  EmptyStateTitle,
  EmptyStateDescription,
  EmptyStateActions,
  emptyStateVariants,
} from "./components/empty-state/empty-state";
export type { EmptyStateVariantProps } from "./components/empty-state/empty-state";
export { Avatar, AvatarImage, AvatarFallback, AvatarGroup } from "./components/avatar/avatar";
export type { AvatarSize } from "./components/avatar/avatar";
export { Progress } from "./components/progress/progress";
export type { ProgressSize, ProgressColor } from "./components/progress/progress";
export { Loading, spinnerVariants } from "./components/loading/loading";
export { Skeleton } from "./components/skeleton/skeleton";
export {
  Alert,
  AlertIcon,
  AlertContent,
  AlertTitle,
  AlertDescription,
  AlertActions,
  AlertClose,
  alertVariants,
} from "./components/alert/alert";
export type { AlertVariantProps } from "./components/alert/alert";

export {
  Banner,
  BannerIcon,
  BannerContent,
  BannerTitle,
  BannerDescription,
  BannerActions,
  BannerClose,
  bannerVariants,
} from "./components/banner/banner";
export type { BannerVariantProps } from "./components/banner/banner";
export { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "./components/accordion/accordion";
export { Collapsible, CollapsibleTrigger, CollapsibleContent } from "./components/collapsible/collapsible";
export { ScrollArea, ScrollBar } from "./components/scroll-area/scroll-area";

// Stack — flexbox layout primitive.
export { Stack } from "./components/stack/stack";
// Page + Bar — the structural frame: only the content scrolls; three-slot bar.
export { Page, Bar } from "./components/page/page";
// Breadcrumb — every part an attribute on its native element (nav / ol / li / a / span).
export {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
  BreadcrumbEllipsis,
} from "./components/breadcrumb/breadcrumb";
// SkipToContent — WCAG 2.4.1 keyboard bypass.
export { SkipToContent, SKIP_TO_CONTENT_CLASS } from "./components/skip-to-content/skip-to-content";
// Toast — the compound parts, Toaster, and the imperative toast() every binding takes.
export {
  Toast,
  ToastProvider,
  ToastViewport,
  ToastTitle,
  ToastDescription,
  ToastAction,
  ToastClose,
  toastVariants,
} from "./components/toast/toast";
export { Toaster } from "./components/toast/toaster";
export type { ToasterPosition } from "./components/toast/toaster";
export { useToast, toast } from "./components/toast/use-toast";
export type { ToastDescriptor, ToastInput, ToastOptions, ToastPromiseMessages } from "./components/toast/use-toast";

export { PasswordInput } from "./components/password-input/password-input";
export { NumberField } from "./components/number-field/number-field";
export { AmountField, QuantityField } from "./components/amount-field/amount-field";

// Form primitives — React's shadcn pattern, on Angular's reactive or signal forms.
export {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormDescription,
  FormMessage,
  useFormField,
} from "./components/form-builder/form";

// Bound* fields — name, label, rules; the frame drawn for you.
export {
  BoundInput,
  BoundTextarea,
  BoundSelect,
  BoundCheckbox,
  BoundSwitch,
  BoundRadioGroup,
  BoundSlider,
} from "./components/form-builder/bound-fields";
export type { SelectOption as BoundSelectOption } from "./components/select/select";
// Splitter — resizable panes; the geometry is core's (check:splitter), shared by every binding.
export { Splitter, SplitterPanel, SplitterHandle } from "./components/splitter/splitter";
export type { SplitterOrientation, SplitterPanelConstraint } from "./components/splitter/splitter";
export {
  normalizeSizes,
  dragHandle,
  handleBounds,
  splitterKeyDelta,
  mirrorDelta,
  SPLITTER_STEP,
  SPLITTER_STEP_LARGE,
} from "@algorisys/zen-ui-core/splitter";
// Timeline — an ordered list of events with a rail, markers, timestamps and date groups.
export { Timeline } from "./components/timeline/timeline";
export type { TimelineItem, TimelineState } from "./components/timeline/timeline";
// Keyboard shortcuts: key caps, a registry with scopes, and the "?" overlay. React's hooks are inject functions.
export {
  ShortcutProvider,
  ShortcutHelp,
  Kbd,
  injectShortcut,
  injectShortcuts,
  keyshortcut,
  shortcutLabel,
  detectPlatform,
} from "./components/shortcuts/shortcuts";
export type { ShortcutOptions, ShortcutHelpGroup } from "./components/shortcuts/shortcuts";
// Stepper / Wizard — compound API for multi-step flows; injectStepper() is React's useStepper().
export { Stepper, StepperList, StepperPanel, StepperNavigation, injectStepper } from "./components/stepper/stepper";
export type { StepperStep, StepStatus } from "./components/stepper/stepper";
// StatCard — a labelled figure on the Card surface; the host is the caller's <a>, <button> or <zen-stat-card>.
export { StatCard } from "./components/stat-card/stat-card";
export type { StatCardTrend, StatCardColor } from "./components/stat-card/stat-card";
// Tile and TileGrid — a launchpad: one tab stop, arrows by the columns as laid out.
export { Tile, TileGrid } from "./components/tile/tile";
// Pagination — standalone page navigator on the caller's <nav>.
export { Pagination, usePaginationRange } from "./components/pagination/pagination";
export {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarHeaderLabel,
  SidebarMenuBadge,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  SidebarMenuSubLabel,
  SidebarTrigger,
  useSidebar,
} from "./components/sidebar/sidebar";
// PhoneInput — composes the data-driven Select (dial code) with Input (number).
export { PhoneInput } from "./components/phone-input/phone-input";
export type { PhoneValue } from "./components/phone-input/phone-input";
export { COUNTRY_CODES, COUNTRY_NAMES } from "./components/phone-input/phone-input.constants";

// TagInput — type + Enter chip input.
export { TagInput } from "./components/tag-input/tag-input";

// ColorPicker + ColorPalette (swatch grid + the platform's own picker; colour maths in core).
export { ColorPicker } from "./components/color-picker/color-picker";
export { ColorPalette } from "./components/color-picker/color-palette";
export type { ColorOption } from "@algorisys/zen-ui-core/color";
// Listbox helpers (windowed rendering for large option lists).
export { VirtualizedItems } from "./components/listbox/virtualized-items";
// Combobox + MultiCombobox (cmdk's filter and keyboard on the Popover; sync or async option loading).
export { Combobox } from "./components/combobox/combobox";
export type { ComboboxOption } from "./components/combobox/combobox";
export { MultiCombobox } from "./components/combobox/multi-combobox";
// Command parts — cmdk's palette as compound components (the engine Combobox's panel reproduces).
export {
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandSeparator,
  CommandLoading,
} from "./components/combobox/command";
// QRCode + Barcode — codes drawn as SVG from core's encoder.
export { QRCode, Barcode } from "./components/barcode/barcode";
export type { BarcodeFormat, QrEcc } from "./components/barcode/barcode";
// Carousel — a scroll-snap strip; every child is a slide.
export { Carousel } from "./components/carousel/carousel";
// Button family — ToggleButton / SegmentedButtonItem on the native <button>; SplitButton on DropdownMenu.
export { ToggleButton, SegmentedButton, SegmentedButtonItem, SplitButton } from "./components/button/button-family";
// FAB — a fixed container around a round Button.
export { FAB } from "./components/fab/fab";
// Object atoms — ObjectStatus / Number / Identifier / Marker.
export {
  ObjectStatus,
  ObjectNumber,
  ObjectIdentifier,
  ObjectMarker,
  objectStatusVariants,
} from "./components/object/object";
export type { ObjectState, ObjectMarkerType } from "./components/object/object";
// Toolbar — actions collapse into an overflow menu.
export { Toolbar } from "./components/toolbar/toolbar";
export type { ToolbarAction } from "./components/toolbar/toolbar";
// DocumentTabs — a workspace's open documents; the panels are the app's.
export { DocumentTabs } from "./components/document-tabs/document-tabs";
export type { DocumentTab } from "./components/document-tabs/document-tabs";
// PageHeader — a heading with a back affordance and one action.
export { PageHeader } from "./components/page-header/page-header";
// ShellBar — the global application header.
export { ShellBar } from "./components/shellbar/shellbar";
export type { ShellBarItem, ShellBarMenuItem, ShellBarProfile } from "./components/shellbar/shellbar";
// StatusBar — the strip along the bottom of an app; items give way by priority.
export { StatusBar } from "./components/status-bar/status-bar";
export type { StatusBarItem, StatusBarColor } from "./components/status-bar/status-bar";
export { statusBarCollapse, statusBarSides } from "@algorisys/zen-ui-core/status-bar";
export type { StatusBarAlign, StatusBarLayoutItem } from "@algorisys/zen-ui-core/status-bar";
// FlexibleColumnLayout — 1–3 column master-detail; the arithmetic is core's (check:flexible-column-layout).
export { FlexibleColumnLayout } from "./components/flexible-column-layout/flexible-column-layout";
export type {
  FlexibleColumnLayoutType,
  FlexibleColumnLayoutChangeDetail,
  FlexibleColumnName,
} from "./components/flexible-column-layout/flexible-column-layout";
// DynamicPage — the header snaps away as the page's own scroller scrolls.
export { DynamicPage, DynamicPageTitle, DynamicPageHeader, DynamicPageFooter } from "./components/dynamic-page/dynamic-page";
// ObjectPageLayout — anchored sections with a scroll-spy.
export { ObjectPageLayout } from "./components/object-page/object-page";
export type { ObjectPageSection, ObjectPageSubSection } from "./components/object-page/object-page";
// Shop floor (MES) — states, OEE, the plant board and live production figures; the logic is core's.
export { StatePill } from "./components/state-pill/state-pill";
export type { StatePillSize } from "./components/state-pill/state-pill";
export {
  MACHINE_STATES,
  isAvailabilityLoss,
  isMachineState,
  machineStateCategory,
  machineStateMessageKey,
  machineStateTone,
} from "@algorisys/zen-ui-core/machine-state";
export type { MachineState, MachineStateCategory, MachineStateTone } from "@algorisys/zen-ui-core/machine-state";
export { OeeGauge } from "./components/oee-gauge/oee-gauge";
export type { OeeGaugeSize } from "./components/oee-gauge/oee-gauge";
export { DEFAULT_OEE_BANDS, gaugeAngle, oeeBand, oeeFromCounts } from "@algorisys/zen-ui-core/oee";
export type { OeeBand, OeeBands, OeeFactors, OeeInputs, OeeResult } from "@algorisys/zen-ui-core/oee";
export { StateTimeline } from "./components/state-timeline/state-timeline";
export type { StateTimelineSize } from "./components/state-timeline/state-timeline";
export {
  durationMessage,
  layoutStateTimeline,
  layoutTimelineEvents,
  stateTimelineTotals,
  timelineTicks,
} from "@algorisys/zen-ui-core/state-timeline";
export type {
  StateSegment,
  StateSegmentInput,
  StateTimelineWindow,
  TimelineEvent,
  TimelineEventInput,
  TimelineTicks,
} from "@algorisys/zen-ui-core/state-timeline";
export { AndonBoard, AndonTile } from "./components/andon/andon";
export type { AndonItem } from "./components/andon/andon";
export {
  ANDON_TONE_ORDER,
  DEFAULT_ANDON_STALE_MS,
  andonShowsClock,
  boardFreshness,
  sortAndonTiles,
} from "@algorisys/zen-ui-core/andon";
export type { AndonSortable } from "@algorisys/zen-ui-core/andon";
export { ProductionProgress } from "./components/production-progress/production-progress";
export { productionProgress, segmentFill } from "@algorisys/zen-ui-core/production-progress";
export type { ProductionCounts, ProductionProgressResult } from "@algorisys/zen-ui-core/production-progress";
export { LiveIndicator } from "./components/live-indicator/live-indicator";
export { liveState } from "@algorisys/zen-ui-core/live";
export type { LiveState } from "@algorisys/zen-ui-core/live";
export { ShiftNavigator } from "./components/shift-navigator/shift-navigator";
export {
  addPlantDays,
  nextShift,
  plantDayOf,
  previousShift,
  shiftAt,
  shiftWindow,
  wallClockToInstant,
} from "@algorisys/zen-ui-core/shifts";
export type { ShiftDef, ShiftRef, ShiftWindow } from "@algorisys/zen-ui-core/shifts";
export { PlannedVsActual } from "./components/planned-vs-actual/planned-vs-actual";
export { planAt, plannedVsActual, readingAt } from "@algorisys/zen-ui-core/planned-vs-actual";
export type { CountPoint, PlannedVsActualInput, PlannedVsActualResult } from "@algorisys/zen-ui-core/planned-vs-actual";
export { RateBars } from "./components/rate-bars/rate-bars";
export { rateBuckets } from "@algorisys/zen-ui-core/rate-bars";
export type { RateBucket, RateBucketsInput } from "@algorisys/zen-ui-core/rate-bars";
export { LineCard } from "./components/line-card/line-card";
export { lineEta } from "@algorisys/zen-ui-core/line-eta";
export type { LineEta } from "@algorisys/zen-ui-core/line-eta";
// Micro charts — sparkline-sized SVG trend marks for a table cell or card.
export {
  MicroLineChart,
  MicroBarChart,
  MicroBulletChart,
  MicroDeltaChart,
  MicroRadialChart,
} from "./components/micro-chart/micro-chart";
export type { MicroChartColor } from "./components/micro-chart/micro-chart";

// Uploads and data capture.
// FileUpload — drop zone around a native file input; accept / size / count rules.
export { FileUpload } from "./components/file-upload/file-upload";
export type { FileRejection } from "./components/file-upload/file-upload";
// ChunkUploader — a large file in pieces; the plan and retry policy are core's.
export { ChunkUploader } from "./components/chunk-uploader/chunk-uploader";
export type { ChunkMeta, ChunkUploadStatus } from "./components/chunk-uploader/chunk-uploader";
export {
  planChunks,
  shouldRetry,
  nextAttemptDelay,
  uploadProgress,
  DEFAULT_CHUNK_SIZE,
  DEFAULT_MAX_ATTEMPTS,
} from "@algorisys/zen-ui-core/chunk-upload";
export type { ChunkPlanItem } from "@algorisys/zen-ui-core/chunk-upload";
// UploadCollection — the list of uploaded files; status, rename, remove, retry.
export { UploadCollection } from "./components/upload-collection/upload-collection";
export type { UploadItem, UploadStatus } from "./components/upload-collection/upload-collection";
// ReasonCodePicker — a touch grid of reasons; search and category chips.
export { ReasonCodePicker } from "./components/reason-code-picker/reason-code-picker";
export { filterReasons, reasonCategories } from "@algorisys/zen-ui-core/reason-codes";
export type { ReasonCode } from "@algorisys/zen-ui-core/reason-codes";
// ScanInput — a field for a keyboard-wedge barcode scanner; scan vs typing by timing.
export { ScanInput } from "./components/scan-input/scan-input";
export type { ScanSource } from "./components/scan-input/scan-input";
export { DEFAULT_SCAN_OPTIONS, classifyEntry, createScanBuffer } from "@algorisys/zen-ui-core/scan";
export type { KeyAt, ScanBuffer, ScanOptions } from "@algorisys/zen-ui-core/scan";
// MeasurementInput — a reading judged against its limits as it is typed.
export { MeasurementInput } from "./components/measurement-input/measurement-input";
export { judgeMeasurement, measurementScale } from "@algorisys/zen-ui-core/measurement";
export type { MeasurementJudgement, MeasurementScale, MeasurementSpec, MeasurementVerdict } from "@algorisys/zen-ui-core/measurement";
// ColumnMapper — map a spreadsheet's columns onto fields, with a checked preview.
export { ColumnMapper } from "./components/column-mapper/column-mapper";
export {
  autoMap,
  columnKeys,
  detectDelimiter,
  isNewFieldTarget,
  newFieldTarget,
  parseDelimited,
  parseImportDate,
  validateMapping,
} from "@algorisys/zen-ui-core/column-mapper";
export type { CellErrorKind, ColumnMapping, MapperField, MappingValidation } from "@algorisys/zen-ui-core/column-mapper";
// StepRunner — operator work instructions one step at a time; the state machine is core's.
export { StepRunner } from "./components/step-runner/step-runner";
export type { StepRunnerStep } from "./components/step-runner/step-runner";
export { canCompleteStep, stepRunnerState } from "@algorisys/zen-ui-core/step-runner";
export type { StepBlock, StepDef, StepRecord, StepRecordStatus, StepRunnerState, StepRunStatus } from "@algorisys/zen-ui-core/step-runner";
// CapacityHeatmap — booked against available hours, resource by period; the grid is core's.
export { CapacityHeatmap } from "./components/capacity-heatmap/capacity-heatmap";
export { capacityCell, capacityGrid } from "@algorisys/zen-ui-core/capacity";
export type { CapacityCell, CapacityGrid, CapacityGridInput, CapacityStatus } from "@algorisys/zen-ui-core/capacity";
// GenealogyGraph — trace a lot both ways; the trace is core's.
export { GenealogyGraph } from "./components/genealogy-graph/genealogy-graph";
export type { GenealogyNode } from "./components/genealogy-graph/genealogy-graph";
export { traceGenealogy } from "@algorisys/zen-ui-core/genealogy";
export type { GenealogyEdge, GenealogyNodeInput, GenealogyTrace } from "@algorisys/zen-ui-core/genealogy";
// RoutingGraph — a process's steps and links; layout and cycle checks are core's.
export { RoutingGraph } from "./components/routing-graph/routing-graph";
export type { RoutingStep, RoutingStepStatus } from "./components/routing-graph/routing-graph";
export { canAddLink, effectiveLinks, routingLayout, startableSteps, wouldCreateCycle } from "@algorisys/zen-ui-core/routing";
export type { LinkRefusal, RoutingLayout, RoutingLink, RoutingStepInput } from "@algorisys/zen-ui-core/routing";
// Tree — hierarchical, expandable list on the native <ul> (WAI-ARIA tree pattern, plus type-ahead).
export { Tree } from "./components/tree/tree";
export type { TreeNode } from "./components/tree/tree";
// TreeSelect — pick one node from a hierarchy; tree logic in core.
export { TreeSelect } from "./components/tree-select/tree-select";
export type { TreeSelectNode } from "./components/tree-select/tree-select";
// LookupField — pick a row from a table of choices; search and ranking in core.
export { LookupField } from "./components/lookup-field/lookup-field";
export type { LookupColumn } from "./components/lookup-field/lookup-field";
// SortableList — CDK DragDrop for the pointer, core's keyboard model and announcements.
export { SortableList, SortableListItem, SortableListHandle } from "./components/sortable-list/sortable-list";
export { moveItem, reduceReorder, keyToReorderAction, DEFAULT_REORDER_ANNOUNCEMENTS } from "@algorisys/zen-ui-core/sortable";
export type {
  PickedUp,
  ReorderAction,
  ReorderIntent,
  ReorderResult,
  ReorderOrientation,
  ReorderAnnouncements,
} from "@algorisys/zen-ui-core/sortable";
// SelectDialog / ValueHelp / ViewSettingsDialog — the pickers, on Dialog (+ Tabs).
export { SelectDialog } from "./components/select-dialog/select-dialog";
export type { SelectDialogItem } from "./components/select-dialog/select-dialog";
export { ValueHelp } from "./components/value-help/value-help";
export type { ValueHelpCondition, ValueHelpOperator, ValueHelpResult } from "./components/value-help/value-help";
export { ViewSettingsDialog } from "./components/view-settings/view-settings-dialog";
export type { ViewSettingsValue, ViewSettingsItem, ViewSettingsFilterGroup } from "./components/view-settings/view-settings-dialog";
// FilterBuilder / ViewManager / FilterBar — filtering and saved views, on core's filter + views logic.
export { FilterBuilder } from "./components/filter-builder/filter-builder";
export type { FilterField, FilterGroup, FilterNode, FilterCondition, FilterOperator } from "./components/filter-builder/filter-builder";
export { ViewManager } from "./components/view-manager/view-manager";
export type { SavedView } from "./components/view-manager/view-manager";
export { FilterBar } from "./components/filter-bar/filter-bar";
export type { FilterBarField } from "./components/filter-bar/filter-bar";
// TimePicker (segmented HH:MM[:SS], 12h / 24h) and DateTimePicker (Calendar + TimePicker in one Popover).
export { TimePicker } from "./components/time-picker/time-picker";
export { DateTimePicker } from "./components/date-time-picker/date-time-picker";
// DynamicDateRange (semantic periods; the value is the question, not the answer).
export { DynamicDateRange } from "./components/dynamic-date-range/dynamic-date-range";
export type { DateRangeValue, DateRangeOperator, ResolvedRange, OperatorMeta } from "@algorisys/zen-ui-core/date-range";
export { resolveDateRange, formatDateRangeValue, DATE_RANGE_OPERATORS, parseISODate, toISODate } from "@algorisys/zen-ui-core/date-range";
// RecurrencePicker (an RRULE form) and ReminderPicker (minutes before the start).
export { RecurrencePicker, describeRecurrence } from "./components/recurrence-picker/recurrence-picker";
export type { Weekday } from "./components/recurrence-picker/recurrence-picker";
export { ReminderPicker, describeReminder } from "./components/reminder-picker/reminder-picker";
export { REMINDER_PRESETS } from "@algorisys/zen-ui-core/recurrence-form";
// EventCalendar (month, week / day time grids, agenda) and PlanningCalendar (resources by time).
export { EventCalendar } from "./components/event-calendar/event-calendar";
export type {
  CalendarEvent,
  CalendarEventChange,
  CalendarEventRenderContext,
  CalendarEventState,
  CalendarEventVariant,
  CalendarSlot,
} from "./components/event-calendar/event-calendar";
export { expandRecurrence, parseRRule, formatRRule, RecurrenceError, eventCalendarRange } from "@algorisys/zen-ui-core/event-calendar";
export type {
  EventCalendarView,
  RecurrenceRule,
  RecurrenceByDay,
  RecurrenceFrequency,
  Occurrence,
} from "@algorisys/zen-ui-core/event-calendar";
export { PlanningCalendar } from "./components/planning-calendar/planning-calendar";
export type {
  PlanningView,
  PlanningRow,
  PlanningAppointment,
  PlanningAppointmentState,
  PlanningAppointmentChange,
  PlanningAppointmentRenderContext,
} from "./components/planning-calendar/planning-calendar";
// TimerBadge / TestCountdownBar (a deadline, not a decrementing number; maths in core).
export { TimerBadge, TestCountdownBar } from "./components/countdown/countdown";
export type { CountdownLevel } from "./components/countdown/countdown";
export {
  remainingMs,
  formatCountdown,
  countdownLevel,
  crossedThresholds,
  DEFAULT_COUNTDOWN_THRESHOLDS,
} from "@algorisys/zen-ui-core/countdown";
// Pivot — PivotWorkbench (CDK DragDrop + a menu per chip as the keyboard path) and PivotGrid (windowed both ways); the model from core.
export { PivotWorkbench } from "./components/pivot/pivot-workbench";
export { PivotGrid } from "./components/pivot/pivot-grid";
export { PivotDropZone } from "./components/pivot/pivot-drop-zone";
export { PivotFieldChip } from "./components/pivot/pivot-field-chip";
export { PivotFilterMenu } from "./components/pivot/pivot-filter-menu";
export {
  createEmptyLayout,
  moveFieldToZone,
  removeFieldFromLayout,
  updateValueAggregation,
  zoneOf,
  zoneLabel,
  fieldLabel,
  availableFields,
  isLayoutRenderable,
  defaultAggregationForField,
  normalizeFilterSelection,
  isFilterActive,
  isValueSelected,
  hasActiveFilters,
  describeFilterSelection,
  describeMove,
  PIVOT_ZONES,
  PIVOT_AGGREGATIONS,
} from "@algorisys/zen-ui-core/pivot";
export type {
  PivotLayout,
  PivotField,
  PivotFieldType,
  PivotValueField,
  PivotZone,
  PivotAggregation,
  PivotFilters,
  PivotFilterSelection,
  PivotFilterOptionsBody,
  PivotMembersRequest,
  PivotMembersResult,
  PivotSort,
  SortDirection,
} from "@algorisys/zen-ui-core/pivot";
// SpreadsheetGrid / SheetCalculator — editable cells over core's formula evaluator.
export { SpreadsheetGrid, SheetCalculator } from "./components/spreadsheet-grid/spreadsheet-grid";
export {
  parseRef,
  formatRef,
  expandRange,
  evaluateFormula,
  formatCellValue,
  isCellError,
  CELL_ERRORS,
} from "@algorisys/zen-ui-core/spreadsheet";
export type { CellMap, CellValue, CellFormat, CellRef, CellError } from "@algorisys/zen-ui-core/spreadsheet";
// Gantt and ProductionSchedule — the schedule charts, on one shared ScheduleGrid
// (axis, frozen pane, row windowing, connectors, treegrid keyboard). Maths in core.
export { Gantt } from "./components/gantt/gantt";
export type { GanttTask, GanttAssignee } from "./components/gantt/gantt";
export type {
  GanttAnchoredView,
  GanttBarAnchor,
  GanttCalendar,
  GanttCalendarException,
  GanttColumnUnit,
  GanttConnector,
  GanttDependency,
  GanttDependencyStyle,
  GanttDependencyType,
  GanttFitOptions,
  GanttFlattenOptions,
  GanttPaneColumn,
  GanttRow,
  GanttSegmentOptions,
  GanttSpan,
  GanttTaskNode,
  GanttTaskStatus,
  GanttView,
  GanttWorkingPeriod,
} from "@algorisys/zen-ui-core/gantt";
export {
  GANTT_CALENDAR_24_7,
  GANTT_PANE_COLUMNS,
  ganttAddWorkingMs,
  ganttFitRange,
  ganttFitUnit,
  ganttIsWorking,
  ganttSubWorkingMs,
  ganttPaneColumns,
  ganttRangeColumns,
  ganttSpanLabel,
  ganttWorkingMs,
  ganttWorkingPeriodsOn,
  ganttWorkingSegments,
} from "@algorisys/zen-ui-core/gantt";
export { ProductionSchedule } from "./components/production-schedule/production-schedule";
export type {
  ProductionResource,
  ProductionOperation,
  ProductionPaneColumn,
} from "./components/production-schedule/production-schedule";
export type {
  ProductionConflict,
  ProductionConflictKind,
  ProductionFlatten,
  ProductionFlattenOptions,
  ProductionLoadBucket,
  ProductionLoadOptions,
  ProductionOperationNode,
  ProductionPlacement,
  ProductionPlacementOptions,
  ProductionResourceNode,
  ProductionRow,
  ProductionSetupMatrix,
} from "@algorisys/zen-ui-core/production";
export {
  flattenProductionResources,
  packProductionLanes,
  productionConflicts,
  productionLoad,
  productionPeakLoad,
  productionPlacement,
  productionSequenceConflicts,
  productionSetupMinutes,
  productionSetupPlan,
  productionLateMs,
} from "@algorisys/zen-ui-core/production";
export {
  productionReschedule,
  productionPlaceProposal,
  productionNextFreeStart,
  snapToMinutes,
  PRODUCTION_DRAG_TYPE,
} from "@algorisys/zen-ui-core/reschedule";
export type {
  ProductionMove,
  ProductionProposal,
  ProductionRescheduleOptions,
  ProductionShift,
} from "@algorisys/zen-ui-core/reschedule";
export { productionCriticalPath } from "@algorisys/zen-ui-core/critical-path";
export type {
  ProductionCriticalPath,
  ProductionCriticalPathOptions,
  ProductionFloat,
} from "@algorisys/zen-ui-core/critical-path";
export { ScheduleBacklog } from "./components/schedule-backlog/schedule-backlog";
export type { BacklogItem } from "./components/schedule-backlog/schedule-backlog";
// DiffView (before/after as a table; the diffing is core's computeDiff).
export { DiffView } from "./components/diff-view/diff-view";
export { computeDiff, parseSnapshot, isKeyed } from "@algorisys/zen-ui-core/diff";
export type { DiffRow, DiffKind, DiffOptions, DiffSnapshot } from "@algorisys/zen-ui-core/diff";
// DocumentViewer (images directly; PDFs in the browser's own viewer, no pdf.js).
export { DocumentViewer } from "./components/document-viewer/document-viewer";
export {
  inferDocumentKind,
  clampZoom,
  zoomStep,
  normalizeRotation,
  fitScale,
  DOCUMENT_ZOOM_MIN,
  DOCUMENT_ZOOM_MAX,
} from "@algorisys/zen-ui-core/document";
export type { DocumentKind, DocumentFit, DocumentSize } from "@algorisys/zen-ui-core/document";
// DiagramCanvas / ArchitectureDraw (an editor embedded in an iframe over postMessage).
export {
  DiagramCanvas,
  ArchitectureDraw,
  DEFAULT_DIAGRAM_EMBED_URL,
  DEFAULT_YAPPYDRAW_EMBED_URL,
} from "./components/diagram-canvas/diagram-canvas";
export type { DiagramProvider } from "./components/diagram-canvas/diagram-canvas";
// Map (a raster tile map drawn by the component; tile maths in core's map-tiles, no leaflet).
export { Map } from "./components/map/map";
export type { MapMarker } from "./components/map/map";

// Media and capture — Camera and QRScanner on getUserMedia / BarcodeDetector
// (no third-party code); MediaTimeline and Waveform on core's media math
// (check:media); the proctor grid displays streams it is given.
export { Camera } from "./components/camera/camera";
export { QRScanner } from "./components/qr-scanner/qr-scanner";
export type { QRScannerScan } from "./components/qr-scanner/qr-scanner";
export { MediaTimeline } from "./components/media-timeline/media-timeline";
export { Waveform } from "./components/waveform/waveform";
export { formatMediaTime, MIN_MEDIA_RANGE } from "@algorisys/zen-ui-core/media";
export type { MediaRange, MediaRangeMode, WaveformClip } from "@algorisys/zen-ui-core/media";
export { ProctorStreamGrid, ProctorFlagOverlay } from "./components/proctor/proctor";
export type { ProctorFlag, ProctorFlagLevel, ProctorParticipant } from "./components/proctor/proctor";

// Chart and AnalyticChart: native SVG, no chart library (core/chart-scene lays them out).
export { Chart } from "./components/chart/chart";
export type { ChartSeries } from "./components/chart/chart";
export {
  AnalyticChart,
  registerChartKind,
  getChartKind,
  chartKinds,
  selectionAt,
} from "./components/analytic-chart/analytic-chart";
export type { ChartKind } from "./components/analytic-chart/analytic-chart";
export { makeFormatter, seriesOf, toNumber } from "@algorisys/zen-ui-core/analytic-chart-model";
export type {
  AnalyticChartSpec,
  AnalyticSeries,
  ChartContext,
  ChartSelection,
  ChartTable,
  ChartTheme,
  ChartRow,
  ValueFormat,
} from "@algorisys/zen-ui-core/analytic-chart-model";
export type { Slice } from "@algorisys/zen-ui-core/chart";
export { CHART_PALETTE, arcPath, polarPoint } from "@algorisys/zen-ui-core/chart";
// What a natively drawn ChartKind returns, and the layout helpers the built-ins use.
export type { ChartScene, SceneContext, SceneMark, ScenePoint, SceneTooltip } from "@algorisys/zen-ui-core/chart-scene";
export { niceScale, columnLayout, linePath, monotonePath, project } from "@algorisys/zen-ui-core/chart-scene";
// CodeEditor / IDEWindow (no Monaco: a textarea over core's tokenizer; editing rules in core/code-edit).
export { CodeEditor, IDEWindow, CODE_LANGUAGES } from "./components/code-editor/code-editor";
export type { CodeFile, CodeLanguage } from "./components/code-editor/code-editor";
// RichText (no jodit: contenteditable + Range commands; allow-list sanitiser in core/html-sanitize).
export { RichText, renderMath } from "./components/rich-text/rich-text";
