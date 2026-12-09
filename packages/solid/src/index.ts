// ============================================================================
// @algorisys/zen-ui-solid — public exports
// ============================================================================
// Side-effect CSS imports. Tokens must load before any UnoCSS utility
// (bg-zen-*, text-zen-*, …) is evaluated, otherwise those classes
// resolve to var(--zen-color-…) → empty.
// Only `--zen-*` custom properties and `.zen-*` classes ship from here. The
// element reset is opt-in via `@algorisys/zen-ui-solid/preflight` so the library
// cannot restyle a consumer's document — see docs/css-interop.md.
import "@algorisys/zen-ui-core/tokens.css";
import "virtual:uno.css";

// Theming
export { useTheme, applyTheme, getInitialTheme, THEMES } from "./lib/theme";
export type { ThemeName, ThemeDescriptor } from "./lib/theme";

// Utility
export { cn } from "./lib/cn";
export type { PolymorphicProps } from "./lib/polymorphic";

// ---------------------------------------------------------------------------
// Tier 1 — zero-dep primitives
// ---------------------------------------------------------------------------

export { Button, buttonVariants } from "./components/button/button";

export {
  ToggleButton,
  SegmentedButton,
  SegmentedButtonItem,
  SplitButton,
} from "./components/button/button-family";
export type {
  ToggleButtonProps,
  SegmentedButtonProps,
  SegmentedButtonItemProps,
  SplitButtonProps,
} from "./components/button/button-family";
export type { ButtonProps } from "./components/button/button";

export { Page, Bar } from "./components/page/page";
export type { PageProps, BarProps } from "./components/page/page";

export { PageHeader } from "./components/page-header/page-header";
export type { PageHeaderProps } from "./components/page-header/page-header";

export { Toolbar } from "./components/toolbar/toolbar";
export { DocumentTabs } from "./components/document-tabs/document-tabs";
export type { DocumentTabsProps, DocumentTab } from "./components/document-tabs/document-tabs";
export type { ToolbarProps, ToolbarAction } from "./components/toolbar/toolbar";

export { Tree } from "./components/tree/tree";
export type { TreeProps, TreeNode } from "./components/tree/tree";

export { SkipToContent, SKIP_TO_CONTENT_CLASS } from "./components/skip-to-content/skip-to-content";
export type { SkipToContentProps } from "./components/skip-to-content/skip-to-content";
export { ShellBar } from "./components/shellbar/shellbar";
export type {
  ShellBarProps,
  ShellBarItem,
  ShellBarMenuItem,
  ShellBarProfile,
} from "./components/shellbar/shellbar";

export { FlexibleColumnLayout } from "./components/flexible-column-layout/flexible-column-layout";
export type {
  FlexibleColumnLayoutProps,
  FlexibleColumnLayoutType,
  FlexibleColumnLayoutChangeDetail,
  FlexibleColumnName,
} from "./components/flexible-column-layout/flexible-column-layout";

export {
  DynamicPage,
  DynamicPageTitle,
  DynamicPageHeader,
  DynamicPageFooter,
} from "./components/dynamic-page/dynamic-page";
export type {
  DynamicPageProps,
  DynamicPageTitleProps,
  DynamicPageHeaderProps,
  DynamicPageFooterProps,
} from "./components/dynamic-page/dynamic-page";

export { SelectDialog } from "./components/select-dialog/select-dialog";
export type {
  SelectDialogProps,
  SelectDialogItem,
} from "./components/select-dialog/select-dialog";

export { ViewSettingsDialog } from "./components/view-settings/view-settings-dialog";
export type {
  ViewSettingsDialogProps,
  ViewSettingsValue,
  ViewSettingsItem,
  ViewSettingsFilterGroup,
} from "./components/view-settings/view-settings-dialog";

export { FilterBar } from "./components/filter-bar/filter-bar";
export type { FilterBarProps, FilterBarField } from "./components/filter-bar/filter-bar";
export { FilterBuilder } from "./components/filter-builder/filter-builder";
export { LocaleProvider, useLocale } from "./components/locale/locale";
export type { LocaleProviderProps, LocaleContextValue, MessageKey, ZenMessages } from "./components/locale/locale";
export { AmountField, QuantityField } from "./components/form/amount-field/amount-field";
export type { AmountFieldProps, QuantityFieldProps } from "./components/form/amount-field/amount-field";
export { ViewManager } from "./components/view-manager/view-manager";
export type { ViewManagerProps, SavedView } from "./components/view-manager/view-manager";
export type { FilterBuilderProps, FilterField, FilterGroup, FilterNode, FilterCondition, FilterOperator } from "./components/filter-builder/filter-builder";

export { ValueHelp } from "./components/value-help/value-help";
export type {
  ValueHelpProps,
  ValueHelpCondition,
  ValueHelpOperator,
  ValueHelpResult,
} from "./components/value-help/value-help";

