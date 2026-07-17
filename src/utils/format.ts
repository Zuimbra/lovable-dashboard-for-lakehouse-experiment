const TZ = "America/Fortaleza";

export const nf = new Intl.NumberFormat("pt-BR");
export const nf1 = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
export const nf2 = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

export function fmtNumber(v: number | null | undefined): string {
  if (v == null || Number.isNaN(v)) return "—";
  return nf.format(v);
}

export function fmtDecimal(v: number | null | undefined, digits = 2): string {
  if (v == null || Number.isNaN(v)) return "—";
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: digits,
  }).format(v);
}

export function fmtPercent(v: number | null | undefined): string {
  if (v == null || Number.isNaN(v)) return "—";
  return `${nf2.format(v)}%`;
}

export function fmtSpeed(
  v: number | null | undefined,
  unit?: string | null,
): string {
  if (v == null || Number.isNaN(v)) return "—";
  const u = unit && unit.length > 0 ? unit : "km/h";
  return `${nf1.format(v)} ${u}`;
}

export function fmtDateTime(
  iso: string | null | undefined,
  timezone: string = TZ,
): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("pt-BR", {
      dateStyle: "short",
      timeStyle: "medium",
      timeZone: timezone,
    }).format(new Date(iso));
  } catch {
    return "—";
  }
}

export function fmtDate(
  iso: string | null | undefined,
  timezone: string = TZ,
): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("pt-BR", {
      dateStyle: "short",
      timeZone: timezone,
    }).format(new Date(iso));
  } catch {
    return "—";
  }
}

export function fmtRelative(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso).getTime();
  if (Number.isNaN(d)) return "—";
  const diff = (Date.now() - d) / 1000;
  const abs = Math.abs(diff);
  const rtf = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });
  if (abs < 60) return rtf.format(-Math.round(diff), "second");
  if (abs < 3600) return rtf.format(-Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(-Math.round(diff / 3600), "hour");
  if (abs < 2592000) return rtf.format(-Math.round(diff / 86400), "day");
  return fmtDate(iso);
}

export function orDash(v: unknown): string {
  if (v == null || v === "" || v === "null") return "—";
  return String(v);
}

export function todayISO(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}
