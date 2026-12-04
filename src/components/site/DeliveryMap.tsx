/// <reference types="google.maps" />
import { useEffect, useRef, useState } from "react";
import { Loader2, MapPin } from "lucide-react";
import type { DeliveryLocation } from "@/lib/delivery-location";

declare global { interface Window { google?: typeof google; multimartDeliveryMapReady?: () => void } }
let mapsPromise: Promise<void> | undefined;

function loadMaps() {
  if (window.google?.maps?.Map) return Promise.resolve();
  if (mapsPromise) return mapsPromise;
  mapsPromise = new Promise<void>((resolve, reject) => {
    const key = import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY"];
    const channel = import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_TRACKING_ID"];
    if (!key || !channel) { reject(new Error("The delivery map is not configured.")); return; }
    const script = document.createElement("script");
    const timer = window.setTimeout(() => { script.remove(); mapsPromise = undefined; reject(new Error("The delivery map could not load. Please reload and try again.")); }, 20000);
    window.multimartDeliveryMapReady = () => { window.clearTimeout(timer); resolve(); };
    script.onerror = () => { window.clearTimeout(timer); script.remove(); mapsPromise = undefined; reject(new Error("The delivery map could not load. Please reload and try again.")); };
    const params = new URLSearchParams({ key, channel, loading: "async", callback: "multimartDeliveryMapReady", region: "NP", language: "en" });
    script.src = `https://maps.googleapis.com/maps/api/js?${params}`;
    script.async = true;
    document.head.appendChild(script);
  });
  return mapsPromise;
}

export function DeliveryMap({ location, onReady }: { location: DeliveryLocation; onReady: (ready: boolean) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    let marker: google.maps.Marker | undefined;
    let map: google.maps.Map | undefined;
    const tileTimer = window.setTimeout(() => { if (active) { setLoading(false); setError("The delivery map could not load. Please reload and try again."); onReady(false); } }, 25000);
    onReady(false); setLoading(true); setError("");
    void loadMaps().then(() => {
      if (!active || !container.current) return;
      const position = { lat: location.lat, lng: location.lng };
      map = new google.maps.Map(container.current, { center: position, zoom: 17, clickableIcons: false, mapTypeControl: false, streetViewControl: false, fullscreenControl: true, gestureHandling: "cooperative" });
      marker = new google.maps.Marker({ map, position, title: "Delivery location" });
      google.maps.event.addListenerOnce(map, "tilesloaded", () => { window.clearTimeout(tileTimer); if (active) { setError(""); setLoading(false); onReady(true); } });
    }).catch((reason: unknown) => { if (active) { setLoading(false); setError(reason instanceof Error ? reason.message : "The delivery map could not load."); } });
    return () => { active = false; window.clearTimeout(tileTimer); marker?.setMap(null); if (map) google.maps.event.clearInstanceListeners(map); };
  }, [location.lat, location.lng, onReady]);

  return (
    <div className="relative h-72 overflow-hidden rounded-lg border border-border bg-secondary sm:h-80">
      <div ref={container} className="h-full w-full" aria-label="Delivery location map" />
      {(loading || error) && <div role={error ? "alert" : "status"} className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-secondary px-5 text-center text-sm">
        {loading ? <Loader2 className="h-6 w-6 animate-spin text-primary" /> : <MapPin className="h-6 w-6 text-destructive" />}
        <p>{error || "Loading delivery map…"}</p>
      </div>}
    </div>
  );
}