export { ObjectPageLayout } from "./components/object-page/object-page";
export type {
  ObjectPageLayoutProps,
  ObjectPageSection,
  ObjectPageSubSection,
} from "./components/object-page/object-page";

export {
  ObjectStatus,
  ObjectNumber,
  ObjectIdentifier,
  ObjectMarker,
  objectStatusVariants,
} from "./components/object/object";
export type {
  ObjectStatusProps,
  ObjectNumberProps,
  ObjectIdentifierProps,
  ObjectMarkerProps,
  ObjectState,
  ObjectMarkerType,
} from "./components/object/object";

export { Icon, ZEN_ICON_NAMES } from "./components/icon/icon";
export type { IconProps, IconName } from "./components/icon/icon";

export { ColorPicker } from "./components/color-picker/color-picker";
export type { ColorPickerProps } from "./components/color-picker/color-picker";
export { ColorPalette } from "./components/color-picker/color-palette";
export type { ColorPaletteProps } from "./components/color-picker/color-palette";
export type { ColorOption } from "@algorisys/zen-ui-core/color";

export { DynamicDateRange } from "./components/form/dynamic-date-range/dynamic-date-range";
export type { DynamicDateRangeProps } from "./components/form/dynamic-date-range/dynamic-date-range";
export type {
  DateRangeValue,
  DateRangeOperator,
  ResolvedRange,
  OperatorMeta,
} from "@algorisys/zen-ui-core/date-range";
export {
  resolveDateRange,
  formatDateRangeValue,
  DATE_RANGE_OPERATORS,
  parseISODate,
  toISODate,
} from "@algorisys/zen-ui-core/date-range";

export { Carousel } from "./components/carousel/carousel";
export type { CarouselProps } from "./components/carousel/carousel";

export { MediaTimeline } from "./components/media-timeline/media-timeline";
export type { MediaTimelineProps } from "./components/media-timeline/media-timeline";
export { Waveform } from "./components/waveform/waveform";
export type { WaveformProps } from "./components/waveform/waveform";
export { formatMediaTime, MIN_MEDIA_RANGE } from "@algorisys/zen-ui-core/media";
export type { MediaRange, MediaRangeMode, WaveformClip } from "@algorisys/zen-ui-core/media";

export { Link, linkVariants } from "./components/link/link";
export type { LinkProps } from "./components/link/link";

export { Badge, badgeVariants } from "./components/badge/badge";
export type { BadgeProps } from "./components/badge/badge";

export {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  cardVariants,
} from "./components/card/card";
export type { CardProps } from "./components/card/card";

export { StatCard } from "./components/stat-card/stat-card";
export type {
  StatCardProps,
  StatCardTrend,
  StatCardColor,
} from "./components/stat-card/stat-card";

export {
  SelectableCard,
  SelectableCardGroup,
} from "./components/card/card.selectable";
export type {
  SelectableCardProps,
  SelectableCardGroupProps,
} from "./components/card/card.selectable";

export { Skeleton } from "./components/skeleton/skeleton";
export type { SkeletonProps } from "./components/skeleton/skeleton";

export { Loading, spinnerVariants } from "./components/loading/loading";
export type { LoadingProps } from "./components/loading/loading";

export { FAB } from "./components/fab/fab";
export type { FABProps } from "./components/fab/fab";

export { Separator } from "./components/divider/divider";
export type { SeparatorProps } from "./components/divider/divider";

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
export type { AlertProps, AlertCloseProps } from "./components/alert/alert";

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
export type { BannerProps, BannerCloseProps } from "./components/banner/banner";

export {
  EmptyState,
  EmptyStateIcon,
  EmptyStateTitle,
  EmptyStateDescription,
  EmptyStateActions,
  emptyStateVariants,
} from "./components/empty-state/empty-state";
export type { EmptyStateProps } from "./components/empty-state/empty-state";

export {
  Stepper,
  StepperList,
  StepperPanel,
  StepperNavigation,
  useStepper,
} from "./components/stepper/stepper";
export type {
  StepperProps,
  StepperListProps,
  StepperPanelProps,
  StepperNavigationProps,
  StepperStep,
  StepStatus,
} from "./components/stepper/stepper";

export { Rating } from "./components/survey/rating";
export type { RatingProps } from "./components/survey/rating";

export { NPS } from "./components/survey/nps";
export type { NPSProps } from "./components/survey/nps";

export { Likert } from "./components/survey/likert";
export type { LikertProps, LikertOption } from "./components/survey/likert";

// ---------------------------------------------------------------------------
// Tier 2 — Kobalte-backed components
// ---------------------------------------------------------------------------

export {
  Avatar,
  AvatarImage,
  AvatarFallback,
  AvatarGroup,
} from "./components/avatar/avatar";
export type {
  AvatarProps,
  AvatarImageProps,
  AvatarGroupProps,
  AvatarSize,
} from "./components/avatar/avatar";

