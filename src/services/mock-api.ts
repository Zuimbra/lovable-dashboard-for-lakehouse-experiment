import { ApiError } from "./api";
import type {
  DailySummaryListResponse,
  DailySummaryRecord,
  DataQualityListResponse,
  DataQualityRecord,
  HealthResponse,
  ReadinessResponse,
  RouteGeoJsonResponse,
} from "@/types/lakehouse";

// Dados mockados coerentes com os exemplos do prompt.
// Um único dispositivo, duas datas. Nada de frota inventada.

const DEVICE = "202527000021P";

const DAILY_SUMMARIES: DailySummaryRecord[] = [
  {
    event_date: "2026-07-01",
    device_serial: DEVICE,
    first_event_at: "2026-07-01T03:26:28",
    last_event_at: "2026-07-01T17:32:49",
    message_count: 138,
    distinct_message_type_count: 1,
    valid_position_count: 138,
    invalid_position_count: 0,
    low_gps_precision_count: 2,
    valid_position_percentage: 100,
    moving_event_count: 85,
    stopped_event_count: 53,
    average_speed: 26.232,
    average_speed_while_moving: 42.588,
    maximum_speed: 74,
    average_hdop: 1.344,
    minimum_hdop: 0.69,
    maximum_hdop: 5.45,
    minimum_battery_voltage: null,
    maximum_battery_voltage: null,
    average_battery_voltage: null,
    minimum_internal_battery: null,
    maximum_internal_battery: null,
    average_internal_battery: null,
    first_odometer_total: 2305693,
    last_odometer_total: 2339994,
    odometer_delta_raw: 34301,
    has_odometer_regression: false,
    first_valid_position_at: "2026-07-01T03:26:28",
    last_valid_position_at: "2026-07-01T17:32:49",
    first_latitude: -3.648726,
    first_longitude: -38.697811,
    last_latitude: -3.771783,
    last_longitude: -38.482895,
  },
  {
    event_date: "2026-06-30",
    device_serial: DEVICE,
    first_event_at: "2026-06-30T05:11:03",
    last_event_at: "2026-06-30T19:04:21",
    message_count: 121,
    distinct_message_type_count: 1,
    valid_position_count: 118,
    invalid_position_count: 3,
    low_gps_precision_count: 5,
    valid_position_percentage: 97.52,
    moving_event_count: 74,
    stopped_event_count: 47,
    average_speed: 23.11,
    average_speed_while_moving: 38.42,
    maximum_speed: 68,
    average_hdop: 1.51,
    minimum_hdop: 0.72,
    maximum_hdop: 6.1,
    minimum_battery_voltage: null,
    maximum_battery_voltage: null,
    average_battery_voltage: null,
    minimum_internal_battery: null,
    maximum_internal_battery: null,
    average_internal_battery: null,
    first_odometer_total: 2271200,
    last_odometer_total: 2305693,
    odometer_delta_raw: 34493,
    has_odometer_regression: false,
    first_valid_position_at: "2026-06-30T05:11:03",
    last_valid_position_at: "2026-06-30T19:04:21",
    first_latitude: -3.7412,
    first_longitude: -38.5312,
    last_latitude: -3.648726,
    last_longitude: -38.697811,
  },
];

const DATA_QUALITY: DataQualityRecord[] = [
  {
    metric_date: "2026-07-01",
    telemetry_event_count: 138,
    identity_event_count: 15,
    accepted_event_count: 153,
    rejected_event_count: 3,
    total_event_count: 156,
    rejection_percentage: 1.9231,
    missing_message_type_count: 2,
    invalid_message_type_count: 1,
    invalid_timestamp_count: 0,
    missing_device_serial_count: 0,
    unknown_rejection_count: 0,
  },
  {
    metric_date: "2026-06-30",
    telemetry_event_count: 121,
    identity_event_count: 12,
    accepted_event_count: 133,
    rejected_event_count: 5,
    total_event_count: 138,
    rejection_percentage: 3.6232,
    missing_message_type_count: 1,
    invalid_message_type_count: 2,
    invalid_timestamp_count: 1,
    missing_device_serial_count: 0,
    unknown_rejection_count: 1,
  },
];

