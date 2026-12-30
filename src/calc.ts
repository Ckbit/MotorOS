import { days, readings, sort, today, type Row } from "./model";
export const none = "Não informado";
export const num = (x?: number, s = "") =>
  x == null || !Number.isFinite(x)
    ? none
    : x.toLocaleString("pt-BR", { maximumFractionDigits: 3 }) + s;
export const money = (x?: number) =>
  x == null || !Number.isFinite(x)
    ? none
    : (x / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const sum = (xs: (number | undefined)[]) =>
  xs.reduce<number | undefined>(
    (s, n) => (n == null ? s : (s ?? 0) + n),
    undefined,
  );
export const val = (r: Row, k: string) => (r.d[k] ? Number(r.d[k]) : undefined);
export const total = (rows: Row[], k: string) =>
  sum(rows.map((r) => val(r, k)));
export const cents = (x: string) => {
  if (!/^\d{1,12}([.,]\d{0,2})?$/.test(x))
    throw Error("Informe reais com até duas casas decimais");
  const [a, b = ""] = x.split(/[.,]/);
  return a + b.padEnd(2, "0");
};
function product(a: string, b: string, scale: number) {
  const dec = (x: string) => [
    BigInt(x.replace(".", "")),
    10n ** BigInt(x.split(".")[1]?.length || 0),
  ];
  const [x, p] = dec(a),
    [y, q] = dec(b);
  return Number((x * y * BigInt(scale) + (p * q) / 2n) / (p * q));
}
export function cost(r: Row) {
  const d = r.d;
  if (
    ![1, 3, 5, 6, 7, 8, 9, 10, 12, 16].includes(r.m) ||
    d["?Já contabilizado"] ||
    d["!Serviço"] ||
    (r.m === 5 && d["@Vencimento"] && !d["?Pago"]) ||
    (r.m === 7 && d.Status === "Pendente")
  )
    return;
  if (d.$Total) return +d.$Total;
  if (r.m === 3 && d["#Quantidade"] && d["#Preço unitário"])
    return product(d["#Quantidade"], d["#Preço unitário"], 100);
  if (r.m === 10 && d.$Unitário && d["#Quantidade"])
    return product(d.$Unitário, d["#Quantidade"], 1);
  return sum(
    (r.m === 1
      ? ["$Peças", "$Mão de obra", "$Outros"]
      : ["$Combustível", "$Pedágios", "$Aluguel", "$Outros"]
    ).map((k) => val(r, k)),
  );
}
export const operational = (r: Row) =>
  r.d.Natureza
    ? r.d.Natureza === "Operacional"
    : r.d.Categoria !== "Financiamento";
export function distance(rows: Row[]) {
  const x = readings(rows);
  if (x.length < 2 || x.slice(1).some((r) => r.d.Justificativa)) return;
  return +x.at(-1)!.d["#Km"] - +x[0].d["#Km"];
}
export const unit = (r: Row) =>
  r.d.Combustível === "Eletricidade"
    ? "kWh"
    : r.d.Combustível === "GNV"
      ? "m³"
      : "L";
export function consumption(rows: Row[]) {
  const results: Record<string, { km: number; q: number }> = {};
  let start: Row | undefined,
    q = 0;
  for (const r of [...rows].sort(sort)) {
    if (r.d.Justificativa) start = undefined;
    if (r.m !== 3) continue;
    const u = unit(r),
      km = val(r, "#Km");
    if (start && unit(start) === u && +r.d["#Quantidade"] > 0)
      q += +r.d["#Quantidade"];
    else start = undefined;
    if (r.d["?Completo"] && km != null) {
      if (start && km > +start.d["#Km"] && q > 0) {
        const t = (results[u] ??= { km: 0, q: 0 });
        t.km += km - +start.d["#Km"];
        t.q += q;
      }
      start = r;
      q = 0;
    }
  }
  return (
    Object.entries(results)
      .map(([u, x]) => num(x.km / x.q, " km/" + u))
      .join(" • ") || none
  );
}
export const due = (r: Row) =>
  r.d["@Vencimento"] || r.d["@Garantia"] || (r.m === 11 ? r.date : "");
export function status(r: Row, km?: number) {
  const d = r.d;
  if (d["?Suspensa"]) return "Suspensa";
  if (d["?Concluído"] || d.Status === "Encerrado" || d["?Pago"])
    return "Concluída";
  const time = due(r) ? days(due(r)) : Infinity,
    dist = d["#Km limite"] && km != null ? +d["#Km limite"] - km : Infinity;
  if (time <= 0 || dist <= 0) return "Vencida";
  if (
    time <= +(d["#Avisar dias antes"] || 7) ||
    dist <= +(d["#Avisar km antes"] || 500)
  )
    return "Próxima";
  if (d["#Km limite"] && km == null) return "Sem leitura";
  return time === Infinity && dist === Infinity ? "Não configurada" : "Em dia";
}
export function positions(rows: Row[]) {
  const map = new Map(
    rows.filter((r) => r.m === 6).map((r) => [r.id, r.d.Posição]),
  );
  for (const r of rows
    .filter((r) => r.m === 18 && r.d.Evento === "Rodízio")
    .sort(sort)) {
    const a = r.d["!Pneu"],
      b = r.d["!Trocar com"],
      p = map.get(a)!;
    map.set(a, map.get(b)!);
    map.set(b, p);
  }
  return map;
}
export function financial(rows: Row[]) {
  const ops = rows.filter(operational),
    spent = sum(ops.map(cost)),
    month = today().slice(0, 7);
  return {
    Desembolso: money(sum(rows.map(cost))),
    Operacional: money(spent),
    "Mês atual": money(
      sum(rows.filter((r) => r.date.startsWith(month)).map(cost)),
    ),
    "Custo operacional / km": money(perKm(rows)),
  };
}
// The distance denominator and included costs must cover the same days.
export function perKm(rows: Row[], ops = true) {
  const x = readings(rows),
    km = distance(x);
  if (!km) return;
  const amount = sum(
    rows
      .filter(
        (r) =>
          (!ops || operational(r)) &&
          r.date >= x[0].date &&
          r.date <= x.at(-1)!.date,
      )
      .map(cost),
  );
  return amount == null ? undefined : amount / km;
}