export { Progress } from "./components/progress/progress";
export type {
  ProgressProps,
  ProgressSize,
  ProgressColor,
} from "./components/progress/progress";

export { Switch } from "./components/form/switch/switch";
export type { SwitchProps, SwitchSize } from "./components/form/switch/switch";

export { Checkbox } from "./components/form/checkbox/checkbox";
export type {
  CheckboxProps,
  CheckboxSize,
} from "./components/form/checkbox/checkbox";

export {
  RadioGroup,
  RadioGroupItem,
} from "./components/form/radio/radio-group";
export type {
  RadioGroupProps,
  RadioGroupItemProps,
  RadioSize,
} from "./components/form/radio/radio-group";

export {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipPortal,
} from "./components/tooltip/tooltip";
export type { TooltipContentProps } from "./components/tooltip/tooltip";

export {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  tabsListVariants,
  tabsTriggerVariants,
} from "./components/tabs/tabs";
export type {
  TabsProps,
  TabsListProps,
  TabsTriggerProps,
  TabsContentProps,
} from "./components/tabs/tabs";

export {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "./components/accordion/accordion";
export type {
  AccordionProps,
  AccordionItemProps,
  AccordionTriggerProps,
  AccordionContentProps,
} from "./components/accordion/accordion";

export {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "./components/collapsible/collapsible";
export type {
  CollapsibleProps,
  CollapsibleTriggerProps,
  CollapsibleContentProps,
} from "./components/collapsible/collapsible";

export {
  Paper,
  PaperHeader,
  PaperTitle,
  PaperDescription,
  PaperContent,
  PaperFooter,
} from "./components/paper/paper";
export type { PaperProps, PaperTitleProps } from "./components/paper/paper";

export { MaskInput } from "./components/form/mask-input/mask-input";
export type { MaskInputProps } from "./components/form/mask-input/mask-input";
export type { MaskRules } from "@algorisys/zen-ui-core/mask";

export { Slider } from "./components/form/slider/slider";
export type { SliderProps, SliderMark } from "./components/form/slider/slider";

export {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverAnchor,
  PopoverClose,
  PopoverPortal,
} from "./components/popover/popover";
export type { PopoverContentProps } from "./components/popover/popover";

export {
  Dialog,
  DialogTrigger,
  DialogPortal,
  DialogClose,
  DialogOverlay,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from "./components/dialog/dialog";
export type { DialogContentProps } from "./components/dialog/dialog";

export {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogPortal,
  AlertDialogOverlay,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from "./components/dialog/alert-dialog";
export type { AlertDialogContentProps } from "./components/dialog/alert-dialog";

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetPortal,
  SheetOverlay,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
  sheetContentVariants,
} from "./components/sheet/sheet";
export type { SheetContentProps } from "./components/sheet/sheet";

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
  DropdownMenuPortal,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuRadioGroup,
} from "./components/dropdown-menu/dropdown-menu";
export type {
  DropdownMenuItemProps,
  DropdownMenuCheckboxItemProps,
  DropdownMenuRadioItemProps,
} from "./components/dropdown-menu/dropdown-menu";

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
  ContextMenuPortal,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuRadioGroup,
} from "./components/context-menu/context-menu";
export type {
  ContextMenuProps,
  ContextMenuTriggerProps,
  ContextMenuContentProps,
  ContextMenuItemProps,
  ContextMenuCheckboxItemProps,
  ContextMenuRadioItemProps,
} from "./components/context-menu/context-menu";

export { Select } from "./components/form/select/select";
export type { SelectProps, SelectOption } from "./components/form/select/select";

export { ScrollArea, ScrollBar } from "./components/scroll-area/scroll-area";
export type { ScrollAreaProps } from "./components/scroll-area/scroll-area";

export { Toaster, toast } from "./components/toast/toaster";
export type { ToasterPosition, ToastOptions, ToastPromiseMessages } from "./components/toast/toaster";

// ---------------------------------------------------------------------------
// Tier 3 — special-lib + custom components
// ---------------------------------------------------------------------------

export { Input, Textarea } from "./components/form/input/input";
export type { InputProps, TextareaProps } from "./components/form/input/input";
export { NativeSelect } from "./components/form/native-select/native-select";
export type { NativeSelectProps } from "./components/form/native-select/native-select";
export { Label } from "./components/form/label/label";
export type { LabelProps } from "./components/form/label/label";
export { DEFAULT_EMAIL_DOMAINS } from "./components/form/input/input.constants";
export { Search } from "./components/form/search/search";
export type { SearchProps, SearchSize } from "./components/form/search/search";
export { PasswordInput } from "./components/form/password-input/password-input";
export type { PasswordInputProps } from "./components/form/password-input/password-input";

export { NumberField } from "./components/form/number-field/number-field";
export type { NumberFieldProps } from "./components/form/number-field/number-field";

export { TagInput } from "./components/form/tag-input/tag-input";
export type { TagInputProps } from "./components/form/tag-input/tag-input";

export { PhoneInput, COUNTRY_CODES, COUNTRY_NAMES } from "./components/form/phone-input/phone-input";
export type { PhoneInputProps, PhoneValue } from "./components/form/phone-input/phone-input";

export {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
  InputOTPSeparator,
} from "./components/form/otp/otp";
export type { InputOTPProps } from "./components/form/otp/otp";

export { FileUpload } from "./components/file-upload/file-upload";
export type { FileUploadProps, FileRejection } from "./components/file-upload/file-upload";

// Tier 3 batch B — special-lib components
export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
} from "./components/data-table/table";
export type { TableProps } from "./components/data-table/table";

