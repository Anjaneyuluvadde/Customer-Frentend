import assert from "node:assert/strict";
import test from "node:test";

import {
  FLASH_HELP_OUTSIDE_AREA_MESSAGE,
  canBookFlashHelp,
  classifyFlashHelpAvailabilityResponse,
  excludeFlashHelpServices,
  getFlashHelpPopupData,
  isFlashHelpCategory,
  isFlashHelpServiceList,
  shouldShowFlashHelpComingSoonBoard,
} from "../src/utils/flashHelpUtils";
import type {
  FlashHelpAvailability,
  FlashHelpCatalogue,
  Service,
} from "../src/types/service";

const catalogue: FlashHelpCatalogue = {
  categories: [
    {
      id: "cat-fh",
      name: "Flash Help",
      icon_url: null,
      sort_order: 1,
    },
  ],
  service_types: [
    { value: "House help", label: "House help", order: 1 },
    { value: "Laundry help", label: "Laundry help", order: 2 },
  ],
  services: [
    {
      id: "svc-fh-60",
      title: "FlashHelp - 60 Mins",
      service_type: "House help",
      duration: "60",
      price: "₹150",
      image: "",
      main_category_id: "cat-fh",
      category_order: 1,
    },
    {
      id: "svc-fh-iron",
      title: "Express Ironing",
      service_type: "Laundry help",
      duration: "45",
      price: "₹120",
      image: "",
      main_category_id: "cat-fh",
      category_order: 2,
    },
  ],
};

const regularService: Service = {
  id: "svc-reg",
  title: "Bathroom Cleaning",
  service_type: "BATHROOM",
  duration: "60",
  price: "₹499",
  image: "",
  main_category_id: "cat-clean",
};

test("Scenarios 7 & 8: permission_denied, gps_error, and api_error never show Coming Soon and disable booking", () => {
  for (const status of ["permission_denied", "gps_error", "api_error"] as const) {
    assert.equal(shouldShowFlashHelpComingSoonBoard(status), false);
    assert.equal(canBookFlashHelp(status), false);
  }
});

test("Scenarios 2, 4, 5, 9: outside service area shows Coming Soon board, keeps catalogue explorable, disables booking", () => {
  const unavailableResp: FlashHelpAvailability = {
    available: false,
    reason: "OUTSIDE_SERVICE_AREA",
    hub: null,
    categories: [],
    service_types: [],
    services: [],
    mapped_service_ids: [],
  };

  const status = classifyFlashHelpAvailabilityResponse(unavailableResp);
  assert.equal(status, "unavailable");
  assert.equal(shouldShowFlashHelpComingSoonBoard(status), true);
  assert.equal(canBookFlashHelp(status), false);

  const popupData = getFlashHelpPopupData(status, catalogue, unavailableResp, "cat-fh");
  assert.equal(popupData.services.length, 2);
  assert.deepEqual(
    popupData.serviceTypes.map((st) => st.value),
    ["House help", "Laundry help"],
  );
  assert.equal(
    FLASH_HELP_OUTSIDE_AREA_MESSAGE,
    "Flash Help is coming soon to your location. We're not accepting bookings in your area yet.",
  );
});

test("Scenarios 1, 3, 6, 13: eligible hub hides Coming Soon board and uses hub-mapped services", () => {
  const availableResp: FlashHelpAvailability = {
    available: true,
    reason: "ELIGIBLE_HUB_FOUND",
    hub: {
      id: "hub-500",
      building_name: "Srikara Residency",
      latitude: 17.492235,
      longitude: 78.348064,
      radius_meters: 500,
      distance_meters: 150,
      configured_female_partner_count: 2,
      is_active: true,
    },
    categories: catalogue.categories,
    service_types: [catalogue.service_types[0]],
    services: [catalogue.services[0]],
    mapped_service_ids: ["svc-fh-60"],
  };

  const status = classifyFlashHelpAvailabilityResponse(availableResp);
  assert.equal(status, "available");
  assert.equal(shouldShowFlashHelpComingSoonBoard(status), false);
  assert.equal(canBookFlashHelp(status), true);

  const popupData = getFlashHelpPopupData(status, catalogue, availableResp, "cat-fh");
  assert.deepEqual(
    popupData.services.map((s) => s.id),
    ["svc-fh-60"],
  );
});

test("Scenario 12: Flash Help and regular services are never mixed", () => {
  const fhCatIds = ["cat-fh"];
  assert.equal(isFlashHelpCategory({ id: "cat-fh", name: "FLASH HELP" }, fhCatIds), true);
  assert.equal(isFlashHelpCategory({ id: "cat-clean", name: "Deep Cleaning" }, fhCatIds), false);

  const mixed = [...catalogue.services, regularService];
  const regOnly = excludeFlashHelpServices(mixed, fhCatIds);
  assert.deepEqual(
    regOnly.map((s) => s.id),
    ["svc-reg"],
  );

  assert.equal(isFlashHelpServiceList([regularService], fhCatIds), false);
  assert.equal(isFlashHelpServiceList([catalogue.services[0]], fhCatIds), true);
});
