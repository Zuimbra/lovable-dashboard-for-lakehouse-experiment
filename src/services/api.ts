import { config } from "@/config/env";
import type {
  DailySummaryListResponse,
  DailySummaryRecord,
  DataQualityListResponse,
  DataQualityRecord,
  HealthResponse,
  ReadinessResponse,
  RouteGeoJsonResponse,
} from "@/types/lakehouse";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly detail?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const API_BASE_URL = config.apiBaseUrl;

async function apiRequest<T>(
  path: string,
  params?: Record<string, string | undefined>,
  signal?: AbortSignal,
): Promise<T> {
  const url = new URL(path, API_BASE_URL);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v == null || v === "") continue;
      url.searchParams.set(k, v);
    }
  }
  let response: Response;
  try {
    response = await fetch(url.toString(), {
      signal,
      headers: { Accept: "application/json" },
    });
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;
    throw new ApiError(
      "Não foi possível conectar à API.",
      0,
      (err as Error).message,
    );
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      detail?: string;
    } | null;
    const detail = typeof body?.detail === "string" ? body.detail : undefined;
    throw new ApiError(
      detail ?? `Erro HTTP ${response.status}`,
      response.status,
      detail,
    );
  }

  return (await response.json()) as T;
}

export const realApi = {
  getHealth: (signal?: AbortSignal) =>
    apiRequest<HealthResponse>("/health", undefined, signal),

  getReadiness: (signal?: AbortSignal) =>
    apiRequest<ReadinessResponse>("/ready", undefined, signal),

  listDailySummaries: (
    params: { date_from?: string; date_to?: string; device_serial?: string } = {},
    signal?: AbortSignal,
  ) => apiRequest<DailySummaryListResponse>("/api/v1/daily-summary", params, signal),

  getDailySummary: (
    event_date: string,
    device_serial?: string,
    signal?: AbortSignal,
  ) =>
    apiRequest<DailySummaryRecord>(
      `/api/v1/daily-summary/${encodeURIComponent(event_date)}`,
      { device_serial },
      signal,
    ),

  listDataQuality: (
    params: { date_from?: string; date_to?: string } = {},
    signal?: AbortSignal,
  ) => apiRequest<DataQualityListResponse>("/api/v1/data-quality", params, signal),

  getDataQuality: (metric_date: string, signal?: AbortSignal) =>
    apiRequest<DataQualityRecord>(
      `/api/v1/data-quality/${encodeURIComponent(metric_date)}`,
      undefined,
      signal,
    ),

  getRoute: (
    event_date: string,
    device_serial?: string,
    signal?: AbortSignal,
  ) =>
    apiRequest<RouteGeoJsonResponse>(
      `/api/v1/routes/${encodeURIComponent(event_date)}`,
      { device_serial },
      signal,
    ),
};

export type LakehouseApi = typeof realApi;