// Pivot — the components from this binding, the model from core.
//
// The whole model surface is re-exported, not a subset. It used to export
// PivotWorkbench while withholding PivotMembersRequest/Result, so `loadMembers`
// — the pivot's single integration point — had a signature no consumer could
// name. The demo only got away with it by deep-importing past the root.
export {
  PivotWorkbench,
  PivotGrid,
  PivotDropZone,
  PivotFieldChip,
  PivotFilterMenu,
} from "./components/pivot";
export type {
  PivotWorkbenchProps,
  PivotGridProps,
  PivotDropZoneProps,
  PivotFieldChipProps,
  PivotFilterMenuProps,
} from "./components/pivot";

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

export { Tile, TileGrid } from "./components/tile/tile";
export { TreeSelect } from "./components/tree-select/tree-select";
export { LookupField } from "./components/lookup-field/lookup-field";
export type { LookupFieldProps, LookupColumn } from "./components/lookup-field/lookup-field";
export {
  ShortcutProvider,
  ShortcutHelp,
  Kbd,
  useShortcut,
  useShortcuts,
  keyshortcut,
  shortcutLabel,
  detectPlatform,
} from "./components/shortcuts/shortcuts";
export type {
  ShortcutOptions,
  ShortcutProviderProps,
  ShortcutHelpProps,
  ShortcutHelpGroup,
  KbdProps,
} from "./components/shortcuts/shortcuts";
export type { TreeSelectProps, TreeSelectNode } from "./components/tree-select/tree-select";
export type { TileProps, TileGridProps } from "./components/tile/tile";
export { DataTable } from "./components/data-table/data-table";
export {
  UrlDataTable,
  parseSortParam,
  serializeSortParam,
  parseFilterParam,
  serializeFilterParam,
} from "./components/url-data-table/url-data-table";
export type {
  UrlDataTableProps,
  UrlDataTableColumn,
  UrlDataTableFilter,
  UrlDataTableFilterOption,
  UrlDataTableParamNames,
} from "./components/url-data-table/url-data-table";
export type {
  DataTableProps,
  DataTableManualPagination,
  DataTableMenuTarget,
} from "./components/data-table/data-table";
export { TreeTable } from "./components/tree-table/tree-table";
export { PlanningCalendar } from "./components/planning-calendar/planning-calendar";
export type { PlanningView } from "@algorisys/zen-ui-core/planning";
export type { PlanningCalendarProps, PlanningRow, PlanningAppointment, PlanningAppointmentState, PlanningAppointmentChange, PlanningAppointmentRenderContext } from "./components/planning-calendar/planning-calendar";
export { EventCalendar } from "./components/event-calendar/event-calendar";
export { RecurrencePicker } from "./components/recurrence-picker/recurrence-picker";
export type { RecurrencePickerProps } from "./components/recurrence-picker/recurrence-picker";
export { ReminderPicker } from "./components/reminder-picker/reminder-picker";
export type { ReminderPickerProps } from "./components/reminder-picker/reminder-picker";
export { describeRecurrence, describeReminder, REMINDER_PRESETS } from "@algorisys/zen-ui-core/recurrence-form";
export type {
  CalendarEvent,
  CalendarEventChange,
  CalendarEventRenderContext,
  CalendarEventState,
  CalendarEventVariant,
  CalendarSlot,
  EventCalendarProps,
} from "./components/event-calendar/event-calendar";
export {
  expandRecurrence,
  parseRRule,
  formatRRule,
  RecurrenceError,
  eventCalendarRange,
} from "@algorisys/zen-ui-core/event-calendar";
export type {
  EventCalendarView,
  Weekday,
  RecurrenceRule,
  RecurrenceByDay,
  RecurrenceFrequency,
  Occurrence,
} from "@algorisys/zen-ui-core/event-calendar";
export { ProductionSchedule } from "./components/production-schedule/production-schedule";
export type {
  ProductionScheduleProps,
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
} from "@algorisys/zen-ui-core/production";
export {
  productionReschedule,
  productionPlaceProposal,
  productionNextFreeStart,
  snapToMinutes,
  PRODUCTION_DRAG_TYPE,
} from "@algorisys/zen-ui-core/reschedule";
export { productionLateMs } from "@algorisys/zen-ui-core/production";
export { ScheduleBacklog } from "./components/schedule-backlog/schedule-backlog";
export type { BacklogItem, ScheduleBacklogProps } from "./components/schedule-backlog/schedule-backlog";
export { StatePill } from "./components/state-pill/state-pill";
export type { StatePillProps, StatePillSize } from "./components/state-pill/state-pill";
export {
  MACHINE_STATES,
  isAvailabilityLoss,
  isMachineState,
  machineStateCategory,
  machineStateMessageKey,
  machineStateTone,
} from "@algorisys/zen-ui-core/machine-state";
export type {
  MachineState,
  MachineStateCategory,
  MachineStateTone,
} from "@algorisys/zen-ui-core/machine-state";
export { OeeGauge } from "./components/oee-gauge/oee-gauge";
export type { OeeGaugeProps, OeeGaugeSize } from "./components/oee-gauge/oee-gauge";
export { DEFAULT_OEE_BANDS, gaugeAngle, oeeBand, oeeFromCounts } from "@algorisys/zen-ui-core/oee";
export type { OeeBand, OeeBands, OeeFactors, OeeInputs, OeeResult } from "@algorisys/zen-ui-core/oee";
export { StateTimeline } from "./components/state-timeline/state-timeline";
export type { StateTimelineProps, StateTimelineSize } from "./components/state-timeline/state-timeline";
export {
  durationMessage,
  layoutStateTimeline,
  layoutTimelineEvents,
  stateTimelineTotals,
  timelineTicks,
} from "@algorisys/zen-ui-core/state-timeline";
export { AndonBoard, AndonTile } from "./components/andon/andon";
export type { AndonBoardProps, AndonItem, AndonTileProps } from "./components/andon/andon";
export {
  ANDON_TONE_ORDER,
  DEFAULT_ANDON_STALE_MS,
  andonShowsClock,
  boardFreshness,
  sortAndonTiles,
} from "@algorisys/zen-ui-core/andon";
export type { AndonSortable } from "@algorisys/zen-ui-core/andon";
export { ReasonCodePicker } from "./components/reason-code-picker/reason-code-picker";
export type { ReasonCodePickerProps } from "./components/reason-code-picker/reason-code-picker";
export { filterReasons, reasonCategories } from "@algorisys/zen-ui-core/reason-codes";
export type { ReasonCode } from "@algorisys/zen-ui-core/reason-codes";
export { ScanInput } from "./components/scan-input/scan-input";
export type { ScanInputProps, ScanSource } from "./components/scan-input/scan-input";
export { DEFAULT_SCAN_OPTIONS, classifyEntry, createScanBuffer } from "@algorisys/zen-ui-core/scan";
export type { KeyAt, ScanBuffer, ScanOptions } from "@algorisys/zen-ui-core/scan";
export { ProductionProgress } from "./components/production-progress/production-progress";
export type { ProductionProgressProps } from "./components/production-progress/production-progress";
export { productionProgress, segmentFill } from "@algorisys/zen-ui-core/production-progress";
export type { ProductionCounts, ProductionProgressResult } from "@algorisys/zen-ui-core/production-progress";
export { MeasurementInput } from "./components/measurement-input/measurement-input";
export type { MeasurementInputProps } from "./components/measurement-input/measurement-input";
export { judgeMeasurement, measurementScale } from "@algorisys/zen-ui-core/measurement";
export type { MeasurementJudgement, MeasurementScale, MeasurementSpec, MeasurementVerdict } from "@algorisys/zen-ui-core/measurement";
export { StepRunner } from "./components/step-runner/step-runner";
export type { StepRunnerProps, StepRunnerStep } from "./components/step-runner/step-runner";
export { canCompleteStep, stepRunnerState } from "@algorisys/zen-ui-core/step-runner";
export { LiveIndicator } from "./components/live-indicator/live-indicator";
export type { LiveIndicatorProps } from "./components/live-indicator/live-indicator";
export { liveState } from "@algorisys/zen-ui-core/live";
export { ShiftNavigator } from "./components/shift-navigator/shift-navigator";
export type { ShiftNavigatorProps } from "./components/shift-navigator/shift-navigator";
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
export type { PlannedVsActualProps } from "./components/planned-vs-actual/planned-vs-actual";
export { planAt, plannedVsActual, readingAt } from "@algorisys/zen-ui-core/planned-vs-actual";
export type { CountPoint, PlannedVsActualInput, PlannedVsActualResult } from "@algorisys/zen-ui-core/planned-vs-actual";
export { RateBars } from "./components/rate-bars/rate-bars";
export type { RateBarsProps } from "./components/rate-bars/rate-bars";
export { rateBuckets } from "@algorisys/zen-ui-core/rate-bars";
export type { RateBucket, RateBucketsInput } from "@algorisys/zen-ui-core/rate-bars";
export { LineCard } from "./components/line-card/line-card";
export type { LineCardProps } from "./components/line-card/line-card";
export { lineEta } from "@algorisys/zen-ui-core/line-eta";
export type { LineEta } from "@algorisys/zen-ui-core/line-eta";
export { CapacityHeatmap } from "./components/capacity-heatmap/capacity-heatmap";
export type { CapacityHeatmapProps } from "./components/capacity-heatmap/capacity-heatmap";
export { capacityCell, capacityGrid } from "@algorisys/zen-ui-core/capacity";
export type { CapacityCell, CapacityGrid, CapacityGridInput, CapacityStatus } from "@algorisys/zen-ui-core/capacity";
export { ColumnMapper } from "./components/column-mapper/column-mapper";
export type { ColumnMapperProps } from "./components/column-mapper/column-mapper";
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
export { GenealogyGraph } from "./components/genealogy-graph/genealogy-graph";
export type { GenealogyGraphProps, GenealogyNode } from "./components/genealogy-graph/genealogy-graph";
export { traceGenealogy } from "@algorisys/zen-ui-core/genealogy";
export type { GenealogyEdge, GenealogyNodeInput, GenealogyTrace } from "@algorisys/zen-ui-core/genealogy";
export { RoutingGraph } from "./components/routing-graph/routing-graph";
export type { RoutingGraphProps, RoutingStep, RoutingStepStatus } from "./components/routing-graph/routing-graph";
export { canAddLink, effectiveLinks, routingLayout, startableSteps, wouldCreateCycle } from "@algorisys/zen-ui-core/routing";
export type { LinkRefusal, RoutingLayout, RoutingLink, RoutingStepInput } from "@algorisys/zen-ui-core/routing";
export type { LiveState } from "@algorisys/zen-ui-core/live";
export { StatusBar } from "./components/status-bar/status-bar";
export type { StatusBarProps, StatusBarItem, StatusBarColor } from "./components/status-bar/status-bar";
export { statusBarCollapse, statusBarSides } from "@algorisys/zen-ui-core/status-bar";
export type { StatusBarAlign, StatusBarLayoutItem } from "@algorisys/zen-ui-core/status-bar";
export type { StepBlock, StepDef, StepRecord, StepRecordStatus, StepRunnerState, StepRunStatus } from "@algorisys/zen-ui-core/step-runner";
export type {
  StateSegment,
  StateSegmentInput,
  StateTimelineWindow,
  TimelineEvent,
  TimelineEventInput,
  TimelineTicks,
} from "@algorisys/zen-ui-core/state-timeline";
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
export { Gantt } from "./components/gantt/gantt";
export type { GanttProps, GanttTask, GanttAssignee } from "./components/gantt/gantt";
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
export { UploadCollection } from "./components/upload-collection/upload-collection";
export type { UploadCollectionProps, UploadItem, UploadStatus } from "./components/upload-collection/upload-collection";
export { Timeline } from "./components/timeline/timeline";
export type { TimelineProps, TimelineItem, TimelineState } from "./components/timeline/timeline";
export { ProctorStreamGrid, ProctorFlagOverlay } from "./components/proctor/proctor";
export type {
  ProctorStreamGridProps,
  ProctorFlagOverlayProps,
  ProctorParticipant,
  ProctorFlag,
  ProctorFlagLevel,
} from "./components/proctor/proctor";

