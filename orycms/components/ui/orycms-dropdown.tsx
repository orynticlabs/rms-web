"use client";

import * as React from "react";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { Check, ChevronDown, Circle, Search } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Calculates smart alignment based on the trigger element's position in the viewport:
 * - If on mobile (< 640px): always center in viewport to prevent horizontal cut-off.
 * - If trigger is in the left 35% of the screen or near left edge (< 160px): opens towards right ("start").
 * - If trigger is in the right 35% of the screen or near right edge (< 160px from right): opens towards left ("end").
 * - Otherwise: opens in the middle ("center").
 */
export function getSmartDropdownAlignment(
  triggerElement: HTMLElement | null,
  preferredAlign: "auto" | "center" | "start" | "end" = "auto"
): "center" | "start" | "end" {
  if (preferredAlign !== "auto") return preferredAlign;
  if (typeof window === "undefined" || !triggerElement) return "center";

  const vw = window.innerWidth;
  // On mobile screens, always center so the dropdown stays in middle without cutting off
  if (vw < 640) {
    return "center";
  }

  const rect = triggerElement.getBoundingClientRect();
  const triggerCenter = rect.left + rect.width / 2;
  const ratio = triggerCenter / vw;

  // If input option is towards the left side of viewport or close to left margin
  if (ratio < 0.45 || rect.left < 220) {
    return "start";
  }
  // If input option is towards the right side of viewport or close to right margin
  if (ratio > 0.55 || vw - rect.right < 220) {
    return "end";
  }
  // Centered if placed around the middle
  return "center";
}

export const OryCMSDropdownMenu = DropdownMenuPrimitive.Root;
export const OryCMSDropdownTrigger = DropdownMenuPrimitive.Trigger;
export const OryCMSDropdownGroup = DropdownMenuPrimitive.Group;
export const OryCMSDropdownPortal = DropdownMenuPrimitive.Portal;
export const OryCMSDropdownSub = DropdownMenuPrimitive.Sub;
export const OryCMSDropdownRadioGroup = DropdownMenuPrimitive.RadioGroup;

export interface OryCMSDropdownContentProps
  extends React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Content> {
  smartAlign?: "auto" | "center" | "start" | "end";
  showGlowBar?: boolean;
}

export const OryCMSDropdownContent = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Content>,
  OryCMSDropdownContentProps
