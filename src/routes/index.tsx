import { lazy, Suspense, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueries } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  Gauge,
  MapPinned,
  RefreshCw,
  ShieldAlert,
  Timer,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { KpiCard } from "@/components/common/KpiCard";
import { EmptyState, ErrorState } from "@/components/common/States";
import { WidgetBoundary } from "@/components/common/WidgetBoundary";
import { ClientOnly } from "@/components/common/ClientOnly";
import { api } from "@/services/data-source";
import { ApiError } from "@/services/api";
import type {
  DailySummaryRecord,
  DataQualityRecord,
} from "@/types/lakehouse";
import {
  fmtDate,
  fmtDateTime,
  fmtDecimal,
  fmtNumber,
  fmtPercent,
  orDash,
  todayISO,
} from "@/utils/format";

const RouteMap = lazy(() => import("@/components/maps/RouteMap"));

const REJECTION_ALERT = 5;

export const Route = createFileRoute("/")({
  component: DashboardPage,
});

function DashboardPage() {
  const [dateFrom, setDateFrom] = useState(() => todayISO(-13));
  const [dateTo, setDateTo] = useState(() => todayISO(0));
  const [selectedDate, setSelectedDate] = useState(() => todayISO(-1));
  const [deviceSerial, setDeviceSerial] = useState("");

  const readinessQ = useQuery({
    queryKey: ["readiness"],
    queryFn: ({ signal }) => api.getReadiness(signal),
    refetchInterval: 60_000,
  });

  const qualityQ = useQuery({
    queryKey: ["data-quality", dateFrom, dateTo],
    queryFn: ({ signal }) =>
      api.listDataQuality({ date_from: dateFrom, date_to: dateTo }, signal),
  });

  const dailyListQ = useQuery({
    queryKey: ["daily-summary", dateFrom, dateTo, deviceSerial],
    queryFn: ({ signal }) =>
      api.listDailySummaries(
        {
          date_from: dateFrom,
          date_to: dateTo,
          device_serial: deviceSerial || undefined,
        },
        signal,
      ),
  });

  const dailyDetailQ = useQuery({
    queryKey: ["daily-summary-detail", selectedDate, deviceSerial],
    queryFn: ({ signal }) =>
      api.getDailySummary(selectedDate, deviceSerial || undefined, signal),
    retry: false,
  });

  const routeQ = useQuery({
    queryKey: ["route", selectedDate, deviceSerial],
    queryFn: ({ signal }) =>
      api.getRoute(selectedDate, deviceSerial || undefined, signal),
    retry: false,
  });

  const totals = useMemo(() => aggregateQuality(qualityQ.data?.items ?? []), [
    qualityQ.data,
  ]);

  const [refetching, setRefetching] = useState(false);
  async function refetchAll() {
    setRefetching(true);
    try {
      await Promise.allSettled([
        readinessQ.refetch(),
        qualityQ.refetch(),
        dailyListQ.refetch(),
        dailyDetailQ.refetch(),
        routeQ.refetch(),
      ]);
    } finally {
      setRefetching(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-4 p-4">
      {/* Filtros */}
      <Card>
        <CardContent className="flex flex-wrap items-end gap-3 p-4">
          <FilterField label="Data inicial (intervalo)">
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="h-8 w-[150px] text-xs"
            />
          </FilterField>
          <FilterField label="Data final (intervalo)">
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="h-8 w-[150px] text-xs"
            />
          </FilterField>
          <FilterField label="Data alvo (rota + resumo)">
            <Input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="h-8 w-[150px] text-xs"
            />
          </FilterField>
          <FilterField label="Device serial (opcional)">
            <Input
              type="text"
              value={deviceSerial}
              onChange={(e) => setDeviceSerial(e.target.value.trim())}
              placeholder="ex.: 202527000021P"
              className="h-8 w-[200px] font-mono text-xs"
            />
          </FilterField>
          <div className="ml-auto flex items-center gap-2">
            <Button
              onClick={refetchAll}
              variant="outline"
              size="sm"
              className="h-8 gap-1"
              disabled={refetching}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refetching ? "animate-spin" : ""}`}
              />
              Atualizar
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* KPIs agregados de qualidade */}
      <section aria-labelledby="kpis-heading" className="space-y-2">
        <h2 id="kpis-heading" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Qualidade agregada · {fmtDate(dateFrom)} – {fmtDate(dateTo)}
        </h2>
        {qualityQ.isLoading ? (
          <KpiSkeleton />
        ) : qualityQ.isError ? (
          <ErrorState
            title="Falha ao carregar qualidade"
            message={(qualityQ.error as Error).message}
            onRetry={() => qualityQ.refetch()}
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
            <KpiCard
              label="Eventos totais"
              value={fmtNumber(totals.total)}
              icon={Activity}
            />
            <KpiCard
              label="Aceitos"
              value={fmtNumber(totals.accepted)}
              tone="success"
              icon={CheckCircle2}
            />
            <KpiCard
              label="Rejeitados"
              value={fmtNumber(totals.rejected)}
              tone={totals.rejected > 0 ? "danger" : "default"}
              icon={ShieldAlert}
            />
            <KpiCard
              label="% rejeição"
              value={fmtPercent(totals.rejectionPct)}
              tone={
                totals.rejectionPct >= REJECTION_ALERT ? "danger" : "success"
              }
              hint={`Limite de alerta: ${REJECTION_ALERT}%`}
              icon={AlertTriangle}
            />
            <KpiCard
              label="Telemetria"
              value={fmtNumber(totals.telemetry)}
              icon={Gauge}
            />
            <KpiCard
              label="Identidade"
              value={fmtNumber(totals.identity)}
              icon={Database}
            />
          </div>
        )}
      </section>

      {/* Mapa da rota + Resumo diário */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <div>
              <CardTitle className="text-sm">
                Rota GPS · {fmtDate(selectedDate)}
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                GET /api/v1/routes/{selectedDate}
                {deviceSerial ? ` · device_serial=${deviceSerial}` : ""}
              </p>
            </div>
            <MapPinned className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="p-0">
            <div className="h-[420px] w-full overflow-hidden rounded-b-md">
              <WidgetBoundary fallbackTitle="Mapa indisponível">
                {routeQ.isLoading ? (
                  <Skeleton className="h-full w-full" />
                ) : routeQ.isError ? (
                  <div className="p-4">
                    <ApiErrorPanel
                      error={routeQ.error}
                      onRetry={() => routeQ.refetch()}
                    />
                  </div>
                ) : routeQ.data && routeQ.data.features.length > 0 ? (
                  <ClientOnly
                    fallback={<Skeleton className="h-full w-full" />}
                  >
                    <Suspense fallback={<Skeleton className="h-full w-full" />}>
                      <RouteMap route={routeQ.data} />
                    </Suspense>
                  </ClientOnly>
                ) : (
                  <div className="p-4">
                    <EmptyState
                      title="Sem pontos GPS para esta data"
                      message="A resposta veio vazia. Verifique se a data possui dados na camada Gold."
                    />
                  </div>
                )}
              </WidgetBoundary>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">
              Resumo diário · {fmtDate(selectedDate)}
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              GET /api/v1/daily-summary/{selectedDate}
            </p>
          </CardHeader>
          <CardContent className="p-4">
            {dailyDetailQ.isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            ) : dailyDetailQ.isError ? (
              <ApiErrorPanel
                error={dailyDetailQ.error}
                onRetry={() => dailyDetailQ.refetch()}
              />
            ) : dailyDetailQ.data ? (
              <DailySummaryPanel record={dailyDetailQ.data} />
            ) : (
              <EmptyState title="Sem resumo diário" />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Charts qualidade */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Qualidade diária</CardTitle>
          <p className="text-xs text-muted-foreground">
            GET /api/v1/data-quality
          </p>
        </CardHeader>
        <CardContent className="p-4">
          {qualityQ.isLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : qualityQ.data && qualityQ.data.items.length > 0 ? (
            <QualityChart items={qualityQ.data.items} />
          ) : (
            <EmptyState title="Sem métricas de qualidade no período" />
          )}
        </CardContent>
      </Card>

      {/* Lista de resumos diários */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">
            Resumos diários no período{" "}
            <span className="text-muted-foreground">
              ({dailyListQ.data?.count ?? 0} registros)
            </span>
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            GET /api/v1/daily-summary
          </p>
        </CardHeader>
        <CardContent className="p-0">
          {dailyListQ.isLoading ? (
            <div className="p-4">
              <Skeleton className="h-32 w-full" />
            </div>
          ) : dailyListQ.isError ? (
            <div className="p-4">
              <ApiErrorPanel
                error={dailyListQ.error}
                onRetry={() => dailyListQ.refetch()}
              />
            </div>
          ) : dailyListQ.data && dailyListQ.data.items.length > 0 ? (
            <DailySummaryTable
              items={dailyListQ.data.items}
              onSelect={(r) => {
                setSelectedDate(r.event_date);
                setDeviceSerial(r.device_serial);
              }}
            />
          ) : (
            <div className="p-4">
              <EmptyState title="Sem resumos diários no período" />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Diagnóstico técnico Gold */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">
            Diagnóstico da camada Gold
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            GET /ready · tabelas Delta prontas para consulta
          </p>
        </CardHeader>
        <CardContent className="p-4">
          {readinessQ.isLoading ? (
            <Skeleton className="h-24 w-full" />
          ) : readinessQ.isError ? (
            <ApiErrorPanel
              error={readinessQ.error}
              onRetry={() => readinessQ.refetch()}
            />
          ) : readinessQ.data ? (
            <ReadinessPanel data={readinessQ.data} />
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

function FilterField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  );
}

function KpiSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
      {Array.from({ length: 6 }).map((_, i) => (
        <Skeleton key={i} className="h-[92px] w-full" />
      ))}
    </div>
  );
}

function aggregateQuality(items: DataQualityRecord[]) {
  const totals = items.reduce(
    (acc, d) => {
      acc.total += d.total_event_count;
      acc.accepted += d.accepted_event_count;
      acc.rejected += d.rejected_event_count;
      acc.telemetry += d.telemetry_event_count;
      acc.identity += d.identity_event_count;
      return acc;
    },
    { total: 0, accepted: 0, rejected: 0, telemetry: 0, identity: 0 },
  );
  const rejectionPct =
    totals.total > 0 ? (totals.rejected / totals.total) * 100 : 0;
  return { ...totals, rejectionPct };
}

function QualityChart({ items }: { items: DataQualityRecord[] }) {
  const data = [...items]
    .sort((a, b) => a.metric_date.localeCompare(b.metric_date))
    .map((d) => ({
      date: d.metric_date,
      Aceitos: d.accepted_event_count,
      Rejeitados: d.rejected_event_count,
      "% rejeição": Number(d.rejection_percentage.toFixed(2)),
    }));
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
          <XAxis dataKey="date" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip
            contentStyle={{
              background: "hsl(var(--card))",
              border: "1px solid hsl(var(--border))",
              fontSize: 12,
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="Aceitos" stackId="a" fill="oklch(0.7 0.15 155)" />
          <Bar dataKey="Rejeitados" stackId="a" fill="oklch(0.65 0.22 25)" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function DailySummaryPanel({ record }: { record: DailySummaryRecord }) {
  return (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
      <Field label="Dispositivo">
        <span className="font-mono">{record.device_serial}</span>
      </Field>
      <Field label="Mensagens">{fmtNumber(record.message_count)}</Field>
      <Field label="Primeiro evento">{fmtDateTime(record.first_event_at)}</Field>
      <Field label="Último evento">{fmtDateTime(record.last_event_at)}</Field>
      <Field label="Posições válidas">
        {fmtNumber(record.valid_position_count)}
      </Field>
      <Field label="Inválidas">
        {fmtNumber(record.invalid_position_count)}
      </Field>
      <Field label="% posição válida">
        {fmtPercent(record.valid_position_percentage)}
      </Field>
      <Field label="GPS baixa precisão">
        {fmtNumber(record.low_gps_precision_count)}
      </Field>
      <Field label="Em movimento">{fmtNumber(record.moving_event_count)}</Field>
      <Field label="Parado">{fmtNumber(record.stopped_event_count)}</Field>
      <Field label="Velocidade média">
        {fmtDecimal(record.average_speed, 2)}
      </Field>
      <Field label="Vel. média em movim.">
        {fmtDecimal(record.average_speed_while_moving, 2)}
      </Field>
      <Field label="Velocidade máxima">
        {fmtDecimal(record.maximum_speed, 2)}
      </Field>
      <Field label="HDOP médio">{fmtDecimal(record.average_hdop, 2)}</Field>
      <Field label="HDOP mín / máx">
        {fmtDecimal(record.minimum_hdop, 2)} /{" "}
        {fmtDecimal(record.maximum_hdop, 2)}
      </Field>
      <Field label="Odômetro Δ (bruto)">
        <span title="unidade não confirmada">
          {fmtNumber(record.odometer_delta_raw)}{" "}
          <span className="text-muted-foreground">
            (unidade não confirmada)
          </span>
        </span>
      </Field>
      <Field label="Regressão odômetro">
        {record.has_odometer_regression ? (
          <Badge variant="destructive" className="h-4 px-1 text-[10px]">
            sim
          </Badge>
        ) : (
          <Badge variant="secondary" className="h-4 px-1 text-[10px]">
            não
          </Badge>
        )}
      </Field>
      <Field label="Primeira posição">
        {formatLatLng(record.first_latitude, record.first_longitude)}
      </Field>
      <Field label="Última posição">
        {formatLatLng(record.last_latitude, record.last_longitude)}
      </Field>
    </dl>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right tabular-nums">{children}</dd>
    </>
  );
}

function formatLatLng(lat: number | null, lng: number | null) {
  if (lat == null || lng == null) return "—";
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

function DailySummaryTable({
  items,
  onSelect,
}: {
  items: DailySummaryRecord[];
  onSelect: (r: DailySummaryRecord) => void;
}) {
  const sorted = [...items].sort((a, b) =>
    b.event_date.localeCompare(a.event_date),
  );
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead className="border-b border-border bg-muted/40 text-muted-foreground">
          <tr>
            <Th>Data</Th>
            <Th>Dispositivo</Th>
            <Th right>Mensagens</Th>
            <Th right>Válidas</Th>
            <Th right>% válido</Th>
            <Th right>Vel. máx</Th>
            <Th right>Odômetro Δ</Th>
            <Th right>Regressão</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <tr
              key={`${r.event_date}-${r.device_serial}`}
              className="border-b border-border/50 hover:bg-muted/30"
            >
              <Td>{r.event_date}</Td>
              <Td>
                <span className="font-mono">{r.device_serial}</span>
              </Td>
              <Td right>{fmtNumber(r.message_count)}</Td>
              <Td right>{fmtNumber(r.valid_position_count)}</Td>
              <Td right>{fmtPercent(r.valid_position_percentage)}</Td>
              <Td right>{fmtDecimal(r.maximum_speed, 1)}</Td>
              <Td right>
                <span title="unidade não confirmada">
                  {fmtNumber(r.odometer_delta_raw)}
                </span>
              </Td>
              <Td right>
                {r.has_odometer_regression ? (
                  <Badge variant="destructive" className="h-4 px-1 text-[10px]">
                    sim
                  </Badge>
                ) : (
                  <span className="text-muted-foreground">não</span>
                )}
              </Td>
              <Td right>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-6 px-2 text-[11px]"
                  onClick={() => onSelect(r)}
                >
                  ver
                </Button>
              </Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Th({ children, right }: { children?: React.ReactNode; right?: boolean }) {
  return (
    <th
      className={`px-3 py-2 text-[10px] font-semibold uppercase tracking-wider ${right ? "text-right" : "text-left"}`}
    >
      {children}
    </th>
  );
}
function Td({ children, right }: { children?: React.ReactNode; right?: boolean }) {
  return (
    <td className={`px-3 py-1.5 tabular-nums ${right ? "text-right" : "text-left"}`}>
      {children}
    </td>
  );
}

function ReadinessPanel({
  data,
}: {
  data: import("@/types/lakehouse").ReadinessResponse;
}) {
  const entries = Object.entries(data.tables);
  const allReady = entries.every(([, t]) => t.ready);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <Badge
          variant={allReady ? "default" : "destructive"}
          className="gap-1 uppercase tracking-wide"
        >
          {allReady ? (
            <CheckCircle2 className="h-3 w-3" />
          ) : (
            <AlertTriangle className="h-3 w-3" />
          )}
          {data.status}
        </Badge>
        {data.gold_directory ? (
          <span className="font-mono text-[11px] text-muted-foreground">
            {data.gold_directory}
          </span>
        ) : null}
      </div>
      <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
        {entries.map(([name, t]) => (
          <div
            key={name}
            className="flex items-center justify-between rounded-md border border-border/60 bg-card/50 px-3 py-2"
          >
            <div className="min-w-0">
              <p className="truncate font-mono text-xs">{name}</p>
              <p className="text-[11px] text-muted-foreground">
                v{orDash(t.delta_version)} · {t.active_file_count} arquivos
              </p>
            </div>
            {t.ready ? (
              <CheckCircle2 className="h-4 w-4 text-success" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-destructive" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function ApiErrorPanel({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry: () => void;
}) {
  const isApi = error instanceof ApiError;
  const status = isApi ? error.status : 0;
  const msg = (error as Error)?.message ?? "Erro desconhecido";
  const title =
    status === 404
      ? "Nenhum dado encontrado"
      : status === 409
        ? "É necessário selecionar um dispositivo"
        : status === 0
          ? "API indisponível"
          : `Erro ${status}`;
  return <ErrorState title={title} message={msg} onRetry={onRetry} />;
}

// evita eslint no-unused: mantém referência a Timer/TrendingUp usados eventualmente
void Timer;
void TrendingUp;
void useQueries;
