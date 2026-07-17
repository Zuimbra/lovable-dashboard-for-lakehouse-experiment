// Tipos TypeScript espelhando a API FastAPI do Local Lakehouse (v0.5.0).
// Fonte: especificação do MVP + Swagger em /docs.

export interface HealthResponse {
  status: string;
}

export interface ReadinessTable {
  ready: boolean;
  delta_version: number | null;
  active_file_count: number;
}

export interface ReadinessResponse {
  status: string;
  gold_directory?: string;
  tables: Record<string, ReadinessTable>;
}

export interface DataQualityRecord {
  metric_date: string;
  telemetry_event_count: number;
  identity_event_count: number;
  accepted_event_count: number;
  rejected_event_count: number;
  total_event_count: number;
  rejection_percentage: number;
  missing_message_type_count: number;
  invalid_message_type_count: number;
  invalid_timestamp_count: number;
  missing_device_serial_count: number;
  unknown_rejection_count: number;
}

export interface DataQualityListResponse {
  count: number;
  items: DataQualityRecord[];
}

export interface DailySummaryRecord {
  event_date: string;
  device_serial: string;
  first_event_at: string;
  last_event_at: string;
  message_count: number;
  distinct_message_type_count: number;
  valid_position_count: number;
  invalid_position_count: number;
  low_gps_precision_count: number;
  valid_position_percentage: number | null;
  moving_event_count: number;
  stopped_event_count: number;
  average_speed: number | null;
  average_speed_while_moving: number | null;
  maximum_speed: number | null;
  average_hdop: number | null;
  minimum_hdop: number | null;
  maximum_hdop: number | null;
  minimum_battery_voltage: number | null;
  maximum_battery_voltage: number | null;
  average_battery_voltage: number | null;
  minimum_internal_battery: number | null;
  maximum_internal_battery: number | null;
  average_internal_battery: number | null;
  first_odometer_total: number | null;
  last_odometer_total: number | null;
  odometer_delta_raw: number | null;
  has_odometer_regression: boolean;
  first_valid_position_at: string | null;
  last_valid_position_at: string | null;
  first_latitude: number | null;
  first_longitude: number | null;
  last_latitude: number | null;
  last_longitude: number | null;
}

export interface DailySummaryListResponse {
  count: number;
  items: DailySummaryRecord[];
}

export interface GeoJsonLineStringGeometry {
  type: "LineString";
  coordinates: [number, number][];
}

export interface GeoJsonPointGeometry {
  type: "Point";
  coordinates: [number, number];
}

export interface GeoJsonLineStringFeature {
  type: "Feature";
  properties: {
    device_serial?: string;
    event_date?: string;
    point_count?: number;
    start_at?: string;
    end_at?: string;
    maximum_speed?: number | null;
    [key: string]: unknown;
  };
  geometry: GeoJsonLineStringGeometry;
}

export interface GeoJsonPointFeature {
  type: "Feature";
  properties: {
    role?: "start" | "end";
    device_serial?: string;
    event_timestamp?: string;
    [key: string]: unknown;
  };
  geometry: GeoJsonPointGeometry;
}

export interface RouteGeoJsonResponse {
  type: "FeatureCollection";
  features: Array<GeoJsonLineStringFeature | GeoJsonPointFeature>;
}