>(
  (
    {
      className,
      sideOffset = 6,
      align = "center",
      smartAlign = "auto",
      collisionPadding = 16,
      showGlowBar = true,
      children,
      ...props
    },
    ref
  ) => {
    const [computedAlign, setComputedAlign] = React.useState<"center" | "start" | "end">(
      smartAlign === "auto" ? align : smartAlign
    );

    // Dynamic alignment evaluation on mount/open
    const handleRef = React.useCallback(
      (node: HTMLDivElement | null) => {
        if (typeof ref === "function") ref(node);
        else if (ref) (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;

        if (smartAlign === "auto" && typeof window !== "undefined") {
          // Find the trigger element associated with this Radix portal
          const trigger = document.querySelector<HTMLElement>(
            '[data-state="open"][aria-haspopup="menu"]'
          );
          if (trigger) {
            setComputedAlign(getSmartDropdownAlignment(trigger, "auto"));
          }
        }
      },
      [ref, smartAlign]
    );

    return (
      <DropdownMenuPrimitive.Portal>
        <DropdownMenuPrimitive.Content
          ref={handleRef}
          sideOffset={sideOffset}
          align={smartAlign === "auto" ? computedAlign : align}
          collisionPadding={collisionPadding}
          avoidCollisions={true}
          className={cn(
            // Placement & z-index
            "z-50 min-w-[14rem] max-w-[min(40rem,calc(100vw-1.5rem))]",
            "max-h-[var(--radix-dropdown-menu-content-available-height,80vh)]",
            "overflow-y-auto overflow-x-hidden",
            // OryCMS Brand Styling: Rounded 2xl, clean white background, elevated shadow
            "rounded-2xl border border-black/10 dark:border-white/10",
            "bg-white/95 dark:bg-[#12131a]/95 text-foreground backdrop-blur-2xl",
            "shadow-[0_16px_40px_-10px_rgba(0,0,0,0.14),0_2px_8px_-2px_rgba(0,0,0,0.04)]",
            "dark:shadow-[0_20px_50px_-10px_rgba(0,0,0,0.8),0_0_0_1px_rgba(255,255,255,0.06)]",
            "p-1.5 transition-all outline-none",
            // Animation
            "data-[state=open]:animate-in data-[state=closed]:animate-out",
            "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
            "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
            "data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2",
            "data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2",
            // Mobile responsive safe bounds
            "max-sm:max-w-[calc(100vw-1.5rem)] max-sm:w-[calc(100vw-1.5rem)]",
            className
          )}
          {...props}
        >
          {showGlowBar && (
            <div
              className="pointer-events-none -mx-1.5 -mt-1.5 mb-1 h-[2px] w-[calc(100%+12px)] bg-gradient-to-r from-transparent via-[#ff5500] to-transparent opacity-85"
              aria-hidden="true"
            />
          )}
          {children}
        </DropdownMenuPrimitive.Content>
      </DropdownMenuPrimitive.Portal>
    );
  }
);
OryCMSDropdownContent.displayName = "OryCMSDropdownContent";

export const OryCMSDropdownItem = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Item> & {
    inset?: boolean;
    destructive?: boolean;
    active?: boolean;
  }
>(({ className, inset, destructive, active, children, ...props }, ref) => (
  <DropdownMenuPrimitive.Item
    ref={ref}
    className={cn(
      "relative flex cursor-pointer select-none items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium outline-none transition-colors duration-150",
      "data-[disabled]:pointer-events-none data-[disabled]:opacity-45",
      // OryCMS Brand Hover & Focus states
      destructive
        ? "text-red-600 dark:text-red-400 hover:bg-red-500/10 focus:bg-red-500/10 focus:text-red-700 dark:focus:text-red-300"
        : active
        ? "bg-[#ff5500]/10 text-[#ff5500] dark:bg-[#ff5500]/15 dark:text-[#ff7a33] font-semibold"
        : "text-foreground/90 hover:bg-[#ff5500]/10 hover:text-[#ff5500] focus:bg-[#ff5500]/10 focus:text-[#ff5500] dark:hover:bg-[#ff5500]/15 dark:hover:text-[#ff7a33] dark:focus:bg-[#ff5500]/15 dark:focus:text-[#ff7a33]",
      inset && "pl-8",
      className
    )}
    {...props}
  >
    {children}
  </DropdownMenuPrimitive.Item>
));
OryCMSDropdownItem.displayName = "OryCMSDropdownItem";

export const OryCMSDropdownCheckboxItem = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.CheckboxItem>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.CheckboxItem>
>(({ className, children, checked, ...props }, ref) => (
  <DropdownMenuPrimitive.CheckboxItem
    ref={ref}
    className={cn(
      "relative flex cursor-pointer select-none items-center rounded-xl py-2 pl-8 pr-3 text-[13px] font-medium outline-none transition-colors",
      "text-foreground/90 hover:bg-[#ff5500]/10 hover:text-[#ff5500] focus:bg-[#ff5500]/10 focus:text-[#ff5500]",
      "dark:hover:bg-[#ff5500]/15 dark:hover:text-[#ff7a33] dark:focus:bg-[#ff5500]/15 dark:focus:text-[#ff7a33]",
      "data-[disabled]:pointer-events-none data-[disabled]:opacity-45",
      className
    )}
    checked={checked}
    {...props}
  >
    <span className="absolute left-2.5 flex h-3.5 w-3.5 items-center justify-center">
      <DropdownMenuPrimitive.ItemIndicator>
        <Check className="h-3.5 w-3.5 text-[#ff5500]" />
      </DropdownMenuPrimitive.ItemIndicator>
    </span>
    {children}
  </DropdownMenuPrimitive.CheckboxItem>
));
OryCMSDropdownCheckboxItem.displayName = "OryCMSDropdownCheckboxItem";

export const OryCMSDropdownRadioItem = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.RadioItem>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.RadioItem>
>(({ className, children, ...props }, ref) => (
  <DropdownMenuPrimitive.RadioItem
    ref={ref}
    className={cn(
      "relative flex cursor-pointer select-none items-center rounded-xl py-2 pl-8 pr-3 text-[13px] font-medium outline-none transition-colors",
      "text-foreground/90 hover:bg-[#ff5500]/10 hover:text-[#ff5500] focus:bg-[#ff5500]/10 focus:text-[#ff5500]",
      "dark:hover:bg-[#ff5500]/15 dark:hover:text-[#ff7a33] dark:focus:bg-[#ff5500]/15 dark:focus:text-[#ff7a33]",
      "data-[disabled]:pointer-events-none data-[disabled]:opacity-45",
      className
    )}
    {...props}
  >
    <span className="absolute left-2.5 flex h-3.5 w-3.5 items-center justify-center">
      <DropdownMenuPrimitive.ItemIndicator>
        <Circle className="h-2 w-2 fill-[#ff5500] text-[#ff5500]" />
      </DropdownMenuPrimitive.ItemIndicator>
    </span>
    {children}
  </DropdownMenuPrimitive.RadioItem>
));
OryCMSDropdownRadioItem.displayName = "OryCMSDropdownRadioItem";

export const OryCMSDropdownLabel = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Label> & {
    inset?: boolean;
  }
>(({ className, inset, ...props }, ref) => (
  <DropdownMenuPrimitive.Label
    ref={ref}
    className={cn(
      "px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground/80",
      inset && "pl-8",
      className
    )}
    {...props}
  />
));
OryCMSDropdownLabel.displayName = "OryCMSDropdownLabel";

export const OryCMSDropdownSeparator = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Separator>
>(({ className, ...props }, ref) => (
  <DropdownMenuPrimitive.Separator
    ref={ref}
    className={cn("-mx-1.5 my-1.5 h-px bg-black/[0.06] dark:bg-white/[0.08]", className)}
    {...props}
  />
));
OryCMSDropdownSeparator.displayName = "OryCMSDropdownSeparator";

export const OryCMSDropdownShortcut = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) => {
  return (
    <span
      className={cn(
        "ml-auto text-[10px] font-mono tracking-wider text-muted-foreground/60 bg-muted/40 px-1.5 py-0.5 rounded-md",
        className
      )}
      {...props}
    />
  );
};
OryCMSDropdownShortcut.displayName = "OryCMSDropdownShortcut";

