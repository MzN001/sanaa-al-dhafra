"use client";

/**
 * Explore — the unified regional map of the marketplace.
 *
 * Pins and cards come from the shared live store (every live listing,
 * products and experiences). State lives here; RegionMap (pins), the
 * toolbar (VehicleToggle, CategoryFilter with kind + category), MapLegend
 * and ListingList (slim ListingCards) are presentational. Cards run the
 * same order / booking flows and detail sheet as the marketplace.
 *
 *  - Town filter (list) and map focus (zoom) are separate: tapping a town
 *    sets both; selecting a card only zooms the map to that card's town.
 *  - Sedan mode never hides listings: 4x4-only ones stay listed, dimmed, and
 *    sorted after the sedan-safe ones.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { MoveHorizontal } from "lucide-react";
import type { Host, TownId, Vehicle } from "@/data/aldhafra";
import { ListingActionsProvider, useListingActions } from "@/components/checkout/ListingActions";
import { CategoryFilter } from "@/components/explore/CategoryFilter";
import { EventsRow } from "@/components/explore/EventsRow";
import type { CategoryValue, KindValue } from "@/components/explore/CategoryFilter";
import { ListingList } from "@/components/explore/ListingList";
import { MapLegend } from "@/components/explore/MapLegend";
import { RegionMap } from "@/components/explore/RegionMap";
import { VehicleToggle } from "@/components/explore/VehicleToggle";
import { useMediaQuery } from "@/components/explore/hooks";
import { EXPLORE_STRINGS } from "@/components/explore/strings";
import { SyncDot } from "@/components/marketplace/SyncDot";
import { useNewArrivals } from "@/components/marketplace/useNewArrivals";
import { PageHeader } from "@/components/shell/PageHeader";
import { Stagger, StaggerItem } from "@/components/shell/Stagger";
import { Skeleton } from "@/components/ui/Skeleton";
import { useStrings, useT } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { listingToHost } from "@/lib/store/adapters";
import { useListings, useStore } from "@/lib/store/client";
import { LISTING_CATEGORIES } from "@/lib/store/types";
import type { Listing, ListingCategory } from "@/lib/store/types";

export function ExploreScreen() {
  return (
    <ListingActionsProvider>
      <Explore />
    </ListingActionsProvider>
  );
}

function Explore() {
  const { t } = useT();
  const s = useStrings(EXPLORE_STRINGS);
  const prefs = usePrefs();
  const desktop = useMediaQuery("(min-width: 1024px)");
  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const { ready, syncState, listings: all } = useStore();
  const { act, openDetail } = useListingActions();

  const [vehicle, setVehicle] = useState<Vehicle>("sedan");
  const [kind, setKind] = useState<KindValue>("all");
  const [category, setCategory] = useState<CategoryValue>("all");
  const [townFilter, setTownFilter] = useState<TownId | null>(null);
  const [focusTown, setFocusTown] = useState<TownId | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pulseKey, setPulseKey] = useState(0);

  const pod = prefs.podFilter ? prefs.podNeeds : null;

  /** Kind + category + POD, every town: drives the map clusters and pins. */
  const mapListings = useListings({ kind, category, pod, sort: "rating" });
  const mapHosts = useMemo(() => mapListings.map(listingToHost), [mapListings]);

  /** What the list shows: + town filter, sedan-safe first in sedan mode. */
  const listListings = useMemo(() => {
    const list = townFilter ? mapListings.filter((h) => h.town === townFilter) : mapListings;
    if (vehicle === "4x4") return list;
    return [...list.filter((h) => h.sedanOk), ...list.filter((h) => !h.sedanOk)];
  }, [mapListings, townFilter, vehicle]);

  /** Category counts ignore the category itself but respect kind + town + POD. */
  const forCounts = useListings({ kind, pod, town: townFilter ?? "all" });
  const counts = useMemo(() => {
    const c = Object.fromEntries(LISTING_CATEGORIES.map((id) => [id, 0])) as Record<ListingCategory, number>;
    for (const l of forCounts) c[l.category] += 1;
    return c;
  }, [forCounts]);

  const liveAll = useMemo(() => all.filter((l) => l.status === "live"), [all]);
  const { fresh } = useNewArrivals(liveAll, ready);

  // A selection that the filters removed simply stops being selected.
  const activeSelected = selectedId && listListings.some((h) => h.id === selectedId) ? selectedId : null;

  const scrollToCard = (id: string) => {
    requestAnimationFrame(() => {
      document.getElementById(`listing-${id}`)?.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "nearest",
        inline: "nearest",
      });
    });
  };

  const selectTown = (town: TownId) => {
    setTownFilter(town);
    setFocusTown(town);
    if (selectedId && !listListings.some((h) => h.id === selectedId && h.town === town)) setSelectedId(null);
  };

  const selectPin = (host: Host) => {
    if (activeSelected === host.id) {
      setSelectedId(null);
      return;
    }
    setSelectedId(host.id);
    setPulseKey((k) => k + 1);
    scrollToCard(host.id);
  };

  const selectCard = (l: Listing) => {
    if (activeSelected === l.id) {
      setSelectedId(null);
      return;
    }
    setSelectedId(l.id);
    setFocusTown(l.town);
    setPulseKey((k) => k + 1);
  };

  const zoomOut = () => {
    setFocusTown(null);
    setTownFilter(null);
  };

  const clearTown = () => {
    setTownFilter(null);
    setFocusTown(null);
  };

  const clearFilters = () => {
    setKind("all");
    setCategory("all");
    setTownFilter(null);
    setFocusTown(null);
  };

  const MAP_H = "lg:h-[clamp(26rem,calc(100dvh-15rem),46rem)]";

  // Phones (<640px): the map is drawn 1.7× the screen width inside a sideways
  // scroller, so the six towns are not crammed into ~350px. It opens on the east
  // side, where most places are. A town zoom goes back to the screen width, so the
  // zoomed town and the Back button are all in view.
  const scroller = useRef<HTMLDivElement>(null);
  const [swiped, setSwiped] = useState(false);
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const place = () => {
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 0 || focusTown) return;
      const rtl = getComputedStyle(el).direction === "rtl";
      // LTR: 0 is the west edge. RTL: 0 is the east edge and positions run negative.
      el.scrollLeft = rtl ? 0 : max;
    };
    place();
    const t = window.setTimeout(place, 350);
    return () => window.clearTimeout(t);
  }, [focusTown, prefs.locale]);

  return (
    <>
      <PageHeader
        title={t("explore.title")}
        compact
        actions={
          <div role="toolbar" aria-label={t("explore.mapLabel")} className="flex flex-wrap items-center gap-2">
            <VehicleToggle value={vehicle} onChange={setVehicle} />
            <CategoryFilter kind={kind} value={category} counts={counts} onKind={setKind} onChange={setCategory} />
            <SyncDot state={syncState} className="ms-1" />
          </div>
        }
      />

      <Stagger className="flex flex-col">
        <StaggerItem className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start lg:gap-5">
          <div className="relative min-w-0">
            <div
              ref={scroller}
              onPointerDown={() => setSwiped(true)}
              className="no-scrollbar overflow-x-auto overscroll-x-contain rounded-card sm:overflow-visible"
            >
          <RegionMap
            hosts={mapHosts}
            vehicle={vehicle}
            focusTown={focusTown}
            selectedId={activeSelected}
            pulseKey={pulseKey}
            onTownSelect={selectTown}
            onPinSelect={selectPin}
            onZoomOut={zoomOut}
            describedBy="explore-map-hint"
            className={`${focusTown ? "aspect-[4/3]" : "aspect-[17/10] max-sm:w-[170%] max-sm:max-w-none"} sm:aspect-[16/10] lg:aspect-auto ${MAP_H}`}
          >
            <p id="explore-map-hint" className="sr-only">
              {focusTown ? s.mapHintZoomed : s.mapHint}
            </p>
          </RegionMap>
            </div>
            {/* Outside the scroller, so they stay put while the phone map slides. */}
            <div className="absolute start-3 bottom-3 z-20">
              <MapLegend vehicle={vehicle} zoomed={focusTown !== null} />
            </div>
            {!swiped && !focusTown && (
              <p aria-hidden className="pointer-events-none absolute end-3 top-3 z-20 inline-flex h-9 items-center gap-1.5 rounded-full bg-card/95 px-3 text-[0.8125rem] font-medium text-ink shadow-card sm:hidden">
                <MoveHorizontal className="size-4 text-accent-ink" />
                {prefs.locale === "ar" ? "اسحب الخريطة" : "Swipe the map"}
              </p>
            )}
          </div>

          {ready ? (
            <ListingList
              listings={listListings}
              vehicle={vehicle}
              selectedId={activeSelected}
              townFilter={townFilter}
              podFilterOn={prefs.podFilter}
              fresh={fresh}
              desktop={desktop}
              className={MAP_H}
              onSelect={selectCard}
              onAction={act}
              onDetails={(l) => openDetail(l.id)}
              onClearTown={clearTown}
              onClearFilters={clearFilters}
              onPodOff={() => prefs.setPodFilter(false)}
            />
          ) : (
            <div className={`flex flex-col gap-3 ${MAP_H}`} aria-busy="true">
              <Skeleton className="h-5 w-40" />
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} className="h-32 w-full" rounded="rounded-card" />
              ))}
            </div>
          )}
        </StaggerItem>
        <StaggerItem>
          <EventsRow className="mt-6" />
        </StaggerItem>
      </Stagger>
    </>
  );
}
