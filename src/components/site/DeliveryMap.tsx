import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, Marker } from "leaflet";
import "leaflet/dist/leaflet.css";
import { coordinatesSchema, type Coordinates } from "@/lib/delivery-location";

export function DeliveryMap({ location, onSelect }: { location: Coordinates | null; onSelect: (pin: Coordinates) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;
  const initialRef = useRef(location);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    void import("leaflet").then((L) => {
      if (!active || !container.current) return;
      const initial = initialRef.current;
      const map = L.map(container.current, { scrollWheelZoom: true, zoomSnap: 0.5, wheelPxPerZoomLevel: 120 }).setView(initial ? [initial.lat, initial.lng] : [28.1, 84.1], initial ? 16 : 7);
      mapRef.current = map;
      const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>', referrerPolicy: "strict-origin-when-cross-origin" }).addTo(map);
      tiles.on("tileerror", () => { if (active) setError("Some map tiles could not load. Retry later or use location search; complete your manual address."); });
      const icon = L.divIcon({ className: "", html: '<span style="display:block;width:22px;height:22px;background:#e11d48;border:3px solid white;border-radius:50%;box-shadow:0 1px 5px #333"></span>', iconSize: [22, 22], iconAnchor: [11, 11] });
      const marker = L.marker(initial ? [initial.lat, initial.lng] : [28.1, 84.1], { icon, draggable: true, title: "Delivery location pin", keyboard: true });
      markerRef.current = marker;
      if (initial) marker.addTo(map);
      const choose = (lat: number, lng: number) => {
        const parsed = coordinatesSchema.safeParse({ lat, lng });
        if (!parsed.success) { setError("Select a delivery location within Nepal."); return; }
        setError(""); marker.setLatLng([lat, lng]).addTo(map); selectRef.current(parsed.data);
      };
      map.on("click", (e) => choose(e.latlng.lat, e.latlng.lng));
      marker.on("dragend", () => { const p = marker.getLatLng(); choose(p.lat, p.lng); });
    }).catch(() => { if (active) setError("The map could not load. Please reload and try again."); });
    return () => { active = false; mapRef.current?.remove(); mapRef.current = null; markerRef.current = null; };
  }, []);
  useEffect(() => {
    if (location && mapRef.current && markerRef.current) {
      markerRef.current.setLatLng([location.lat, location.lng]).addTo(mapRef.current);
      mapRef.current.setView([location.lat, location.lng], Math.max(mapRef.current.getZoom(), 16));
    }
  }, [location]);
  return <div className="space-y-2">
    <div ref={container} role="region" aria-label="Delivery location map" className="relative z-0 h-80 w-full rounded-lg border border-border" />
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <p className="text-xs text-muted-foreground">Click the map or drag the pin. Zoom with the + / − buttons, scroll wheel or pinch. Search results also let you select a location without clicking the map.</p>
  </div>;
}
