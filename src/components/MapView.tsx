import L from 'leaflet';
import React, { useEffect, useRef, useState } from 'react';
import { getCategorySprite } from '../sprites/manifest';
import type { EntryCategory, JournalEntry, PublicProfile } from '../types';
import { ENTRY_CATEGORIES } from '../types';
import { buildSpriteMarkerImgHtml, SpriteIcon } from './SpriteIcon';

interface MapViewProps {
  entries: JournalEntry[];
  allEntriesCount: number;
  selectedEntryId: string | null;
  categoryFilter: 'All' | EntryCategory;
  activeFriend: PublicProfile | null;
  focusCoords?: { lat: number; lng: number; key: number } | null;
  onSelectEntry: (entry: JournalEntry) => void;
  onChangeCategory: (category: 'All' | EntryCategory) => void;
  onClearFriendFilter: () => void;
  onResetFilters: () => void;
  onShareLink: () => void;
  onCreateFirstEntry: () => void;
}

const DEFAULT_CENTER: [number, number] = [45.519, -122.679];
const DEFAULT_ZOOM = 13;

export const MapView: React.FC<MapViewProps> = ({
  entries,
  allEntriesCount,
  selectedEntryId,
  categoryFilter,
  activeFriend,
  focusCoords,
  onSelectEntry,
  onChangeCategory,
  onClearFriendFilter,
  onResetFilters,
  onShareLink,
  onCreateFirstEntry,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const userMarkerRef = useRef<L.CircleMarker | null>(null);
  const didInitialFitRef = useRef(false);
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      zoomControl: false,
      attributionControl: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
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

    entries.forEach((entry) => {
      const spriteName = getCategorySprite(entry.category);
      const isSelected = entry.id === selectedEntryId;
      const escapedPlace = entry.place_name
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

      const icon = L.divIcon({
        className: 'squad-marker-icon',
        html: `
          <button
            type="button"
            class="squad-pin-wrap ${isSelected ? 'is-selected' : ''}"
            aria-label="Open memory at ${escapedPlace} (${entry.category})"
            data-entry-id="${entry.id}"
          >
            <span class="squad-pin-label">${escapedPlace}</span>
            <span class="squad-pin-badge">${buildSpriteMarkerImgHtml(spriteName, 26)}</span>
            <span class="squad-pin-tail"></span>
          </button>
        `,
        iconSize: [44, 50],
        iconAnchor: [22, 49],
      });

      const marker = L.marker([entry.lat, entry.lng], {
        icon,
        keyboard: true,
        title: entry.place_name,
        zIndexOffset: isSelected ? 600 : 0,
      });

      marker.on('click', () => onSelectEntry(entry));
      marker.addTo(layer);
    });

    if (entries.length > 0 && !didInitialFitRef.current) {
      didInitialFitRef.current = true;
      const bounds = L.latLngBounds(entries.map((e) => [e.lat, e.lng] as [number, number]));
      map.fitBounds(bounds, { padding: [72, 72], maxZoom: 14 });
    }
  }, [entries, selectedEntryId, onSelectEntry]);

  // Gently pan when an entry is selected or friend filter changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusCoords) return;
    map.flyTo([focusCoords.lat, focusCoords.lng], Math.max(map.getZoom(), 14), {
      duration: 0.45,
    });
  }, [focusCoords]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !activeFriend || entries.length === 0) return;
    const bounds = L.latLngBounds(entries.map((e) => [e.lat, e.lng] as [number, number]));
    map.fitBounds(bounds, { padding: [80, 80], maxZoom: 14 });
  }, [activeFriend, entries]);

  const handleLocateMe = () => {
    const map = mapRef.current;
    if (!map) return;
    setGpsError(null);

    if (!navigator.geolocation) {
      setGpsError('Location is not supported in this browser.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const latlng: [number, number] = [pos.coords.latitude, pos.coords.longitude];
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
      () => {
        setLocating(false);
        setGpsError('Could not access GPS. Allow location permission or pan the map.');
        window.setTimeout(() => setGpsError(null), 4000);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* Full-screen interactive Leaflet canvas */}
      <div
        ref={containerRef}
        data-testid="squad-map-canvas"
        className="warm-vintage-map h-full w-full z-0"
      />

      {/* Minimal floating filter strip directly below top bar */}
      <div
        className={`pointer-events-none fixed left-0 top-[62px] z-[700] px-3 sm:px-4 transition-[right] duration-150 ${
          selectedEntryId ? 'right-0 lg:right-[442px]' : 'right-0'
        }`}
      >
        <div
          className={`mx-auto flex items-center justify-between gap-2 ${
            selectedEntryId ? 'max-w-full' : 'max-w-6xl'
          }`}
        >
          <div className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1 pr-2">
            {activeFriend && (
              <button
                type="button"
                onClick={onClearFriendFilter}
                aria-label={`Clear filter for ${activeFriend.display_name}`}
                className="pixel-btn inline-flex items-center gap-1.5 bg-[#D9A441] px-2.5 py-1.5 text-[11px] font-bold text-[#2B2118] whitespace-nowrap shrink-0 min-h-[36px] cursor-pointer"
              >
                <span>{activeFriend.display_name}</span>
                <SpriteIcon name="ui/close" size={12} decorative />
              </button>
            )}
            <button
              type="button"
              onClick={() => onChangeCategory('All')}
              className={`pixel-btn px-3 py-1.5 font-pixel text-[10px] whitespace-nowrap shrink-0 min-h-[36px] cursor-pointer ${
                categoryFilter === 'All'
                  ? 'bg-[#2B2118] text-[#FFF7EF]'
                  : 'bg-[#FFF7EF] text-[#2B2118]'
              }`}
            >
              All ({allEntriesCount})
            </button>
            {ENTRY_CATEGORIES.map((category) => {
              const active = categoryFilter === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => onChangeCategory(category)}
                  className={`pixel-btn inline-flex items-center gap-1.5 px-2.5 py-1.5 font-pixel text-[10px] whitespace-nowrap shrink-0 min-h-[36px] cursor-pointer ${
                    active ? 'bg-[#C96A4B] text-[#FFF7EF]' : 'bg-[#FFF7EF] text-[#2B2118]'
                  }`}
                >
                  <SpriteIcon name={getCategorySprite(category)} size={14} decorative />
                  <span>{category}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onShareLink}
            aria-label="Share map link"
            className="pointer-events-auto pixel-btn bg-[#FFF7EF] px-2.5 py-1.5 inline-flex items-center gap-1.5 font-pixel text-[10px] text-[#2B2118] whitespace-nowrap shrink-0 min-h-[36px] cursor-pointer"
          >
            <SpriteIcon name="ui/share" size={14} decorative />
            <span className="hidden sm:inline">Share Link</span>
          </button>
        </div>
      </div>

      {/* Empty states: distinguish fresh journal vs active filter returning 0 matches */}
      {entries.length === 0 && (
        <div className="pointer-events-none fixed inset-0 z-[650] flex items-center justify-center p-4">
          <div className="pointer-events-auto pixel-card max-w-xs p-5 text-center">
            <div className="mx-auto mb-2.5 flex h-12 w-12 items-center justify-center bg-[#F6ECDF] border-2 border-[#2B2118] shadow-[2px_2px_0_#2B2118]">
              <SpriteIcon
                name={allEntriesCount === 0 ? 'pins/home' : 'ui/map'}
                size={28}
                decorative
              />
            </div>
            {allEntriesCount === 0 ? (
              <>
                <h3 className="font-pixel text-xs text-[#2B2118]">
                  Welcome to Squad Maps
                </h3>
                <p className="mt-2 font-journal text-[14px] leading-relaxed text-[#5C4B3B]">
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
              </>
            ) : (
              <>
                <h3 className="font-pixel text-xs text-[#2B2118]">No pins here yet</h3>
                <p className="mt-1.5 text-sm text-[#5C4B3B]">
                  Try clearing your active filter to see every squad memory on the map.
                </p>
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="pixel-btn mt-4 bg-[#C96A4B] px-4 py-2 font-pixel text-[11px] text-[#FFF7EF] cursor-pointer"
                >
                  Show All Pins
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Floating bottom-right quick GPS button */}
      <div
        className={`fixed bottom-[106px] z-[750] flex flex-col items-end gap-2 lg:bottom-[108px] transition-[right] duration-150 ${
          selectedEntryId ? 'right-3 lg:right-[442px]' : 'right-3 lg:right-4'
        }`}
      >
        {gpsError && (
          <div className="pixel-card-sm bg-[#FFF7EF] px-3 py-1.5 text-xs text-[#A64F34] max-w-[220px]">
            {gpsError}
          </div>
        )}
        <button
          type="button"
          onClick={handleLocateMe}
          disabled={locating}
          aria-label="Pan map to my GPS location"
          className="pixel-btn bg-[#FFF7EF] hover:bg-[#F6ECDF] h-12 w-12 flex items-center justify-center cursor-pointer"
        >
          <SpriteIcon name="ui/gps" size={24} decorative />
        </button>
      </div>
    </div>
  );
};
