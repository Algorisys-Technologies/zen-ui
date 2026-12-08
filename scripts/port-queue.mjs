/**
 * The port queue — what the lead binding has shipped that the others have not yet.
 *
 * Since 13.8.0 each binding is versioned on its own. Solid is in production and
 * ships first (bindings.mjs, `lead`); React, vanilla and web-components are
 * brought to parity behind it. Before the split, a component in one binding and
 * not the others turned `check:parity` red until all four had it, which made a
 * Solid fix wait on three ports. Now the gap is allowed — but only if it is
 * WRITTEN DOWN here. That is what keeps "parity later" from becoming "parity
 * never": the gap is a line in a file, printed as QUEUED on every check run.
 *
 * The rules, enforced by check-parity.ts and check-props.ts:
 *   - a gap that is not listed here still FAILS (a component that skipped a
 *     binding without anyone deciding so);
 *   - a listed entry whose gap has closed FAILS too — delete the line when the
 *     port lands, so this file stays the truth and only shrinks;
 *   - the listed bindings must be exactly the ones that lack it.
 *
 * Not for design divergences (Select, Toast, the data-driven families) — those
 * are decisions and live in check-parity's DIVERGENT and bindings.mjs. This is
 * debt with a due date: the next release of each listed binding.
 *
 * React is still the API reference. A Solid-first API is reconciled when React
 * ports it — before React's release, not after.
 */

/**
 * Exported components (check-parity): "Name" -> the bindings that lack it, and
 * the release that introduced it.
 *
 *   ProcessMap: { lacking: ["react", "vanilla", "web-components"], from: "solid 13.9.0" },
 *
 * `bulk` marks an entry generated from an in-progress binding's list (below):
 * check-parity counts those instead of printing each.
 *
 * @type {Record<string, { lacking: string[]; from: string; bulk?: boolean }>}
 */
export const QUEUED_COMPONENTS = {};

/**
 * The Angular port (bindings.mjs, `inProgress`): every React component name the
 * Angular binding does not export yet. Generated once from the measured gap
 * (2026-12-09) and only ever SHRINKS — delete a name in the commit that ports
 * it; check-parity fails a listed name Angular now exports. It is one list
 * rather than ~600 QUEUED_COMPONENTS lines so the in-progress port is one
 * summary line in every check run, not a page of noise in front of the real
 * queue. Merged into QUEUED_COMPONENTS below, so every rule above applies.
 */
