import { useEffect, useMemo } from "react";
import L from "leaflet";
import { MapContainer, GeoJSON, TileLayer, useMap, Marker, Popup } from "react-leaflet";
import type { RouteGeoJsonResponse } from "@/types/lakehouse";

delete (L.Icon.Default.prototype as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

function FitBounds({ bounds }: { bounds: L.LatLngBoundsExpression | null }) {
  const map = useMap();
  useEffect(() => {
    if (bounds) map.fitBounds(bounds, { padding: [30, 30], maxZoom: 15 });
  }, [bounds, map]);
  return null;
}

export interface RouteMapProps {
  route: RouteGeoJsonResponse;
}

export default function RouteMap({ route }: RouteMapProps) {
  const { lineFeatures, points, bounds } = useMemo(() => {
    const lines = route.features.filter(
      (f) => f.geometry.type === "LineString",
    );
    const pts = route.features.filter((f) => f.geometry.type === "Point");
    const coords: [number, number][] = [];
    for (const f of lines) {
      if (f.geometry.type === "LineString") {
        for (const [lng, lat] of f.geometry.coordinates) coords.push([lat, lng]);
      }
    }
    for (const f of pts) {
      if (f.geometry.type === "Point") {
        const [lng, lat] = f.geometry.coordinates;
        coords.push([lat, lng]);
      }
    }
    const b: L.LatLngBoundsExpression | null = coords.length
      ? (coords as L.LatLngBoundsExpression)
      : null;
    return { lineFeatures: lines, points: pts, bounds: b };
  }, [route]);

  const center: [number, number] = bounds
    ? ((bounds as [number, number][])[0])
    : [-3.7319, -38.5267];

  return (
    <MapContainer
      center={center}
      zoom={11}
      className="h-full w-full rounded-md"
      scrollWheelZoom
    >
      <TileLayer
        attribution='&copy; OpenStreetMap contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitBounds bounds={bounds} />
      {lineFeatures.map((f, i) => (
        <GeoJSON
          key={`line-${i}`}
          data={f as GeoJSON.Feature}
          style={{ color: "#3b82f6", weight: 4, opacity: 0.85 }}
        />
      ))}
      {points.map((f, i) => {
        if (f.geometry.type !== "Point") return null;
        const [lng, lat] = f.geometry.coordinates;
        const role = (f.properties?.role as string | undefined) ?? "point";
        return (
          <Marker key={`p-${i}`} position={[lat, lng]}>
            <Popup>
              <div className="text-xs">
                <div className="font-semibold capitalize">{role}</div>
                <div>
                  {lat.toFixed(5)}, {lng.toFixed(5)}
                </div>
              </div>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}