export {
  DiagramCanvas,
  ArchitectureDraw,
  DEFAULT_DIAGRAM_EMBED_URL,
  DEFAULT_YAPPYDRAW_EMBED_URL,
} from "./components/diagram-canvas/diagram-canvas";
export type {
  DiagramCanvasProps,
  ArchitectureDrawProps,
  DiagramProvider,
} from "./components/diagram-canvas/diagram-canvas";

export { CodeEditor, IDEWindow, CODE_LANGUAGES } from "./components/code-editor/code-editor";
export type { CodeEditorProps, IDEWindowProps, CodeFile, CodeLanguage } from "./components/code-editor/code-editor";

export { SpreadsheetGrid, SheetCalculator } from "./components/spreadsheet-grid/spreadsheet-grid";
export type { SpreadsheetGridProps, SheetCalculatorProps } from "./components/spreadsheet-grid/spreadsheet-grid";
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

export { ChunkUploader } from "./components/chunk-uploader/chunk-uploader";
export type { ChunkUploaderProps, ChunkMeta, ChunkUploadStatus } from "./components/chunk-uploader/chunk-uploader";
export {
  planChunks,
  shouldRetry,
  nextAttemptDelay,
  uploadProgress,
  DEFAULT_CHUNK_SIZE,
  DEFAULT_MAX_ATTEMPTS,
} from "@algorisys/zen-ui-core/chunk-upload";
export type { ChunkPlanItem } from "@algorisys/zen-ui-core/chunk-upload";