// Rota mockada — série curta de pontos GPS entre origem e destino.
function buildRoute(event_date: string): RouteGeoJsonResponse {
  const summary = DAILY_SUMMARIES.find((d) => d.event_date === event_date);
  if (!summary) {
    throw new ApiError("Nenhum dado encontrado para esta data.", 404);
  }
  const start: [number, number] = [
    summary.first_longitude!,
    summary.first_latitude!,
  ];
  const end: [number, number] = [
    summary.last_longitude!,
    summary.last_latitude!,
  ];
  const N = 40;
  const coords: [number, number][] = Array.from({ length: N }, (_, i) => {
    const t = i / (N - 1);
    const jitter = Math.sin(i * 0.7) * 0.004;
    return [
      start[0] + (end[0] - start[0]) * t + jitter,
      start[1] + (end[1] - start[1]) * t + jitter * 0.5,
    ];
  });
  return {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: {
          device_serial: summary.device_serial,
          event_date: summary.event_date,
          point_count: summary.message_count,
          start_at: summary.first_event_at,
          end_at: summary.last_event_at,
          maximum_speed: summary.maximum_speed,
        },
        geometry: { type: "LineString", coordinates: coords },
      },
      {
        type: "Feature",
        properties: {
          role: "start",
          device_serial: summary.device_serial,
          event_timestamp: summary.first_event_at,
        },
        geometry: { type: "Point", coordinates: start },
      },
      {
        type: "Feature",
        properties: {
          role: "end",
          device_serial: summary.device_serial,
          event_timestamp: summary.last_event_at,
        },
        geometry: { type: "Point", coordinates: end },
      },
    ],
  };
}

const delay = <T,>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), 150));

export const mockApi = {
  getHealth: () => delay<HealthResponse>({ status: "ok" }),

  getReadiness: () =>
    delay<ReadinessResponse>({
      status: "ready",
      gold_directory: "(mock) /demo/lakehouse/03_gold",
      tables: {
        data_quality_summary: { ready: true, delta_version: 0, active_file_count: 1 },
        device_daily_summary: { ready: true, delta_version: 0, active_file_count: 1 },
        device_last_position: { ready: true, delta_version: 0, active_file_count: 1 },
        device_route_points: { ready: true, delta_version: 0, active_file_count: 1 },
        dim_device: { ready: true, delta_version: 0, active_file_count: 1 },
      },
    }),

  listDailySummaries: (params: {
    date_from?: string;
    date_to?: string;
    device_serial?: string;
  } = {}) => {
    const items = DAILY_SUMMARIES.filter((d) => {
      if (params.date_from && d.event_date < params.date_from) return false;
      if (params.date_to && d.event_date > params.date_to) return false;
      if (params.device_serial && d.device_serial !== params.device_serial)
        return false;
      return true;
    });
    return delay<DailySummaryListResponse>({ count: items.length, items });
  },

  getDailySummary: (event_date: string, device_serial?: string) => {
    const matches = DAILY_SUMMARIES.filter((d) => d.event_date === event_date);
    if (matches.length === 0) {
      return Promise.reject(
        new ApiError("Nenhum dado encontrado para esta data.", 404),
      );
    }
    if (matches.length > 1 && !device_serial) {
      return Promise.reject(
        new ApiError("Selecione um dispositivo para continuar.", 409),
      );
    }
    const chosen = device_serial
      ? matches.find((m) => m.device_serial === device_serial)
      : matches[0];
    if (!chosen) {
      return Promise.reject(
        new ApiError("Nenhum dado encontrado para esta data.", 404),
      );
    }
    return delay<DailySummaryRecord>(chosen);
  },

  listDataQuality: (params: { date_from?: string; date_to?: string } = {}) => {
    const items = DATA_QUALITY.filter((d) => {
      if (params.date_from && d.metric_date < params.date_from) return false;
      if (params.date_to && d.metric_date > params.date_to) return false;
      return true;
    });
    return delay<DataQualityListResponse>({ count: items.length, items });
  },

  getDataQuality: (metric_date: string) => {
    const found = DATA_QUALITY.find((d) => d.metric_date === metric_date);
    if (!found) {
      return Promise.reject(
        new ApiError("Nenhum dado encontrado para esta data.", 404),
      );
    }
    return delay<DataQualityRecord>(found);
  },

  getRoute: (event_date: string, _device_serial?: string) => {
    try {
      return delay<RouteGeoJsonResponse>(buildRoute(event_date));
    } catch (err) {
      return Promise.reject(err);
    }
  },
};
