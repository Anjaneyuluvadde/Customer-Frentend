import type {
  FlashHelpAvailability,
  FlashHelpCatalogue,
  FlashHelpLocationStatus,
  FlashHelpServiceType,
  MainCategory,
  Service,
} from "../types/service";

export const FLASH_HELP_OUTSIDE_AREA_MESSAGE =
  "Flash Help is coming soon to your location. We're not accepting bookings in your area yet.";

export function isFlashHelpCategoryName(name?: string | null): boolean {
  const normalized = String(name || "")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
  return (
    normalized === "flash help" ||
    normalized.includes("flash help") ||
    normalized.replace(/\s+/g, "") === "flashhelp"
  );
}

export function isFlashHelpCategory(
  category: Pick<MainCategory, "id" | "name"> | null | undefined,
  flashHelpCategoryIds: Iterable<string> = [],
): boolean {
  if (!category) return false;
  const idSet = new Set(Array.from(flashHelpCategoryIds));
  if (category.id && idSet.has(category.id)) {
    return true;
  }
  return isFlashHelpCategoryName(category.name);
}

export function isFlashHelpService(
  service: Pick<Service, "main_category_id"> & { is_flash_help?: boolean },
  flashHelpCategoryIds: Iterable<string> = [],
): boolean {
  if (!service) return false;
  if (service.is_flash_help) return true;
  const idSet = new Set(Array.from(flashHelpCategoryIds));
  if (service.main_category_id && idSet.has(service.main_category_id)) {
    return true;
  }
  return false;
}

export function isFlashHelpServiceList(
  services: (Pick<Service, "main_category_id"> & { is_flash_help?: boolean })[],
  flashHelpCategoryIds: Iterable<string> = [],
): boolean {
  return (
    Array.isArray(services) &&
    services.length > 0 &&
    services.some((s) => isFlashHelpService(s, flashHelpCategoryIds))
  );
}

export function excludeFlashHelpServices(
  services: Service[],
  flashHelpCategoryIds: Iterable<string> = [],
): Service[] {
  const idSet = new Set(Array.from(flashHelpCategoryIds));
  return services.filter(
    (svc) => !svc.main_category_id || !idSet.has(svc.main_category_id),
  );
}

export function shouldShowFlashHelpComingSoonBoard(
  status: FlashHelpLocationStatus,
): boolean {
  return status === "unavailable";
}

export function canBookFlashHelp(status: FlashHelpLocationStatus): boolean {
  return status === "available";
}

export function classifyFlashHelpAvailabilityResponse(
  availability: FlashHelpAvailability,
): FlashHelpLocationStatus {
  return availability.available && Boolean(availability.hub)
    ? "available"
    : "unavailable";
}

export function getFlashHelpPopupData(
  status: FlashHelpLocationStatus,
  catalogue: FlashHelpCatalogue,
  availability: FlashHelpAvailability | null,
  categoryId?: string | null,
): {
  serviceTypes: FlashHelpServiceType[];
  services: Service[];
} {
  const sourceServices =
    status === "available" && availability?.available
      ? availability.services
      : catalogue.services;

  const filteredServices = categoryId
    ? sourceServices.filter(
        (s) => !s.main_category_id || s.main_category_id === categoryId,
      )
    : sourceServices;

  const typeMap = new Map<string, FlashHelpServiceType>();
  filteredServices.forEach((svc) => {
    const rawType = String(svc.service_type || "").trim();
    if (!rawType) return;
    const existing = typeMap.get(rawType);
    const order = svc.category_order ?? 9999;
    if (!existing) {
      typeMap.set(rawType, {
        value: rawType,
        label: rawType,
        icon_url: svc.category_icon_url || null,
        banner_url: svc.service_type_banner_url || null,
        order,
        main_category_id: svc.main_category_id || null,
      });
    } else if (!existing.icon_url && svc.category_icon_url) {
      existing.icon_url = svc.category_icon_url;
    }
  });

  const serviceTypes = Array.from(typeMap.values()).sort((a, b) => {
    const oA = a.order ?? 9999;
    const oB = b.order ?? 9999;
    if (oA !== oB) return oA - oB;
    return a.label.localeCompare(b.label);
  });

  return {
    serviceTypes,
    services: filteredServices,
  };
}