export const ANGULAR_PENDING = [
  "ANDON_TONE_ORDER", "Accordion", "AccordionContent", "AccordionItem", "AccordionTrigger", "Alert",
  "AlertActions", "AlertClose", "AlertContent", "AlertDescription", "AlertIcon", "AlertTitle",
  "AmountField", "AnalyticChart", "AnalyticChartSpec", "AnalyticSeries", "AndonBoard", "AndonItem",
  "AndonSortable", "AndonTile", "ArchitectureDraw", "Avatar", "AvatarFallback", "AvatarGroup",
  "AvatarImage", "AvatarSize", "BacklogItem", "Banner", "BannerActions", "BannerClose",
  "BannerContent", "BannerDescription", "BannerIcon", "BannerTitle", "Bar", "Barcode",
  "BarcodeFormat", "BoundCheckbox", "BoundInput", "BoundRadioGroup", "BoundSelect", "BoundSelectOption",
  "BoundSlider", "BoundSwitch", "BoundTextarea", "Breadcrumb", "BreadcrumbEllipsis", "BreadcrumbItem",
  "BreadcrumbLink", "BreadcrumbList", "BreadcrumbPage", "BreadcrumbSeparator", "CELL_ERRORS", "CHART_PALETTE",
  "CODE_LANGUAGES", "COUNTRY_CODES", "COUNTRY_NAMES", "Calendar", "CalendarEvent", "CalendarEventChange",
  "CalendarEventRenderContext", "CalendarEventState", "CalendarEventVariant", "CalendarSlot", "Camera", "CapacityCell",
  "CapacityGrid", "CapacityGridInput", "CapacityHeatmap", "CapacityStatus", "Card", "CardContent",
  "CardDescription", "CardFooter", "CardHeader", "CardTitle", "Carousel", "CellError",
  "CellErrorKind", "CellFormat", "CellMap", "CellRef", "CellValue", "Chart",
  "ChartContext", "ChartKind", "ChartRow", "ChartSelection", "ChartSeries", "ChartTable",
  "ChartTheme", "ChunkMeta", "ChunkPlanItem", "ChunkUploadStatus", "ChunkUploader", "CodeEditor",
  "CodeFile", "CodeLanguage", "Collapsible", "CollapsibleContent", "CollapsibleTrigger", "ColorOption",
  "ColorPalette", "ColorPicker", "ColumnMapper", "ColumnMapping", "Combobox", "ComboboxOption",
  "Command", "CommandEmpty", "CommandGroup", "CommandInput", "CommandItem", "CommandList",
  "CommandLoading", "CommandSeparator", "ContextMenu", "ContextMenuCheckboxItem", "ContextMenuContent", "ContextMenuGroup",
  "ContextMenuItem", "ContextMenuLabel", "ContextMenuPortal", "ContextMenuRadioGroup", "ContextMenuRadioItem", "ContextMenuSeparator",
  "ContextMenuShortcut", "ContextMenuSub", "ContextMenuSubContent", "ContextMenuSubTrigger", "ContextMenuTrigger", "CountPoint",
  "CountdownLevel", "DATE_RANGE_OPERATORS", "DEFAULT_ANDON_STALE_MS", "DEFAULT_CHUNK_SIZE", "DEFAULT_COUNTDOWN_THRESHOLDS", "DEFAULT_DIAGRAM_EMBED_URL",
  "DEFAULT_EMAIL_DOMAINS", "DEFAULT_MAX_ATTEMPTS", "DEFAULT_OEE_BANDS", "DEFAULT_REORDER_ANNOUNCEMENTS", "DEFAULT_SCAN_OPTIONS", "DEFAULT_YAPPYDRAW_EMBED_URL",
  "DOCUMENT_ZOOM_MAX", "DOCUMENT_ZOOM_MIN", "DataTableManualPagination", "DataTableMenuTarget", "DateInput", "DateOrder",
  "DatePicker", "DateRange", "DateRangeOperator", "DateRangePicker", "DateRangeValue", "DateTimePicker",
  "DiagramCanvas", "DiagramProvider", "DiffKind", "DiffOptions", "DiffRow", "DiffSnapshot",
  "DiffView", "Direction", "DirectionProvider", "DocumentFit", "DocumentKind", "DocumentSize",
  "DocumentTab", "DocumentTabs", "DocumentViewer", "DropdownMenu", "DropdownMenuCheckboxItem", "DropdownMenuContent",
  "DropdownMenuGroup", "DropdownMenuItem", "DropdownMenuLabel", "DropdownMenuPortal", "DropdownMenuRadioGroup", "DropdownMenuRadioItem",
  "DropdownMenuSeparator", "DropdownMenuShortcut", "DropdownMenuSub", "DropdownMenuSubContent", "DropdownMenuSubTrigger", "DropdownMenuTrigger",
  "DynamicDateRange", "DynamicPage", "DynamicPageFooter", "DynamicPageHeader", "DynamicPageTitle", "EChartsOption",
  "EmptyState", "EmptyStateActions", "EmptyStateDescription", "EmptyStateIcon", "EmptyStateTitle", "EventCalendar",
  "EventCalendarView", "FAB", "FileRejection", "FileUpload", "FilterBar", "FilterBarField",
  "FilterBuilder", "FilterCondition", "FilterField", "FilterGroup", "FilterNode", "FilterOperator",
  "FlexibleColumnLayout", "FlexibleColumnLayoutChangeDetail", "FlexibleColumnName", "Form", "FormControl", "FormDescription",
  "FormField", "FormItem", "FormLabel", "FormMessage", "GANTT_CALENDAR_24_7", "GANTT_PANE_COLUMNS",
  "Gantt", "GanttAnchoredView", "GanttAssignee", "GanttBarAnchor", "GanttCalendar", "GanttCalendarException",
  "GanttColumnUnit", "GanttConnector", "GanttDependency", "GanttDependencyStyle", "GanttFitOptions", "GanttFlattenOptions",
  "GanttPaneColumn", "GanttRow", "GanttSegmentOptions", "GanttSpan", "GanttTask", "GanttTaskNode",
  "GanttTaskStatus", "GanttView", "GanttWorkingPeriod", "GenealogyEdge", "GenealogyGraph", "GenealogyNode",
  "GenealogyNodeInput", "GenealogyTrace", "GridCell", "IDEWindow", "InputOTP", "InputOTPGroup",
  "InputOTPSeparator", "InputOTPSlot", "Kbd", "KeyAt", "Label", "Likert",
  "LikertOption", "LineCard", "LineEta", "LinkRefusal", "LiveIndicator", "LiveState",
  "Loading", "LookupColumn", "LookupField", "MACHINE_STATES", "MIN_MEDIA_RANGE", "MachineState",
  "MachineStateCategory", "MachineStateTone", "Map", "MapMarker", "MapperField", "MappingValidation",
  "MaskInput", "MaskRules", "MeasurementInput", "MeasurementJudgement", "MeasurementScale", "MeasurementSpec",
  "MeasurementVerdict", "MediaRange", "MediaRangeMode", "MediaTimeline", "Message", "MessagePopover",
  "MicroBarChart", "MicroBulletChart", "MicroChartColor", "MicroDeltaChart", "MicroLineChart", "MicroRadialChart",
  "MultiCombobox", "NPS", "NativeSelect", "Notification", "NotificationsInbox", "NumberField",
  "ObjectIdentifier", "ObjectMarker", "ObjectNumber", "ObjectPageLayout", "ObjectPageSection", "ObjectPageSubSection",
  "ObjectState", "ObjectStatus", "Occurrence", "OeeBand", "OeeBands", "OeeFactors",
  "OeeGauge", "OeeGaugeSize", "OeeInputs", "OeeResult", "OperatorMeta", "PIVOT_AGGREGATIONS",
  "PIVOT_ZONES", "PRODUCTION_DRAG_TYPE", "Page", "PageHeader", "Pagination", "Paper",
  "PaperContent", "PaperDescription", "PaperFooter", "PaperHeader", "PaperTitle", "PasswordInput",
  "PhoneInput", "PhoneValue", "PickedUp", "PivotAggregation", "PivotDropZone", "PivotField",
  "PivotFieldChip", "PivotFilterMenu", "PivotFilterOptionsBody", "PivotFilterSelection", "PivotFilters", "PivotGrid",
  "PivotLayout", "PivotMembersRequest", "PivotMembersResult", "PivotSort", "PivotValueField", "PivotWorkbench",
  "PivotZone", "PlannedVsActual", "PlannedVsActualInput", "PlannedVsActualResult", "PlanningAppointment", "PlanningAppointmentChange",
  "PlanningAppointmentRenderContext", "PlanningAppointmentState", "PlanningCalendar", "PlanningRow", "PlanningView", "Popover",
  "PopoverAnchor", "PopoverContent", "PopoverTrigger", "ProctorFlag", "ProctorFlagLevel", "ProctorFlagOverlay",
  "ProctorParticipant", "ProctorStreamGrid", "ProductionConflict", "ProductionConflictKind", "ProductionCounts", "ProductionCriticalPath",
  "ProductionCriticalPathOptions", "ProductionFlatten", "ProductionFlattenOptions", "ProductionFloat", "ProductionLoadBucket", "ProductionLoadOptions",
  "ProductionMove", "ProductionOperation", "ProductionOperationNode", "ProductionPaneColumn", "ProductionPlacement", "ProductionPlacementOptions",
  "ProductionProgress", "ProductionProgressResult", "ProductionProposal", "ProductionRescheduleOptions", "ProductionResource", "ProductionResourceNode",
  "ProductionRow", "ProductionSchedule", "ProductionSetupMatrix", "ProductionShift", "Progress", "ProgressColor",
  "ProgressSize", "QRCode", "QRScanner", "QRScannerScan", "QrEcc", "QuantityField",
  "REMINDER_PRESETS", "ROW_PAGE_STEP", "RadioGroup", "RadioGroupItem", "RadioSize", "RateBars",
  "RateBucket", "RateBucketsInput", "Rating", "ReasonCode", "ReasonCodePicker", "RecurrenceByDay",
  "RecurrenceError", "RecurrenceFrequency", "RecurrencePicker", "RecurrenceRule", "ReminderPicker", "ReorderAction",
  "ReorderAnnouncements", "ReorderIntent", "ReorderOrientation", "ReorderResult", "ResolvedRange", "RichText",
  "RoutingGraph", "RoutingLayout", "RoutingLink", "RoutingStep", "RoutingStepInput", "RoutingStepStatus",
  "SKIP_TO_CONTENT_CLASS", "SPLITTER_STEP", "SPLITTER_STEP_LARGE", "SavedView", "ScanBuffer", "ScanInput",
  "ScanOptions", "ScanSource", "ScheduleBacklog", "ScrollArea", "ScrollBar", "SegmentedButton",
  "SegmentedButtonItem", "Select", "SelectDialog", "SelectDialogItem", "SelectableCard", "SelectableCardGroup",
  "Sheet", "SheetCalculator", "SheetClose", "SheetContent", "SheetDescription", "SheetFooter",
  "SheetHeader", "SheetOverlay", "SheetPortal", "SheetTitle", "SheetTrigger", "ShellBar",
  "ShellBarItem", "ShellBarMenuItem", "ShellBarProfile", "ShiftDef", "ShiftNavigator", "ShiftRef",
  "ShiftWindow", "ShortcutHelp", "ShortcutHelpGroup", "ShortcutOptions", "ShortcutProvider", "Sidebar",
  "SidebarContent", "SidebarFooter", "SidebarGroup", "SidebarGroupLabel", "SidebarHeader", "SidebarHeaderLabel",
  "SidebarMenu", "SidebarMenuBadge", "SidebarMenuButton", "SidebarMenuItem", "SidebarMenuSub", "SidebarMenuSubButton",
  "SidebarMenuSubItem", "SidebarMenuSubLabel", "SidebarProvider", "SidebarTrigger", "Skeleton", "SkipToContent",
  "Slice", "Slider", "SliderMark", "SortDirection", "SortableList", "SortableListHandle",
  "SortableListItem", "SplitButton", "Splitter", "SplitterHandle", "SplitterOrientation", "SplitterPanel",
  "SplitterPanelConstraint", "SpreadsheetGrid", "Stack", "StatCard", "StatCardColor", "StatCardTrend",
  "StatePill", "StatePillSize", "StateSegment", "StateSegmentInput", "StateTimeline", "StateTimelineSize",
  "StateTimelineWindow", "StatusBar", "StatusBarAlign", "StatusBarColor", "StatusBarItem", "StatusBarLayoutItem",
  "StepBlock", "StepDef", "StepRecord", "StepRecordStatus", "StepRunStatus", "StepRunner",
  "StepRunnerState", "StepRunnerStep", "StepStatus", "Stepper", "StepperList", "StepperNavigation",
  "StepperPanel", "StepperStep", "Switch", "SwitchSize", "THEMES", "TagInput",
  "TestCountdownBar", "Textarea", "Theme", "ThemeDescriptor", "ThemeName", "Tile",
  "TileGrid", "TimePicker", "Timeline", "TimelineEvent", "TimelineEventInput", "TimelineItem",
  "TimelineState", "TimelineTicks", "TimerBadge", "ToastOptions", "ToastPromiseMessages", "Toaster",
  "ToasterPosition", "ToggleButton", "Toolbar", "ToolbarAction", "Tooltip", "TooltipContent",
  "TooltipPortal", "TooltipTrigger", "Tree", "TreeNode", "TreeSelect", "TreeSelectNode",
  "TreeTable", "UploadCollection", "UploadItem", "UploadStatus", "UrlDataTable", "UrlDataTableColumn",
  "UrlDataTableFilter", "UrlDataTableFilterOption", "UrlDataTableParamNames", "ValueFormat", "ValueHelp", "ValueHelpCondition",
  "ValueHelpOperator", "ValueHelpResult", "ViewManager", "ViewSettingsDialog", "ViewSettingsFilterGroup", "ViewSettingsItem",
  "ViewSettingsValue", "VirtualizedItems", "Waveform", "WaveformClip", "Weekday",
];

