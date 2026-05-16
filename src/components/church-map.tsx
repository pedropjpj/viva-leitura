import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Ícones padrão do Leaflet (corrige paths em bundlers)
const churchIcon = L.divIcon({
  className: "",
  html: `<div style="width:32px;height:32px;border-radius:50%;background:#d4af5a;border:2px solid white;box-shadow:0 2px 6px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;font-size:18px">⛪</div>`,
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});
const meIcon = L.divIcon({
  className: "",
  html: `<div style="width:18px;height:18px;border-radius:50%;background:#3b82f6;border:3px solid white;box-shadow:0 0 0 4px rgba(59,130,246,.3)"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

export type ChurchPoint = {
  id: string;
  name: string;
  address?: string | null;
  city?: string | null;
  latitude: number;
  longitude: number;
};

function Recenter({ center }: { center: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView(center, Math.max(map.getZoom(), 13));
  }, [center, map]);
  return null;
}

function ClickPicker({ onPick }: { onPick?: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onPick?.(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export function ChurchMap({
  churches,
  onSelect,
  pickMode = false,
  onPick,
  pickedPoint,
  height = 360,
}: {
  churches: ChurchPoint[];
  onSelect?: (c: ChurchPoint) => void;
  pickMode?: boolean;
  onPick?: (lat: number, lng: number) => void;
  pickedPoint?: { lat: number; lng: number } | null;
  height?: number;
}) {
  const [me, setMe] = useState<[number, number] | null>(null);
  const requested = useRef(false);

  useEffect(() => {
    if (requested.current || typeof navigator === "undefined" || !navigator.geolocation) return;
    requested.current = true;
    navigator.geolocation.getCurrentPosition(
      (pos) => setMe([pos.coords.latitude, pos.coords.longitude]),
      () => {},
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }, []);

  const initial: [number, number] = useMemo(() => {
    if (me) return me;
    if (churches[0]) return [churches[0].latitude, churches[0].longitude];
    return [-14.235, -51.9253]; // Brasil
  }, [me, churches]);

  return (
    <div style={{ height }} className="rounded-2xl overflow-hidden border border-border">
      <MapContainer center={initial} zoom={me ? 13 : 4} style={{ height: "100%", width: "100%" }} scrollWheelZoom>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Recenter center={me} />
        {pickMode && <ClickPicker onPick={onPick} />}
        {me && <Marker position={me} icon={meIcon}><Popup>Você está aqui</Popup></Marker>}
        {churches.map((c) => (
          <Marker
            key={c.id}
            position={[c.latitude, c.longitude]}
            icon={churchIcon}
            eventHandlers={{ click: () => onSelect?.(c) }}
          >
            <Popup>
              <div className="text-sm">
                <div className="font-semibold">{c.name}</div>
                {c.address && <div className="text-xs opacity-70">{c.address}</div>}
                {onSelect && (
                  <button onClick={() => onSelect(c)} className="mt-2 text-xs font-semibold text-blue-600 underline">
                    Definir como minha igreja
                  </button>
                )}
              </div>
            </Popup>
          </Marker>
        ))}
        {pickedPoint && (
          <Marker position={[pickedPoint.lat, pickedPoint.lng]} icon={churchIcon}>
            <Popup>Nova igreja aqui</Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
}
