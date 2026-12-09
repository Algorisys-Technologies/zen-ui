import type { Routes } from "@angular/router";
// Static imports, one per demo: check:nav reads `import X from "./demos/…"` and
// `{ path: "…", component: X }` to prove each nav.ts `source` is the file the
// route really renders. Keep both on one line each.
import Welcome from "./demos/welcome";
import ButtonDemo from "./demos/button";
import LinkDemo from "./demos/link";
import ThemeDemo from "./demos/theme";
import LocalizationDemo from "./demos/localization";
import DirectionDemo from "./demos/direction";
import SeparatorDemo from "./demos/separator";
import CheckboxDemo from "./demos/checkbox";
import BadgeDemo from "./demos/badge";
import SearchDemo from "./demos/search";
import DateInputDemo from "./demos/date-input";
import DatePickerDemo from "./demos/date-picker";
import DateRangePickerDemo from "./demos/date-range-picker";
import OTPDemo from "./demos/otp";
import MaskInputDemo from "./demos/mask-input";
import PasswordInputDemo from "./demos/password-input";
import NumberFieldDemo from "./demos/number-field";
import AmountFieldDemo from "./demos/amount-field";
import AlertDemo from "./demos/alert";
import DialogDemo from "./demos/dialog";
import SheetDemo from "./demos/sheet";
import ToastDemo from "./demos/toast";
import PopoverDemo from "./demos/popover";
import TooltipDemo from "./demos/tooltip";
import DropdownMenuDemo from "./demos/dropdown-menu";
import ContextMenuDemo from "./demos/context-menu";
import BannerDemo from "./demos/banner";
import TabsDemo from "./demos/tabs";
import IconDemo from "./demos/icon";
import CardDemo from "./demos/card";
import PaperDemo from "./demos/paper";
import EmptyStateDemo from "./demos/empty-state";
import ProgressDemo from "./demos/progress";
import AvatarDemo from "./demos/avatar";
import SkeletonDemo from "./demos/skeleton";
import LoadingDemo from "./demos/loading";
import ScrollAreaDemo from "./demos/scroll-area";
import AccordionDemo from "./demos/accordion";
import CollapsibleDemo from "./demos/collapsible";
import StackDemo from "./demos/stack";
import PageDemo from "./demos/page";
import BreadcrumbDemo from "./demos/breadcrumb";
import SkipToContentDemo from "./demos/skip-to-content";
import LabelDemo from "./demos/label";
import TextareaDemo from "./demos/textarea";
import SwitchDemo from "./demos/switch";
import NativeSelectDemo from "./demos/native-select";
import RatingDemo from "./demos/rating";
import NpsDemo from "./demos/nps";
import LikertDemo from "./demos/likert";
import MessagePopoverDemo from "./demos/message-popover";
import NotificationsInboxDemo from "./demos/notifications-inbox";
import RadioGroupDemo from "./demos/radio-group";
import SelectDemo from "./demos/select";
import FormDemo from "./demos/form";
import BoundFieldsDemo from "./demos/bound-fields";
import SliderDemo from "./demos/slider";
import PaginationDemo from "./demos/pagination";
import SidebarDemo from "./demos/sidebar";
import StepperDemo from "./demos/stepper";
import SplitterDemo from "./demos/splitter";
import StatCardDemo from "./demos/stat-card";
import TileDemo from "./demos/tile";
import TimelineDemo from "./demos/timeline";
import FileUploadDemo from "./demos/file-upload";
import ChunkUploaderDemo from "./demos/chunk-uploader";
import DiagramCanvasDemo from "./demos/diagram-canvas";
import DiffViewDemo from "./demos/diff-view";
import DocumentViewerDemo from "./demos/document-viewer";
import MapDemo from "./demos/map";
import UploadCollectionDemo from "./demos/upload-collection";
import ReasonCodePickerDemo from "./demos/reason-code-picker";
import ScanInputDemo from "./demos/scan-input";
import MeasurementInputDemo from "./demos/measurement-input";
import ColumnMapperDemo from "./demos/column-mapper";
import ShortcutsDemo from "./demos/shortcuts";
import CustomizingDemo from "./demos/customizing";
import InputDemo from "./demos/input";
import PhoneInputDemo from "./demos/phone-input";
import TagInputDemo from "./demos/tag-input";
import ColorPickerDemo from "./demos/color-picker";
import DataTableDemo from "./demos/data-table";
import TreeTableDemo from "./demos/tree-table";
import MicroChartDemo from "./demos/micro-chart";
import ChartDemo from "./demos/chart";
import AnalyticChartDemo from "./demos/analytic-chart";
import StatePillDemo from "./demos/state-pill";
import OeeGaugeDemo from "./demos/oee-gauge";
import StateTimelineDemo from "./demos/state-timeline";
import AndonDemo from "./demos/andon";
import ProductionProgressDemo from "./demos/production-progress";
import LiveIndicatorDemo from "./demos/live-indicator";
import ShiftNavigatorDemo from "./demos/shift-navigator";
import PlannedVsActualDemo from "./demos/planned-vs-actual";
import RateBarsDemo from "./demos/rate-bars";
import LineCardDemo from "./demos/line-card";
import StepRunnerDemo from "./demos/step-runner";
import CapacityHeatmapDemo from "./demos/capacity-heatmap";
import GenealogyGraphDemo from "./demos/genealogy-graph";
import RoutingGraphDemo from "./demos/routing-graph";
import CarouselDemo from "./demos/carousel";
import BarcodeDemo from "./demos/barcode";
import MediaTimelineDemo from "./demos/media-timeline";
import WaveformDemo from "./demos/waveform";
import QRScannerDemo from "./demos/qr-scanner";
import ProctorDemo from "./demos/proctor";
import CameraDemo from "./demos/camera";
import LazyOptionsDemo from "./demos/lazy-options";
import VirtualizedItemsDemo from "./demos/virtualized-items";
import ComboboxDemo from "./demos/combobox";
import MultiComboboxDemo from "./demos/multi-combobox";
import TreeDemo from "./demos/tree";
import TreeSelectDemo from "./demos/tree-select";
import SortableListDemo from "./demos/sortable-list";
import LookupFieldDemo from "./demos/lookup-field";
import SelectDialogDemo from "./demos/select-dialog";
import ValueHelpDemo from "./demos/value-help";
import ViewSettingsDemo from "./demos/view-settings";
import FilterBuilderDemo from "./demos/filter-builder";
import ViewManagerDemo from "./demos/view-manager";
import FilterBarDemo from "./demos/filter-bar";
import ListReportDemo from "./demos/list-report";
import ButtonFamilyDemo from "./demos/button-family";
import ObjectDemo from "./demos/object";
import FABDemo from "./demos/fab";
import ToolbarDemo from "./demos/toolbar";
import DocumentTabsDemo from "./demos/document-tabs";
import PageHeaderDemo from "./demos/page-header";
import ShellBarDemo from "./demos/shellbar";
import StatusBarDemo from "./demos/status-bar";
import FlexibleColumnLayoutDemo from "./demos/flexible-column-layout";
import DynamicPageDemo from "./demos/dynamic-page";
import ObjectPageDemo from "./demos/object-page";
import TimePickerDemo from "./demos/time-picker";
import DateTimePickerDemo from "./demos/date-time-picker";
import DynamicDateRangeDemo from "./demos/dynamic-date-range";
import RecurrencePickerDemo from "./demos/recurrence-picker";
import ReminderPickerDemo from "./demos/reminder-picker";
import EventCalendarDemo from "./demos/event-calendar";
import PlanningCalendarDemo from "./demos/planning-calendar";
import GanttDemo from "./demos/gantt";
import ProductionScheduleDemo from "./demos/production-schedule";
import CountdownDemo from "./demos/countdown";
import PivotDemo from "./demos/pivot";
import SpreadsheetGridDemo from "./demos/spreadsheet-grid";
import CodeEditorDemo from "./demos/code-editor";
import RichTextDemo from "./demos/rich-text";