for (const name of ANGULAR_PENDING) {
  const q = (QUEUED_COMPONENTS[name] ??= { lacking: [], from: "angular port (in progress)", bulk: true });
  if (!q.lacking.includes("angular")) q.lacking.push("angular");
}

/**
 * Props (check-props): "Interface.member" -> the bindings that lack it.
 *
 *   "GanttProps.baseline": { lacking: ["react", "vanilla", "web-components"], from: "solid 13.9.0" },
 *
 * @type {Record<string, { lacking: string[]; from: string; bulk?: boolean }>}
 */
export const QUEUED_PROPS = {};

/**
 * Props an Angular component lacks although the component itself is ported
 * (check-props reads Angular's input()/model()/output() members; see its
 * header). Generated into QUEUED_PROPS as `bulk`, which check-props counts
 * instead of printing each — the same treatment as ANGULAR_PENDING above. Same
 * may-only-shrink rule: delete a name as its prop lands, and the check fails if
 * a listed prop has quietly arrived.
 *
 * DataTable shipped in Phase 0 as the toolchain spike (data, columns, sorting,
 * getRowId, emptyMessage, loading); the rest is Phase 5.
 */
const ANGULAR_PENDING_PROPS = {
  DataTableProps: [
  "columnFilters", "columnPinning", "columnVisibility", "contextMenu",
  "enableCellNavigation", "enableColumnFilters", "enableColumnOrdering",
  "enableColumnPinning", "enableColumnResizing", "enableColumnSeparators",
  "enableColumnVisibility", "enableExport", "enableFilterOperators", "enableGrouping",
  "enableKeyboardNavigation", "enablePagination", "enablePerColumnFilters",
  "enableRowOrdering", "enableRowPinning", "enableRowSelection", "enableRowVirtualization",
  "enableVirtualization", "expanded", "exportContext", "exportFilename", "exportFormats",
  "exportOnlySelected", "exportTitle", "fillHeight", "globalFilter",
  "globalFilterPlaceholder", "grouping", "headerVariant", "initialColumnPinning",
  "initialGrouping", "initialRowPinning", "manualFiltering", "manualPagination",
  "maxBodyHeight", "onCellEdit", "onCellsEdit", "onColumnFiltersChange",
  "onColumnOrderChange", "onColumnPinningChange", "onColumnVisibilityChange",
  "onExpandedChange", "onExport", "onGlobalFilterChange", "onGroupingChange",
  "onRowActivate", "onRowOrderChange", "onRowPinningChange", "onRowSelectionChange",
  "pageSize", "pageSizeOptions", "persistKey", "renderBulkActions", "renderSubRow",
  "respectColumnSizes", "rowClass", "rowEstimatedHeight", "rowLabel", "rowPinning",
  "rowSelection", "stickyFooter", "stickyHeader", "toolbarPlacement", "totalsOver",
  ],
};

for (const [iface, members] of Object.entries(ANGULAR_PENDING_PROPS)) {
  for (const m of members) {
    const q = (QUEUED_PROPS[`${iface}.${m}`] ??= { lacking: [], from: "angular port (in progress)", bulk: true });
    if (!q.lacking.includes("angular")) q.lacking.push("angular");
  }
}