/* -------------------------------------------------------------------------------------------------
 * OryCMS High-Level Dropdown Component (All-In-One Wrapper)
 * -----------------------------------------------------------------------------------------------*/

export interface OryCMSDropdownItemDef {
  key?: string;
  label?: string;
  icon?: React.ComponentType<{ className?: string }>;
  description?: string;
  badge?: string | number;
  shortcut?: string;
  destructive?: boolean;
  disabled?: boolean;
  active?: boolean;
  onClick?: () => void;
  separator?: boolean;
}

export interface DropdownOption {
  value: string;
  label: string;
  description?: string;
  badge?: string | number;
  icon?: React.ComponentType<{ className?: string }>;
}

export interface OryCMSDropdownProps {
  /** Dropdown Trigger (button, avatar, or custom React node) */
  trigger?: React.ReactNode;
  /** Label for default trigger button if trigger node not provided */
  triggerLabel?: string;
  /** Icon for default trigger */
  triggerIcon?: React.ComponentType<{ className?: string }>;
  /** Items to render in the menu */
  items?: OryCMSDropdownItemDef[];
  /** Options list for simple select mode */
  options?: DropdownOption[];
  /** Alignment: "auto" automatically chooses between start, center, and end based on screen position */
  align?: "auto" | "center" | "start" | "end";
  /** Width class for dropdown content (default: min-w-[14rem]) */
  contentClassName?: string;
  /** Optional header title at top of dropdown */
  headerTitle?: string;
  /** Optional search query filter inside menu */
  searchable?: boolean;
  searchPlaceholder?: string;
  /** Selected value for single-select dropdown mode */
  value?: string;
  /** On change callback for single-select mode */
  onChange?: (value: string) => void;
  onSelect?: (value: string) => void;
  label?: string;
  icon?: React.ReactNode;
  className?: string;
  showGlowBar?: boolean;
  /** Children overrides if using composable subcomponents */
  children?: React.ReactNode;
}