export const routes: Routes = [
  { path: "", component: Welcome, pathMatch: "full" },
  { path: "button", component: ButtonDemo },
  { path: "link", component: LinkDemo },
  { path: "theme", component: ThemeDemo },
  { path: "localization", component: LocalizationDemo },
  { path: "direction", component: DirectionDemo },
  { path: "separator", component: SeparatorDemo },
  { path: "checkbox", component: CheckboxDemo },
  { path: "badge", component: BadgeDemo },
  { path: "scroll-area", component: ScrollAreaDemo },
  { path: "search", component: SearchDemo },
  { path: "date-input", component: DateInputDemo },
  { path: "date-picker", component: DatePickerDemo },
  { path: "date-range-picker", component: DateRangePickerDemo },
  { path: "otp", component: OTPDemo },
  { path: "mask-input", component: MaskInputDemo },
  { path: "password-input", component: PasswordInputDemo },
  { path: "number-field", component: NumberFieldDemo },
  { path: "amount-field", component: AmountFieldDemo },
  { path: "alert", component: AlertDemo },
  { path: "dialog", component: DialogDemo },
  { path: "sheet", component: SheetDemo },
  { path: "toast", component: ToastDemo },
  { path: "popover", component: PopoverDemo },
  { path: "tooltip", component: TooltipDemo },
  { path: "dropdown-menu", component: DropdownMenuDemo },
  { path: "context-menu", component: ContextMenuDemo },
  { path: "banner", component: BannerDemo },
  { path: "tabs", component: TabsDemo },
  { path: "accordion", component: AccordionDemo },
  { path: "collapsible", component: CollapsibleDemo },
  { path: "icon", component: IconDemo },
  { path: "card", component: CardDemo },
  { path: "paper", component: PaperDemo },
  { path: "empty-state", component: EmptyStateDemo },
  { path: "progress", component: ProgressDemo },
  { path: "avatar", component: AvatarDemo },
  { path: "skeleton", component: SkeletonDemo },
  { path: "loading", component: LoadingDemo },
  { path: "stack", component: StackDemo },
  { path: "message-popover", component: MessagePopoverDemo },
  { path: "page", component: PageDemo },
  { path: "breadcrumb", component: BreadcrumbDemo },
  { path: "skip-to-content", component: SkipToContentDemo },
  { path: "label", component: LabelDemo },
  { path: "textarea", component: TextareaDemo },
  { path: "switch", component: SwitchDemo },
  { path: "native-select", component: NativeSelectDemo },
  { path: "rating", component: RatingDemo },
  { path: "nps", component: NpsDemo },
  { path: "likert", component: LikertDemo },
  { path: "notifications-inbox", component: NotificationsInboxDemo },
  { path: "radio-group", component: RadioGroupDemo },
  { path: "select", component: SelectDemo },
  { path: "form", component: FormDemo },
  { path: "bound-fields", component: BoundFieldsDemo },
  { path: "slider", component: SliderDemo },
  { path: "pagination", component: PaginationDemo },
  { path: "sidebar", component: SidebarDemo },
  { path: "stepper", component: StepperDemo },
  { path: "splitter", component: SplitterDemo },
  { path: "stat-card", component: StatCardDemo },
  { path: "tile", component: TileDemo },
  { path: "timeline", component: TimelineDemo },
  { path: "file-upload", component: FileUploadDemo },
  { path: "chunk-uploader", component: ChunkUploaderDemo },
  { path: "diagram-canvas", component: DiagramCanvasDemo },
  { path: "diff-view", component: DiffViewDemo },
  { path: "document-viewer", component: DocumentViewerDemo },
  { path: "map", component: MapDemo },
  { path: "upload-collection", component: UploadCollectionDemo },
  { path: "reason-code-picker", component: ReasonCodePickerDemo },
  { path: "scan-input", component: ScanInputDemo },
  { path: "measurement-input", component: MeasurementInputDemo },
  { path: "column-mapper", component: ColumnMapperDemo },
  { path: "shortcuts", component: ShortcutsDemo },
  { path: "customizing", component: CustomizingDemo },
  { path: "input", component: InputDemo },
  { path: "phone-input", component: PhoneInputDemo },
  { path: "tag-input", component: TagInputDemo },
  { path: "color-picker", component: ColorPickerDemo },
  { path: "data-table", component: DataTableDemo },
  { path: "tree-table", component: TreeTableDemo },
  { path: "micro-chart", component: MicroChartDemo },
  { path: "chart", component: ChartDemo },
  { path: "analytic-chart", component: AnalyticChartDemo },
  { path: "state-pill", component: StatePillDemo },
  { path: "oee-gauge", component: OeeGaugeDemo },
  { path: "state-timeline", component: StateTimelineDemo },
  { path: "andon", component: AndonDemo },
  { path: "production-progress", component: ProductionProgressDemo },
  { path: "live-indicator", component: LiveIndicatorDemo },
  { path: "shift-navigator", component: ShiftNavigatorDemo },
  { path: "planned-vs-actual", component: PlannedVsActualDemo },
  { path: "rate-bars", component: RateBarsDemo },
  { path: "line-card", component: LineCardDemo },
  { path: "step-runner", component: StepRunnerDemo },
  { path: "capacity-heatmap", component: CapacityHeatmapDemo },
  { path: "genealogy-graph", component: GenealogyGraphDemo },
  { path: "routing-graph", component: RoutingGraphDemo },
  { path: "carousel", component: CarouselDemo },
  { path: "barcode", component: BarcodeDemo },
  { path: "media-timeline", component: MediaTimelineDemo },
  { path: "waveform", component: WaveformDemo },
  { path: "qr-scanner", component: QRScannerDemo },
  { path: "proctor", component: ProctorDemo },
  { path: "camera", component: CameraDemo },
  { path: "lazy-options", component: LazyOptionsDemo },
  { path: "virtualized-items", component: VirtualizedItemsDemo },
  { path: "combobox", component: ComboboxDemo },
  { path: "multi-combobox", component: MultiComboboxDemo },
  { path: "button-family", component: ButtonFamilyDemo },
  { path: "object", component: ObjectDemo },
  { path: "fab", component: FABDemo },
  { path: "toolbar", component: ToolbarDemo },
  { path: "document-tabs", component: DocumentTabsDemo },
  { path: "page-header", component: PageHeaderDemo },
  { path: "shellbar", component: ShellBarDemo },
  { path: "status-bar", component: StatusBarDemo },
  { path: "flexible-column-layout", component: FlexibleColumnLayoutDemo },
  { path: "dynamic-page", component: DynamicPageDemo },
  { path: "object-page", component: ObjectPageDemo },
  { path: "tree", component: TreeDemo },
  { path: "tree-select", component: TreeSelectDemo },
  { path: "sortable-list", component: SortableListDemo },
  { path: "lookup-field", component: LookupFieldDemo },
  { path: "select-dialog", component: SelectDialogDemo },
  { path: "value-help", component: ValueHelpDemo },
  { path: "view-settings", component: ViewSettingsDemo },
  { path: "filter-builder", component: FilterBuilderDemo },
  { path: "view-manager", component: ViewManagerDemo },
  { path: "filter-bar", component: FilterBarDemo },
  { path: "list-report", component: ListReportDemo },
  { path: "time-picker", component: TimePickerDemo },
  { path: "date-time-picker", component: DateTimePickerDemo },
  { path: "dynamic-date-range", component: DynamicDateRangeDemo },
  { path: "recurrence-picker", component: RecurrencePickerDemo },
  { path: "reminder-picker", component: ReminderPickerDemo },
  { path: "event-calendar", component: EventCalendarDemo },
  { path: "planning-calendar", component: PlanningCalendarDemo },
  { path: "gantt", component: GanttDemo },
  { path: "production-schedule", component: ProductionScheduleDemo },
  { path: "countdown", component: CountdownDemo },
  { path: "pivot", component: PivotDemo },
  { path: "spreadsheet-grid", component: SpreadsheetGridDemo },
  { path: "code-editor", component: CodeEditorDemo },
  { path: "rich-text", component: RichTextDemo },
  { path: "**", redirectTo: "" },
];
