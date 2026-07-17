import { config } from "@/config/env";
import { realApi, type LakehouseApi } from "./api";
import { mockApi } from "./mock-api";

// Adapter único — os componentes importam sempre `api` daqui.
export const api: LakehouseApi = config.useMockData
  ? (mockApi as unknown as LakehouseApi)
  : realApi;

export const isMockMode = config.useMockData;
