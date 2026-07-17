export const config = {
  apiBaseUrl:
    (import.meta.env.VITE_API_BASE_URL as string | undefined) ??
    "http://127.0.0.1:8000",
  useMockData:
    (import.meta.env.VITE_USE_MOCK_DATA as string | undefined) === "true",
  // Unidade da API para velocidade não é formalmente documentada.
  // Deixe configurável e não faça conversões.
  speedUnitLabel: "",
} as const;