export function OryCMSDropdown({
  trigger,
  triggerLabel = "Options",
  triggerIcon: TriggerIcon,
  items = [],
  options,
  align = "auto",
  contentClassName,
  headerTitle,
  searchable = false,
  searchPlaceholder = "Search options...",
  value,
  onChange,
  onSelect,
  label,
  icon,
  className,
  showGlowBar = true,
  children,
}: OryCMSDropdownProps) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const triggerRef = React.useRef<HTMLButtonElement | null>(null);

  const [computedAlign, setComputedAlign] = React.useState<"center" | "start" | "end">(
    align === "auto" ? "center" : align
  );

  React.useEffect(() => {
    if (open && triggerRef.current && align === "auto") {
      setComputedAlign(getSmartDropdownAlignment(triggerRef.current, "auto"));
    }
  }, [open, align]);

  const isFullWidth = Boolean(className?.includes("w-full"));

  // Map simple options to items if provided
  const effectiveItems = React.useMemo<OryCMSDropdownItemDef[]>(() => {
    if (items && items.length > 0) return items;
    if (options && options.length > 0) {
      return options.map((opt) => ({
        key: opt.value,
        label: opt.label,
        description: opt.description,
        badge: opt.badge,
        icon: opt.icon,
        active: value === opt.value,
        onClick: () => {
          if (onChange) onChange(opt.value);
          if (onSelect) onSelect(opt.value);
        },
      }));
    }
    return [];
  }, [items, options, value, onChange, onSelect]);

  const filteredItems = React.useMemo(() => {
    if (!search.trim()) return effectiveItems;
    const q = search.toLowerCase();
    return effectiveItems.filter(
      (item) =>
        item.separator ||
        (item.label && item.label.toLowerCase().includes(q)) ||
        (item.description && item.description.toLowerCase().includes(q))
    );
  }, [effectiveItems, search]);

  const selectedItem = React.useMemo(() => {
    if (value === undefined) return null;
    if (options) return options.find((opt) => opt.value === value) || null;
    return effectiveItems.find((it) => (it.key || it.label) === value) || null;
  }, [value, options, effectiveItems]);

  const resolvedTriggerLabel = selectedItem ? selectedItem.label : triggerLabel;

  return (
    <div className={cn("relative inline-flex flex-col", className)}>
      {label && (
        <span className="block text-[11px] font-medium uppercase tracking-wider text-muted-foreground mb-1.5">
          {label}
        </span>
      )}
      <OryCMSDropdownMenu open={open} onOpenChange={setOpen}>
        <OryCMSDropdownTrigger asChild>
          {trigger ? (
            trigger
          ) : (
            <button
              ref={triggerRef}
              type="button"
              className={cn(
                "group inline-flex h-9 items-center gap-2 border border-border bg-white dark:bg-card px-3.5 text-[12.5px] font-medium text-foreground",
                "transition-all duration-200 hover:border-foreground/20 hover:bg-surface-muted/50",
                "focus:outline-none focus:ring-2 focus:ring-[#ff5500]/25 focus:border-[#ff5500]",
                "data-[state=open]:border-[#ff5500] data-[state=open]:ring-2 data-[state=open]:ring-[#ff5500]/25",
                isFullWidth ? "w-full justify-between rounded-xl h-10 text-[13px]" : "rounded-full justify-between"
              )}
            >
              <div className="flex items-center gap-2 overflow-hidden">
                {icon ? (
                  <span className="h-3.5 w-3.5 shrink-0 text-muted-foreground group-hover:text-[#ff5500]">{icon}</span>
                ) : TriggerIcon ? (
                  <TriggerIcon className="h-3.5 w-3.5 shrink-0 text-muted-foreground group-hover:text-[#ff5500]" />
                ) : null}
                <span className="truncate">{resolvedTriggerLabel}</span>
              </div>
              <ChevronDown className="h-3 w-3 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180" />
            </button>
          )}
        </OryCMSDropdownTrigger>

        <OryCMSDropdownContent
          align={computedAlign}
          smartAlign={align}
          showGlowBar={showGlowBar}
          className={cn(isFullWidth && "min-w-[var(--radix-dropdown-menu-trigger-width,14rem)]", contentClassName)}
        >
          {headerTitle && <OryCMSDropdownLabel>{headerTitle}</OryCMSDropdownLabel>}

          {searchable && (
            <div className="p-1 pb-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full rounded-lg border border-border/80 bg-muted/40 py-1.5 pl-8 pr-2.5 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-[#ff5500] focus:ring-1 focus:ring-[#ff5500]"
                  autoFocus
                />
              </div>
            </div>
          )}

          {children ? (
            children
          ) : (
            <div className="space-y-0.5">
              {filteredItems.length === 0 ? (
                <div className="px-3 py-4 text-center text-xs text-muted-foreground">
                  No matching options found
                </div>
              ) : (
                filteredItems.map((item, idx) => {
                  if (item.separator) {
                    return <OryCMSDropdownSeparator key={`sep-${idx}`} />;
                  }

                  const ItemIcon = item.icon;
                  const isSelected = value !== undefined && value === (item.key || item.label);
                  const isActive = item.active !== undefined ? item.active : isSelected;

                  return (
                    <OryCMSDropdownItem
                      key={item.key || item.label || `item-${idx}`}
                      active={isActive}
                      destructive={item.destructive}
                      disabled={item.disabled}
                      onClick={() => {
                        if (item.onClick) item.onClick();
                        if (onChange && item.key) onChange(item.key);
                        const sel = item.key || item.label;
                        if (onSelect && sel) onSelect(sel);
                      }}
                    >
                      {ItemIcon && (
                        <ItemIcon
                          className={cn(
                            "h-4 w-4 shrink-0 transition-colors",
                            item.destructive
                              ? "text-red-500"
                              : isActive
                              ? "text-[#ff5500]"
                              : "text-muted-foreground group-hover:text-[#ff5500]"
                          )}
                        />
                      )}
                      <div className="flex flex-1 flex-col">
                        <span className="leading-tight">{item.label}</span>
                        {item.description && (
                          <span className="text-[11px] font-normal text-muted-foreground leading-snug">
                            {item.description}
                          </span>
                        )}
                      </div>
                      {item.badge && (
                        <span className="rounded-full bg-[#ff5500]/15 px-2 py-0.5 text-[10px] font-bold text-[#ff5500]">
                          {item.badge}
                        </span>
                      )}
                      {item.shortcut && <OryCMSDropdownShortcut>{item.shortcut}</OryCMSDropdownShortcut>}
                      {isSelected && <Check className="ml-auto h-3.5 w-3.5 text-[#ff5500]" />}
                    </OryCMSDropdownItem>
                  );
                })
              )}
            </div>
          )}
        </OryCMSDropdownContent>
      </OryCMSDropdownMenu>
    </div>
  );
}