export { TimerBadge, TestCountdownBar } from "./components/countdown/countdown";
export type {
  TimerBadgeProps,
  TestCountdownBarProps,
  CountdownCoreProps,
  CountdownLevel,
} from "./components/countdown/countdown";
export {
  remainingMs,
  formatCountdown,
  countdownLevel,
  crossedThresholds,
  DEFAULT_COUNTDOWN_THRESHOLDS,
} from "@algorisys/zen-ui-core/countdown";

export { Splitter, SplitterPanel, SplitterHandle } from "./components/splitter/splitter";
export type {
  SplitterProps,
  SplitterPanelProps,
  SplitterHandleProps,
  SplitterOrientation,
} from "./components/splitter/splitter";
export {
  normalizeSizes,
  dragHandle,
  splitterKeyDelta,
  mirrorDelta,
  handleBounds,
  SPLITTER_STEP,
  SPLITTER_STEP_LARGE,
} from "@algorisys/zen-ui-core/splitter";
export type { SplitterPanelConstraint } from "@algorisys/zen-ui-core/splitter";

// Keyboard movement through rows and grid cells (DataTable's keyboard rows;
// any editable grid a consumer builds). Pure; shared by every binding.
export { rowKeyTarget, cellKeyTarget, ownsArrowKeys, ROW_PAGE_STEP } from "@algorisys/zen-ui-core/row-keys";
export type { GridCell } from "@algorisys/zen-ui-core/row-keys";

