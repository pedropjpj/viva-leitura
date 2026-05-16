import { useEffect, useRef, useState } from "react";
import maplibregl, { Map as MLMap, Marker as MLMarker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

export type ChurchPoint = {
  id: string;
  name: string;
  address?: string | null;
  city?: string | null;
  latitude: number;
  longitude: number;
};

/**
 * Mapa em perspectiva 3D (pitch + bearing) usando tiles raster do OSM
 * via MapLibre GL — sem necessidade de chave de API.
 */
export function ChurchMap3D({
  churches,
  onSelect,
  pickMode = false,
  onPick,
  pickedPoint,
  height = 380,
}: {
  churches: ChurchPoint[];
  onSelect?: (c: ChurchPoint) => void;
  pickMode?: boolean;
  onPick?: (lat: number, lng: number) => void;
  pickedPoint?: { lat: number; lng: number } | null;
  height?: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const markersRef = useRef<MLMarker[]>([]);
  const pickMarkerRef = useRef<MLMarker | null>(null);
  const meMarkerRef = useRef<MLMarker | null>(null);
  const [ready, setReady] = useState(false);

  // init
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: {
        version: 8,
        sources: {
          osm: {
            type: "raster",
            tiles: ["https://a.tile.openstreetmap.org/{z}/{x}/{y}.png", "https://b.tile.openstreetmap.org/{z}/{x}/{y}.png", "https://c.tile.openstreetmap.org/{z}/{x}/{y}.png"],
            tileSize: 256,
            attribution: "© OpenStreetMap",
          },
        },
        layers: [{ id: "osm", type: "raster", source: "osm" }],
      },
      center: [-51.9253, -14.235],
      zoom: 3.5,
      pitch: 55,
      bearing: -17,
    });
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
    map.addControl(new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, trackUserLocation: false }), "top-right");
    map.on("load", () => setReady(true));
    map.on("click", (e) => {
      if (pickMode) onPick?.(e.lngLat.lat, e.lngLat.lng);
    });
    mapRef.current = map;

    // tenta centralizar no usuário
    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          map.flyTo({ center: [longitude, latitude], zoom: 14, pitch: 60, bearing: -20, duration: 1500 });
          const el = document.createElement("div");
          el.style.cssText = "width:18px;height:18px;border-radius:50%;background:#3b82f6;border:3px solid white;box-shadow:0 0 0 4px rgba(59,130,246,.3)";
          meMarkerRef.current = new maplibregl.Marker({ element: el }).setLngLat([longitude, latitude]).addTo(map);
        },
        () => {},
        { timeout: 8000 },
      );
    }

    return () => { map.remove(); mapRef.current = null; };
  }, [pickMode, onPick]);

  // pinos das igrejas
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    churches.forEach((c) => {
      const el = document.createElement("div");
      el.style.cssText = "width:34px;height:34px;border-radius:50%;background:#d4af5a;border:2px solid white;box-shadow:0 4px 10px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;font-size:18px;cursor:pointer;transform:translateY(-4px)";
      el.textContent = "⛪";
      el.addEventListener("click", (e) => { e.stopPropagation(); onSelect?.(c); });

      const popup = new maplibregl.Popup({ offset: 18, closeButton: false }).setHTML(
        `<div style="font-family:inherit"><div style="font-weight:600">${escapeHtml(c.name)}</div>${c.address ? `<div style="font-size:11px;opacity:.7">${escapeHtml(c.address)}</div>` : ""}</div>`,
      );

      const m = new maplibregl.Marker({ element: el, anchor: "bottom" }).setLngLat([c.longitude, c.latitude]).setPopup(popup).addTo(map);
      markersRef.current.push(m);
    });
  }, [churches, ready, onSelect]);

  // marcador "novo local"
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    if (pickMarkerRef.current) { pickMarkerRef.current.remove(); pickMarkerRef.current = null; }
    if (pickedPoint) {
      const el = document.createElement("div");
      el.style.cssText = "width:32px;height:32px;border-radius:50%;background:#ef4444;border:2px solid white;box-shadow:0 4px 10px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;color:white;font-size:18px";
      el.textContent = "📍";
      pickMarkerRef.current = new maplibregl.Marker({ element: el, anchor: "bottom" }).setLngLat([pickedPoint.lng, pickedPoint.lat]).addTo(map);
    }
  }, [pickedPoint, ready]);

  return <div ref={containerRef} style={{ height }} className="rounded-2xl overflow-hidden border border-border" />;
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}
