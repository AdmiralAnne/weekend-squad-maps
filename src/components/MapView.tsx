import L from 'leaflet';
import { Clock } from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getCategorySprite, SPRITE_MANIFEST } from '../sprites/manifest';
import type { JournalEntry, PublicProfile } from '../types';
import { requestCurrentLocation } from '../utils/geolocation';
import {
  computeSmartPanOffsetPx,
  spreadOverlappingEntries,
} from '../utils/mapGeometry';
import { resolveMapTileConfig } from '../utils/mapTiles';
import { SpriteIcon } from './SpriteIcon';
import { UiSprite } from './UiSprite';

interface MapViewProps {
  entries: JournalEntry[];
  allEntriesCount: number;
  selectedEntryId: string | null;
  activeFriend: PublicProfile | null;
  focusCoords?: { lat: number; lng: number; key: number } | null;
  onSelectEntry: (entry: JournalEntry) => void;
  onClearFriendFilter: () => void;
  onCreateFirstEntry: () => void;
  onOpenTimeline: () => void;
  onNotify: (message: string, durationMs?: number) => void;
}

const DEFAULT_CENTER: [number, number] = [17.4239, 78.4738];
const DEFAULT_ZOOM = 13;

export const MapView: React.FC<MapViewProps> = ({
  entries,
  allEntriesCount,
  selectedEntryId,
  activeFriend,
  focusCoords,
  onSelectEntry,
  onClearFriendFilter,
  onCreateFirstEntry,
  onOpenTimeline,
  onNotify,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const userMarkerRef = useRef<L.CircleMarker | null>(null);
  const didInitialFitRef = useRef(false);
  const [locating, setLocating] = useState(false);

  // Deterministically spread entries sharing identical or nearly identical coords
  const spreadEntries = useMemo(() => spreadOverlappingEntries(entries), [entries]);
  const spreadEntriesRef = useRef(spreadEntries);
  spreadEntriesRef.current = spreadEntries;
  const selectedEntryIdRef = useRef(selectedEntryId);
  selectedEntryIdRef.current = selectedEntryId;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      zoomControl: false,
      attributionControl: true,
    });

    const tileConfig = resolveMapTileConfig();
    L.tileLayer(tileConfig.url, {
      attribution: tileConfig.attribution,
      maxZoom: 19,
    }).addTo(map);

    L.control.zoom({ position: 'bottomleft' }).addTo(map);

    const markersLayer = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = markersLayer;

    // Ensure tiles measure correctly inside flex container
    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 120);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Sync pixel-art category pin markers whenever entries or selection change
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    spreadEntries.forEach(({ entry, displayLat, displayLng }) => {
      const spriteName = getCategorySprite(entry.category);
      const isSelected = entry.id === selectedEntryId;
      const spriteDef = SPRITE_MANIFEST[spriteName];

      // Construct marker DOM nodes explicitly so user strings are never interpolated into HTML
      const buttonEl = document.createElement('button');
      buttonEl.type = 'button';
      buttonEl.className = `squad-pin-wrap${isSelected ? ' is-selected' : ''}`;
      buttonEl.setAttribute('aria-label', `Open memory at ${entry.place_name} (${entry.category})`);
      buttonEl.setAttribute('data-entry-id', entry.id);

      const labelEl = document.createElement('span');
      labelEl.className = 'squad-pin-label';
      labelEl.textContent = entry.place_name;

      const badgeEl = document.createElement('span');
      badgeEl.className = 'squad-pin-badge';

      const iconImg = document.createElement('img');
      iconImg.src = spriteDef.path;
      iconImg.width = 26;
      iconImg.height = 26;
      iconImg.alt = '';
      iconImg.draggable = false;
      iconImg.className = 'pixelated';
      iconImg.style.width = '26px';
      iconImg.style.height = '26px';
      iconImg.style.imageRendering = 'pixelated';
      badgeEl.appendChild(iconImg);

      const tailEl = document.createElement('span');
      tailEl.className = 'squad-pin-tail';

      buttonEl.appendChild(labelEl);
      buttonEl.appendChild(badgeEl);
      buttonEl.appendChild(tailEl);

      const icon = L.divIcon({
        className: 'squad-marker-icon',
        html: buttonEl,
        iconSize: [44, 50],
        iconAnchor: [22, 49],
      });

      const marker = L.marker([displayLat, displayLng], {
        icon,
        keyboard: true,
        title: entry.place_name,
        zIndexOffset: isSelected ? 600 : 0,
      });

      marker.on('click', () => onSelectEntry(entry));
      marker.addTo(layer);
    });

    if (spreadEntries.length > 0 && !didInitialFitRef.current) {
      didInitialFitRef.current = true;
      const bounds = L.latLngBounds(
        spreadEntries.map((item) => [item.displayLat, item.displayLng] as [number, number])
      );
      map.fitBounds(bounds, { padding: [72, 72], maxZoom: 14 });
    }
  }, [spreadEntries, selectedEntryId, onSelectEntry]);

  // Gently pan with card/sheet offset so the active pin stays in the visible map area
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusCoords) return;

    const activeSpread = selectedEntryIdRef.current
      ? spreadEntriesRef.current.find((item) => item.entry.id === selectedEntryIdRef.current)
      : undefined;
    const targetLat = activeSpread ? activeSpread.displayLat : focusCoords.lat;
    const targetLng = activeSpread ? activeSpread.displayLng : focusCoords.lng;

    const targetZoom = Math.max(map.getZoom(), 14);
    const offset = computeSmartPanOffsetPx(window.innerWidth, window.innerHeight);
    const projected = map.project([targetLat, targetLng], targetZoom);
    const shiftedCenter = map.unproject(
      projected.add(L.point(offset.x, offset.y)),
      targetZoom
    );

    map.flyTo(shiftedCenter, targetZoom, { duration: 0.45 });
  }, [focusCoords]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !activeFriend || spreadEntries.length === 0) return;
    const bounds = L.latLngBounds(
      spreadEntries.map((item) => [item.displayLat, item.displayLng] as [number, number])
    );
    map.fitBounds(bounds, { padding: [80, 80], maxZoom: 14 });
  }, [activeFriend, spreadEntries]);

  const handleLocateMe = () => {
    const map = mapRef.current;
    if (!map) return;

    setLocating(true);
    requestCurrentLocation({
      onSuccess: (pos) => {
        setLocating(false);
        const latlng: [number, number] = [pos.latitude, pos.longitude];
        if (userMarkerRef.current) {
          userMarkerRef.current.setLatLng(latlng);
        } else {
          userMarkerRef.current = L.circleMarker(latlng, {
            radius: 8,
            color: '#2B2118',
            weight: 2,
            fillColor: '#C96A4B',
            fillOpacity: 1,
          }).addTo(map);
        }
        map.flyTo(latlng, 15, { duration: 0.6 });
      },
      onError: (formattedMessage) => {
        setLocating(false);
        onNotify(formattedMessage, 5000);
      },
    });
  };

  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* Full-screen interactive Leaflet canvas */}
      <div
        ref={containerRef}
        data-testid="squad-map-canvas"
        className="warm-vintage-map h-full w-full z-0"
      />

      {/* Subtle floating pill shown ONLY when viewing a specific friend's entries */}
      {activeFriend && (
        <button
          type="button"
          onClick={onClearFriendFilter}
          data-testid="active-friend-pill"
          aria-label={`Clear map filter for ${activeFriend.display_name}`}
          className="fixed left-3 top-[66px] z-[700] inline-flex items-center gap-1.5 bg-[#FFF7EF]/96 backdrop-blur-[2px] border border-[#D8CFC2] rounded-full shadow-[0_3px_10px_rgba(43,33,24,0.12)] px-3 py-1.5 font-sans text-[12px] font-semibold tracking-tight text-[#2B2118] hover:bg-[#F5ECE0] transition-colors cursor-pointer"
        >
          <span className="text-[#786756] font-normal">Showing:</span>
          <span className="max-w-[160px] truncate">{activeFriend.display_name}</span>
          <UiSprite name="close" size={10} />
        </button>
      )}

      {/* Empty states: fresh journal welcome card or friend with zero entries */}
      {entries.length === 0 && (
        <div className="pointer-events-none fixed inset-0 z-[650] flex items-center justify-center p-4">
          {allEntriesCount === 0 ? (
            <div className="pointer-events-auto pixel-card max-w-xs p-5 text-center">
              <div className="mx-auto mb-2.5 flex h-12 w-12 items-center justify-center bg-[#F5ECE0] border border-[#D8CFC2] rounded-[2px]">
                <SpriteIcon name="pins/home" size={28} decorative />
              </div>
              <h3 className="font-sans text-sm font-bold tracking-tight text-[#2B2118]">
                Welcome to Squad Maps
              </h3>
              <p className="mt-1.5 font-sans text-[13px] leading-relaxed text-[#5C4B3B]">
                No weekend memories are pinned yet. Drop the very first pin to start
                your shared journal.
              </p>
              <button
                type="button"
                onClick={onCreateFirstEntry}
                className="pixel-btn mt-4 bg-[#C96A4B] hover:bg-[#A64F34] px-4 py-2.5 font-pixel text-[11px] text-[#FFF7EF] cursor-pointer"
              >
                + Pin First Entry
              </button>
            </div>
          ) : (
            <div
              role="status"
              data-testid="empty-filter-pill"
              className="pointer-events-auto flex flex-col sm:flex-row items-center gap-2.5 sm:gap-3 bg-[#FFF7EF]/96 backdrop-blur-[2px] border border-[#D8CFC2] rounded-2xl sm:rounded-full shadow-[0_6px_18px_rgba(43,33,24,0.12)] px-4 py-3 sm:py-2 max-w-[92vw] text-center sm:text-left"
            >
              <span className="inline-flex items-center gap-2 font-sans text-[13px] font-medium tracking-tight text-[#3A2D21]">
                <UiSprite name="map" size={18} />
                <span>
                  {activeFriend
                    ? `No memories yet for ${activeFriend.display_name}.`
                    : 'No memories found.'}
                </span>
              </span>
              <button
                type="button"
                onClick={onClearFriendFilter}
                className="pixel-btn shrink-0 bg-[#C96A4B] hover:bg-[#A64F34] px-3 py-1 font-pixel text-[9px] text-[#FFF7EF] whitespace-nowrap cursor-pointer"
              >
                Show all pins
              </button>
            </div>
          )}
        </div>
      )}

      {/* Floating bottom-right Timeline + Locate Me controls */}
      <div
        className={`fixed bottom-[106px] z-[750] flex flex-col items-end gap-2 lg:bottom-[108px] transition-[right] duration-150 ${
          selectedEntryId ? 'right-3 lg:right-[442px]' : 'right-3 lg:right-4'
        }`}
      >
        <button
          type="button"
          onClick={onOpenTimeline}
          data-testid="open-timeline-button"
          aria-label="Open Timeline"
          title="Timeline"
          className="pixel-btn bg-[#FFF7EF] hover:bg-[#F6ECDF] h-11 w-12 sm:h-10 sm:w-auto sm:px-3 inline-flex items-center justify-center gap-1.5 text-[#2B2118] cursor-pointer"
        >
          <Clock className="h-[17px] w-[17px] shrink-0" strokeWidth={2.2} aria-hidden="true" />
          <span className="hidden sm:inline font-pixel text-[10px] tracking-[0.04em] whitespace-nowrap">
            TIMELINE
          </span>
        </button>

        <button
          type="button"
          onClick={handleLocateMe}
          disabled={locating}
          aria-busy={locating}
          aria-label={locating ? 'Locating GPS position' : 'Pan map to my GPS location'}
          title={locating ? 'Locating...' : 'Locate me'}
          className="pixel-btn bg-[#FFF7EF] hover:bg-[#F6ECDF] h-12 w-12 flex items-center justify-center cursor-pointer"
        >
          {locating ? (
            <span
              aria-hidden="true"
              className="h-5 w-5 border-2 border-[#2B2118] border-t-[#C96A4B] rounded-full animate-spin"
            />
          ) : (
            <UiSprite name="locate" size={24} />
          )}
        </button>
      </div>
    </div>
  );
};