export {
  SortableList,
  SortableListItem,
  SortableListHandle,
} from "./components/sortable-list/sortable-list";
export type {
  SortableListProps,
  SortableListItemProps,
  SortableListHandleProps,
} from "./components/sortable-list/sortable-list";
export {
  moveItem,
  reduceReorder,
  keyToReorderAction,
  DEFAULT_REORDER_ANNOUNCEMENTS,
} from "@algorisys/zen-ui-core/sortable";
export type {
  PickedUp,
  ReorderAction,
  ReorderIntent,
  ReorderResult,
  ReorderOrientation,
  ReorderAnnouncements,
} from "@algorisys/zen-ui-core/sortable";

export { DocumentViewer } from "./components/document-viewer/document-viewer";
export type { DocumentViewerProps } from "./components/document-viewer/document-viewer";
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
export { DiffView } from "./components/diff-view/diff-view";
export type { DiffViewProps } from "./components/diff-view/diff-view";
export { computeDiff, parseSnapshot, isKeyed } from "@algorisys/zen-ui-core/diff";
export type { DiffRow, DiffKind, DiffOptions, DiffSnapshot } from "@algorisys/zen-ui-core/diff";
export {
  MicroLineChart,
  MicroBarChart,
  MicroBulletChart,
  MicroDeltaChart,
  MicroRadialChart,
} from "./components/micro-chart/micro-chart";
export type {
  MicroChartColor,
  MicroLineChartProps,
  MicroBarChartProps,
  MicroBulletChartProps,
  MicroDeltaChartProps,
  MicroRadialChartProps,
} from "./components/micro-chart/micro-chart";
export type { TreeTableProps } from "./components/tree-table/tree-table";
export type {
  FilterVariant,
  TextOp,
  TextFilterValue,
  NumberOp,
  NumberFilterValue,
  NumberRangeFilterValue,
} from "./components/data-table/filters";
export type {
  EditVariant,
  CellEditPayload,
} from "./components/data-table/edit-cell";

export { VirtualizedItems } from "./components/listbox/virtualized-items";
export type {
  VirtualizedItemsProps,
  VirtualizedItemsDenseProps,
  VirtualizedItemsSparseProps,
} from "./components/listbox/virtualized-items";

export { Combobox } from "./components/combobox/combobox";
export type { ComboboxProps, ComboboxOption } from "./components/combobox/combobox";
export { MultiCombobox } from "./components/combobox/multi-combobox";
export type { MultiComboboxProps } from "./components/combobox/multi-combobox";

// Tier 3 batch C — Form + BoundFields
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
export {
  BoundInput,
  BoundTextarea,
  BoundSelect,
  BoundCheckbox,
  BoundSwitch,
  BoundRadioGroup,
  BoundSlider,
} from "./components/form-builder/bound-fields";
export type {
  BoundInputProps,
  BoundTextareaProps,
  BoundSelectProps,
  BoundCheckboxProps,
  BoundSwitchProps,
  BoundRadioGroupProps,
  BoundSliderProps,
  BoundSelectOption,
} from "./components/form-builder/bound-fields";

// Tier 3 batch D — Date / Time pickers
export { Calendar, DatePicker } from "./components/form/date-picker/date-picker";
export type {
  CalendarProps,
  DatePickerProps,
  DateRange,
} from "./components/form/date-picker/date-picker";
export { DateInput, isTypedDate } from "./components/form/date-picker/date-input";
export type { DateInputProps, DateOrder } from "./components/form/date-picker/date-input";
export { DateRangePicker } from "./components/form/date-picker/date-range-picker";
export type { DateRangePickerProps } from "./components/form/date-picker/date-range-picker";
export { TimePicker } from "./components/form/time-picker/time-picker";
export type { TimePickerProps } from "./components/form/time-picker/time-picker";
export { DateTimePicker } from "./components/form/date-picker/date-time-picker";
export type { DateTimePickerProps } from "./components/form/date-picker/date-time-picker";

// Tier 3 batch E — device + composite
export { QRScanner } from "./components/qr-scanner/qr-scanner";
export { QRCode, Barcode } from "./components/barcode/barcode";
export type { QRCodeProps, BarcodeProps, BarcodeFormat, QrEcc } from "./components/barcode/barcode";
export type { QRScannerProps, QRScannerScan } from "./components/qr-scanner/qr-scanner";
export { NotificationsInbox } from "./components/notifications-inbox/notifications-inbox";
export type {
  NotificationsInboxProps,
  Notification,
} from "./components/notifications-inbox/notifications-inbox";

// ---------------------------------------------------------------------------
// Ported from the React binding — see CLAUDE.md's parity rule. Where Solid has
// no equivalent of a React-only dep (cmdk, recharts, react-webcam), the port
// rebuilds the behaviour rather than pulling React in; per-file port notes list
// any behavioural gaps.
// ---------------------------------------------------------------------------

export { Stack } from "./components/stack/stack";
export type { StackProps } from "./components/stack/stack";

// Theme — scopes a theme to a subtree. The document-wide switch is applyTheme()
// in core; this is the same mechanism narrowed to one element.
export { Theme } from "./components/theme/theme";
export type { ThemeProps } from "./components/theme/theme";

// DirectionProvider — tells the Kobalte primitives which way the page reads.
// Takes an optional `locale` that React does not: Kobalte derives direction
// FROM a locale rather than accepting one, so it cannot be set independently.
// MessagePopover — aggregated form validation, grouped by severity, with
// click-to-navigate to the offending field.
export { MessagePopover } from "./components/message-popover/message-popover";
export type { Message, MessageType, MessagePopoverProps } from "./components/message-popover/message-popover";

export { DirectionProvider } from "./components/direction/direction";
export type { Direction, DirectionProviderProps } from "./components/direction/direction";

export {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
  BreadcrumbEllipsis,
} from "./components/breadcrumb/breadcrumb";
export type {
  BreadcrumbProps,
  BreadcrumbListProps,
  BreadcrumbItemProps,
  BreadcrumbLinkProps,
  BreadcrumbPageProps,
  BreadcrumbSeparatorProps,
  BreadcrumbEllipsisProps,
} from "./components/breadcrumb/breadcrumb";

export { Pagination, usePaginationRange } from "./components/pagination/pagination";

export {
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandSeparator,
  CommandLoading,
  defaultFilter,
} from "./components/command/command";
export type { CommandFilter, CommandEmptyProps } from "./components/command/command";

export {
  Sidebar,
  SidebarProvider,
  SidebarTrigger,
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
  useSidebar,
} from "./components/sidebar/sidebar";
export type {
  SidebarMenuButtonProps,
  SidebarMenuSubProps,
  SidebarMenuSubButtonProps,
  SidebarTriggerProps,
} from "./components/sidebar/sidebar";

// Heavy / optional peer deps — lazy-loaded, never bundled.
export { Chart } from "./components/chart/chart";
// The types were missing here while React exported them, so Solid consumers
// could use Chart but never name its props. A parity bug, not a design.
export type { ChartProps, ChartSeries } from "./components/chart/chart";
export type { Slice } from "@algorisys/zen-ui-core/chart";
export { CHART_PALETTE } from "@algorisys/zen-ui-core/chart";
export { RichText, renderMath } from "./components/rich-text/rich-text";
export { Map } from "./components/map/map";
export { Camera } from "./components/camera/camera";
// Prop types are part of the API: a component whose props cannot be named is
// hard to wrap, extend or store in a variable. These existed and were simply not
// exported.
export type { CameraProps } from "./components/camera/camera";
export type { MapProps, MapMarker } from "./components/map/map";
export type { PaginationProps } from "./components/pagination/pagination";
export type { RichTextProps } from "./components/rich-text/rich-text";
export type { SidebarProviderProps } from "./components/sidebar/sidebar";

export { AnalyticChart } from "./components/analytic-chart/analytic-chart";
export type { AnalyticChartProps } from "./components/analytic-chart/analytic-chart";
export {
  registerChartKind,
  getChartKind,
  chartKinds,
  selectionAt,
  makeFormatter,
  cartesianFrame,
  legendOf,
  seriesOf,
  toNumber,
} from "@algorisys/zen-ui-core/analytic-chart";
export type {
  AnalyticChartSpec,
  AnalyticSeries,
  ChartKind,
  ChartContext,
  ChartSelection,
  ChartTable,
  ChartTheme,
  ChartRow,
  ValueFormat,
  EChartsOption,
} from "@algorisys/zen-ui-core/analytic-chart";
