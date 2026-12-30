import { DateField } from "./DateField";
import { useState } from "react";
import { ChevronRight, Download, Printer, CalendarDays } from "lucide-react";
import { br, days, keys, readings, sort, today, type Row } from "./model";
import { names, icons, title, moduleOf, label, options } from "./modules";
import {
  perKm,
  money,
  num,
  sum,
  total,
  val,
  cost,
  consumption,
  distance,
  financial,
  operational,
  status,
  due,
  positions,
  none,
} from "./calc";
import { ics } from "./files";
import type { Common } from "./Editor";
const sensitive = [
  "Placa",
  "RENAVAM",
  "Chassi",
  "Proprietário",
  "~Observações",
  "Telefone",
  "WhatsApp",
  "Endereço",
];
const allowed = (k: string, mask: boolean) =>
  !mask ||
  (!sensitive.includes(k) && !k.startsWith("$") && !k.includes("Preço"));
const fmt = (k: string, x: string, rows: Row[]) =>
  !x
    ? none
    : k.startsWith("$")
      ? money(+x)
      : k.startsWith("@")
        ? br(x)
        : k.startsWith("#")
          ? num(+x)
          : k.startsWith("!")
            ? rows.find((r) => r.id === x)?.name || none
            : x;
function Metrics({ values }: { values: Record<string, string> }) {
  return (
    <div className="metrics">
      {Object.entries(values).map(([k, x]) => (
        <div key={k}>
          <small>{k}</small>
          <strong>{x}</strong>
        </div>
      ))}
    </div>
  );
}
export function Details({
  r,
  rows,
  mask,
}: {
  r: Row;
  rows: Row[];
  mask: boolean;
}) {
  const [url, show] = useState("");
  const attached = rows.filter((x) =>
    Object.entries(x.d).some(([k, v]) => k.startsWith("!") && v === r.id),
  );
  return (
    <>
      <h2>{r.name}</h2>
      <p>{br(r.date)}</p>
      {r.m === 6 && <p>Posição atual • {positions(rows).get(r.id) || none}</p>}
      <Metrics
        values={Object.fromEntries(
          [...new Set([...Object.keys(r.d), ...(!r.m ? keys(0) : [])])]
            .filter((k) => allowed(k, mask))
            .map((k) => [
              k === "Posição" ? "Posição inicial" : label(k),
              fmt(k, r.d[k], rows),
            ]),
        )}
      />
      {!mask && cost(r) != null && <h3>Gasto • {money(cost(r))}</h3>}
      {r.m === 17 && !mask && (
        <p>Gastos vinculados • {money(sum(attached.map(cost)))}</p>
      )}
      {attached.map((x) => (
        <p key={x.id}>
          {br(x.date)} • {x.name}
        </p>
      ))}
      <div className="wrap">
        {r.files.map((f, i) => (
          <button key={i} onClick={() => show(f.url)}>
            {f.url.startsWith("data:image") ? (
              <img width="100" src={f.url} alt={f.name} />
            ) : (
              f.name
            )}
          </button>
        ))}
      </div>
      {url && (
        <section>
          {url.startsWith("data:image") ? (
            <img className="full" src={url} alt="Anexo" />
          ) : url.startsWith("data:application/pdf") ? (
            <iframe title="Documento" sandbox="" src={url} />
          ) : (
            <video controls src={url} />
          )}
          <a href={url} download={r.files.find((x) => x.url === url)?.name}>
            Salvar em Arquivos
          </a>
        </section>
      )}
    </>
  );
}
type Props = Common & { m: number; km?: number; mask: boolean };
const group = (rows: Row[], key: (r: Row) => string) => {
  const out = new Map<string, Row[]>();
  for (const r of rows) {
    const k = key(r);
    if (!out.has(k)) out.set(k, []);
    out.get(k)!.push(r);
  }
  return [...out];
};
function Bars({
  rows,
  m,
  charts,
}: {
  rows: Row[];
  m: number;
  charts: boolean;
}) {
  const [period, set] = useState(7);
  const series = group(rows, (r) => r.date.slice(0, period))
    .map(([k, x]) => ({ k, n: m === 4 ? distance(x) : sum(x.map(cost)) }))
    .filter((a) => a.n != null);
  const max = Math.max(1, ...series.map((a) => a.n!));
  return (
    <details>
      <summary>
        {m === 4 ? "Distâncias entre leituras" : "Evolução dos gastos"}
      </summary>
      <select
        aria-label="Agrupar"
        value={period}
        onChange={(e) => set(+e.target.value)}
      >
        <option value={10}>Dia</option>
        <option value={7}>Mês</option>
        <option value={4}>Ano</option>
      </select>
      {series.map(({ k, n }) => (
        <p key={k}>
          {br(k)} • {m === 4 ? num(n, " km") : money(n)}
          {charts && <progress value={n} max={max} />}
        </p>
      ))}
    </details>
  );
}
export function Summary({ m, rows, km, car, mask, p }: Props) {
  const x = readings(rows),
    dist = distance(rows),
    start = x[0]?.date,
    end = x.at(-1)?.date,
    amount = sum(rows.map(cost));
  let values: Record<string, string> = {};
  if (m === -1) {
    return (
      <>
        <p>Os registros não garantem a segurança mecânica.</p>
        {[
          ...new Set([
            ...(p.categories?.Sistema || options.Sistema).split("|"),
            "Documentação",
            ...rows.map((r) => r.d.Sistema).filter(Boolean),
          ]),
        ].map((s) => {
          const rs = rows.filter(
            (r) =>
              r.d.Sistema === s ||
              (s === "Documentação" && r.m === 7) ||
              (s === "Pneus e rodas" && r.m === 6),
          );
          const states = rs.map((r) => status(r, km));
          return (
            <p key={s}>
              {s} •{" "}
              {states.includes("Vencida")
                ? "Prazo vencido"
                : rs.some((r) => r.m === 8 && r.d.Estado !== "Resolvido")
                  ? "Pendência"
                  : states.includes("Próxima")
                    ? "Atenção"
                    : states.includes("Em dia")
                      ? "Registros em dia"
                      : "Sem informações suficientes"}
            </p>
          );
        })}
      </>
    );
  }
  if (m === 4)
    values = {
      "Última leitura": num(x.length ? +x.at(-1)!.d["#Km"] : undefined, " km"),
      Distância: num(dist, " km"),
      "Média diária estimada": num(
        dist != null && days(end!, start) > 0
          ? dist / days(end!, start)
          : undefined,
        " km",
      ),
    };
  if (m === 3) {
    const count = rows.filter((r) => cost(r) != null).length;
    values = {
      "Consumo medido": consumption(rows),
      ...(mask
        ? {}
        : {
            Gastos: money(amount),
            "Média por abastecimento": money(
              count ? amount! / count : undefined,
            ),
            "Gasto / km": money(perKm(rows, false)),
          }),
    };
  }
  if (m === 5 && !mask) {
    values = financial(rows);
    const dates = rows
      .filter((r) => cost(r) != null)
      .map((r) => r.date)
      .sort();
    const month = (s: string) => +s.slice(0, 4) * 12 + +s.slice(5, 7);
    if (dates.length)
      values["Média mensal"] = money(
        amount! / (1 + month(dates.at(-1)!) - month(dates[0])),
      );
    for (const [k, rs] of group(
      rows.filter((r) => cost(r) != null),
      (r) => r.d.Categoria || title(r.m),
    ))
      values["• " + k] = money(sum(rs.map(cost)));
  }
  if (m === 12 && !mask) {
    const income = total(rows, "$Receita"),
      spent = sum(rows.filter(operational).map(cost)),
      hours = total(rows, "#Horas"),
      work = total(rows, "#Km trabalhados"),
      net = income != null && spent != null ? income - spent : undefined;
    const rate = (a?: number, b?: number) =>
      money(a != null && b ? a / b : undefined);
    values = {
      "Receita bruta": money(income),
      Custos: money(spent),
      "Líquido estimado": money(net),
      "Receita / km": rate(income, work),
      "Custo / km": rate(spent, work),
      "Lucro / km": rate(net, work),
      "Receita / hora": rate(income, hours),
      "Lucro / hora": rate(net, hours),
    };
    for (const [k, n] of [
      ["diária", 1],
      ["semanal", 7],
      ["mensal", 30],
    ] as const) {
      const goal = rows.find((r) => r.d["$Meta " + k])?.d["$Meta " + k];
      if (goal) {
        const now = new Date(today()),
          day = now.getUTCDay() || 7;
        const v = total(
          rows.filter(
            (r) =>
              r.date <= today() &&
              (n === 30
                ? r.date.startsWith(today().slice(0, 7))
                : days(today(), r.date) < (n === 1 ? 1 : day)),
          ),
          "$Receita",
        );
        values["Meta " + k] = money(v) + " / " + money(+goal);
      }
    }
  }
  if ([13, 14].includes(m) && !mask) {
    const purchase = val(car, "$Compra"),
      estimate = rows.find((r) => r.d.$Estimativa),
      sale = rows.find((r) => r.d.$Venda),
      current = estimate
        ? val(estimate, "$Estimativa")
        : val(car, "$Estimativa");
    values = {
      Aquisição: money(purchase),
      ["Estimativa • " + br(estimate?.date || car.date)]: money(current),
      "Variação nominal": money(
        current != null && purchase != null ? current - purchase : undefined,
      ),
      Propriedade: num(
        car.d["@Aquisição"]
          ? days(
              sale?.d["@Data da venda"] || sale?.date || today(),
              car.d["@Aquisição"],
            )
          : undefined,
        " dias",
      ),
      "Venda menos compra": money(
        sale && purchase != null ? +sale.d.$Venda - purchase : undefined,
      ),
    };
  }
  if (m === 16) {
    const trips = rows.filter((r) => r.d["#Km inicial"] && r.d["#Km"]);
    for (const [k, rs] of group(trips, (r) => r.d.Uso || "Viagens"))
      values[k] = num(
        sum(rs.map((r) => +r.d["#Km"] - +r.d["#Km inicial"])),
        " km",
      );
  }
  if (m === 1 && !mask) values = { Serviços: money(amount) };
  return (
    <>
      {m >= 0 && rows.length > 0 && (
        <p>
          Período dos registros • {br(rows.at(-1)!.date)} a {br(rows[0].date)}
        </p>
      )}
      {m === 2 && (
        <p>
          O status usa a última leitura ({num(km, " km")}). Atualize o hodômetro
          para conferir os prazos.
        </p>
      )}
      {m === 3 && (
        <p>
          Consumo entre duas cargas completas com leitura, incluindo parciais.
          Informe todas as quantidades.
        </p>
      )}
      {m === 12 && (
        <p>
          Inclui turnos, viagens profissionais e custos marcados como
          profissionais. Evite relançar esses gastos no turno. Taxas usam km e
          horas dos turnos.
        </p>
      )}
      {m === 5 && (
        <p>
          Inclui módulos ocultos. Financiamento sem natureza explícita fica fora
          do custo operacional.
        </p>
      )}
      {!!Object.keys(values).length && <Metrics values={values} />}
      {[3, 4, 5].includes(m) && start && (
        <p>
          Leituras de {br(start)} a {br(end!)} • {num(dist, " km")}. Taxas usam
          somente gastos e distância entre as datas dessas leituras.
        </p>
      )}
      {(m === 4 || (!mask && [3, 5].includes(m))) && (
        <Bars rows={rows} m={m} charts={car.layout!.charts} />
      )}
    </>
  );
}
export function Timeline(props: Props & { view: (r: Row) => void }) {
  const { m, rows, view, mask, km } = props;
  const [q, set] = useState(""),
    [from, a] = useState(""),
    [to, b] = useState(""),
    [min, c] = useState(""),
    [max, d] = useState(""),
    [low, e] = useState(""),
    [high, f] = useState(""),
    [limit, more] = useState(60),
    [installed, only] = useState(false);
  const filtered = rows
    .filter(
      (r) =>
        r.date >= from &&
        (!to || r.date <= to) &&
        (!installed || !r.d["?Retirada"]) &&
        (!min || +r.d["#Km"] >= +min) &&
        (!max || +r.d["#Km"] <= +max) &&
        (!low || cost(r)! >= +low * 100) &&
        (!high || cost(r)! <= +high * 100) &&
        [r.name, title(r.m), ...Object.values(r.d)]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()),
    )
    .sort(sort)
    .reverse();
  const pos = positions(rows);
  const result = filtered.filter((r) =>
    m === 4 ? r.d["#Km"] : m === 5 ? cost(r) != null : true,
  );
  return (
    <>
      <input
        type="search"
        placeholder="Buscar por nome, sistema, oficina, tags…"
        value={q}
        onChange={(ev) => set(ev.target.value)}
      />
      <details>
        <summary>Filtros • {result.length}</summary>
        <div className="grid">
          {(
            [
              ["De", from, a],
              ["Até", to, b],
              ["Km mínimo", min, c],
              ["Km máximo", max, d],
              ["R$ mínimo", low, e],
              ["R$ máximo", high, f],
            ] as const
          ).map(([k, x, fn], i) => (
            <label key={k}>
              {k}
              {i < 2 ? (
                <DateField value={x} change={fn} />
              ) : (
                <input
                  type="number"
                  value={x}
                  onChange={(ev) => fn(ev.target.value)}
                />
              )}
            </label>
          ))}
        </div>
        {m === 10 && (
          <label>
            <input
              type="checkbox"
              checked={installed}
              onChange={() => only(!installed)}
            />
            Somente instaladas
          </label>
        )}
      </details>
      <Summary {...props} rows={filtered} />
      {!result.length && <p>Nenhum registro encontrado.</p>}
      {result.slice(0, limit).map((r) => {
        const Icon = icons[moduleOf(r.m)],
          hidden =
            mask ||
            r.layout?.private ||
            (m === -7 && rows.find((c) => c.id === r.car)?.layout?.private);
        return (
          <button className="record" key={r.id} onClick={() => view(r)}>
            <i>
              <Icon />
            </i>
            <strong>
              {r.name}
              <small>
                {br(r.date)} • {title(r.m)}{" "}
                {m === -7 && rows.find((c) => c.id === r.car)?.name}{" "}
                {r.d["#Km"] && " • " + num(+r.d["#Km"], " km")}{" "}
                {r.m === 6 && pos.get(r.id)} {r.d.Estado}{" "}
                {r.m === 3 &&
                  r.d["#Preço unitário"] &&
                  !hidden &&
                  " • R$ " + num(+r.d["#Preço unitário"])}
              </small>
              {(due(r) || r.m === 2) && (
                <small>
                  {status(r, km)} {br(due(r))}{" "}
                  {r.d["#Km limite"] && " • " + r.d["#Km limite"] + " km"}
                </small>
              )}
            </strong>
            {!hidden && money(cost(r)) !== none && money(cost(r))}
            <ChevronRight />
          </button>
        );
      })}
      {result.length > limit && (
        <button onClick={() => more(limit + 60)}>Mostrar mais</button>
      )}
    </>
  );
}
export function Agenda({
  rows,
  cars,
  view,
  all,
}: {
  rows: Row[];
  cars: Row[];
  view: (r: Row) => void;
  all: Row[];
}) {
  const [id, choose] = useState(""),
    [m, set] = useState(""),
    [range, period] = useState(""),
    [month, date] = useState(today().slice(0, 7)),
    [day, select] = useState("");
  const events = rows
    .filter(
      (r) =>
        (!id || r.car === id) &&
        (!m || r.m === +m) &&
        (!range ||
          (range === "month"
            ? due(r).startsWith(month)
            : days(due(r)) >= 0 && days(due(r)) < +range)),
    )
    .sort((a, b) => due(a).localeCompare(due(b)));
  return (
    <>
      <div className="line heading">
        <h1>Agenda</h1>
        <button disabled={!events.some(due)} onClick={() => ics(events)}>
          <Download />
          ICS
        </button>
      </div>
      <div className="wrap">
        <select
          aria-label="Veículo"
          value={id}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="">Todos os veículos</option>
          {cars.map((c) => (
            <option value={c.id} key={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Categoria"
          value={m}
          onChange={(e) => set(e.target.value)}
        >
          <option value="">Todas as categorias</option>
          {[1, 2, 5, 7, 9, 10, 11].map((i) => (
            <option key={i} value={i}>
              {names[i]}
            </option>
          ))}
        </select>
        <select
          aria-label="Período"
          value={range}
          onChange={(e) => {
            period(e.target.value);
            select("");
          }}
        >
          <option value="">Lista completa</option>
          <option value="month">Calendário mensal</option>
          {[7, 30, 90, 365].map((n) => (
            <option key={n} value={n}>
              Próximos {n} dias
            </option>
          ))}
        </select>
      </div>
      {range === "month" && month && (
        <>
          <input
            type="month"
            value={month}
            onChange={(e) => {
              if (e.target.value) date(e.target.value);
              select("");
            }}
          />
          <div className="calendar">
            {"DSTQQSS".split("").map((v, i) => (
              <small key={i}>{v}</small>
            ))}
            {Array.from(
              {
                length: new Date(
                  +month.slice(0, 4),
                  +month.slice(5),
                  0,
                ).getDate(),
              },
              (_, i) => {
                const d = month + "-" + String(i + 1).padStart(2, "0");
                return (
                  <button
                    key={d}
                    style={{
                      gridColumn: i ? undefined : new Date(d).getUTCDay() + 1,
                    }}
                    className={
                      day === d
                        ? "primary"
                        : events.some((x) => due(x) === d)
                          ? "selected"
                          : ""
                    }
                    onClick={() => select(day === d ? "" : d)}
                  >
                    {i + 1}
                  </button>
                );
              },
            )}
          </div>
        </>
      )}
      <p>
        Alertas dentro do aplicativo. Exporte datas para o Calendário do iPhone.
        Prazos só por km aparecem na lista completa.
      </p>
      {!events.length && <p>Sem compromissos neste período.</p>}
      {events
        .filter((r) => !day || due(r) === day)
        .map((r) => {
          const x = readings(all.filter((a) => a.car === r.car)).at(-1);
          return (
            <button className="record" key={r.id} onClick={() => view(r)}>
              <CalendarDays />
              <strong>
                {r.name} • {cars.find((c) => c.id === r.car)?.name}
                <small>
                  {br(due(r))} {r.d["#Km limite"] && r.d["#Km limite"] + " km"}
                </small>
              </strong>
              {status(r, x ? +x.d["#Km"] : undefined)}
            </button>
          );
        })}
    </>
  );
}
export function Report({
  car,
  rows,
  p,
  pref,
}: Pick<Common, "car" | "rows" | "p" | "pref">) {
  const [kind, set] = useState("Revenda"),
    [show, toggle] = useState<string[]>(
      p.mask || car.layout?.private ? [] : p.report || [],
    ),
    [selected, select] = useState([1, 10]);
  const groups: Record<string, number[]> = {
    Revenda: selected,
    Completo: names.map((_, i) => i),
    Manutenções: [1],
    Peças: [10],
    Financeiro: [1, 3, 5, 6, 7, 8, 9, 10, 12, 16],
    Abastecimentos: [3],
    "Problemas resolvidos": [8],
    "Ficha técnica": [0],
  };
  const lines = rows.filter(
    (r) =>
      groups[kind].includes(moduleOf(r.m)) &&
      (kind !== "Problemas resolvidos" || r.d.Estado === "Resolvido") &&
      (r.m !== 7 || show.includes("Documentos")) &&
      ((r.m !== 5 && r.m !== 12 && r.m !== 13 && r.m !== 14) ||
        show.includes("Valores")),
  );
  return (
    <>
      <section className="noPrint">
        <label>
          Tipo de relatório
          <select value={kind} onChange={(e) => set(e.target.value)}>
            {Object.keys(groups).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        {kind === "Revenda" && (
          <details>
            <summary>Selecionar seções</summary>
            {names.map(
              (k, i) =>
                i !== 15 && (
                  <label key={i}>
                    <input
                      type="checkbox"
                      checked={selected.includes(i)}
                      onChange={() =>
                        select(
                          selected.includes(i)
                            ? selected.filter((n) => n !== i)
                            : [...selected, i],
                        )
                      }
                    />
                    {k}
                  </label>
                ),
            )}
          </details>
        )}
        <p>Incluir no PDF</p>
        <div className="wrap">
          {[...sensitive, "Valores", "Documentos", "Campos livres"].map((k) => (
            <label key={k}>
              <input
                type="checkbox"
                checked={show.includes(k)}
                onChange={() =>
                  toggle(
                    show.includes(k)
                      ? show.filter((a) => a !== k)
                      : [...show, k],
                  )
                }
              />
              {label(k)}
            </label>
          ))}
        </div>
        <button
          onClick={async () => {
            await pref({ report: show });
            alert("Preferências de relatório salvas");
          }}
        >
          Usar estas opções como padrão
        </button>
        <p>
          Confira nomes e textos livres antes de compartilhar. Use Imprimir e
          salve a prévia como PDF.
        </p>
        <button className="primary" onClick={() => window.print()}>
          <Printer />
          Imprimir / Salvar PDF
        </button>
      </section>
      <section className="report">
        <h2>MotorOS • {kind}</h2>
        <p>
          {br(today())} • {car.name}
        </p>
        {!lines.length && kind !== "Ficha técnica" && (
          <p>Nenhum registro incluído. Confira os filtros de privacidade.</p>
        )}
        {show.includes("Valores") && <Metrics values={financial(lines)} />}
        {[car, ...lines].map((r) => (
          <section key={r.id}>
            <h3>{r.m ? br(r.date) + " • " + r.name : "Veículo"}</h3>
            {show.includes("Valores") && cost(r) != null && (
              <p>Contabilizado • {money(cost(r))}</p>
            )}
            {Object.entries(r.d)
              .filter(
                ([k]) =>
                  !k.startsWith("!") &&
                  (sensitive.includes(k)
                    ? show.includes(k)
                    : !allowed(k, true)
                      ? show.includes("Valores")
                      : k.includes("•") || k.startsWith("~")
                        ? show.includes("Campos livres")
                        : true),
              )
              .map(([k, x]) => (
                <span key={k}>
                  {label(k)} • {fmt(k, x, rows)}　
                </span>
              ))}
          </section>
        ))}
        <p>
          Dados cadastrados pelo usuário. Este relatório não constitui laudo
          oficial ou certificação mecânica.
        </p>
      </section>
    </>
  );
}
function Scenario({ rows, n }: { rows: Row[]; n: number }) {
  const [id, set] = useState(""),
    [v, update] = useState<Record<string, string>>({});
  const car = rows.find((r) => r.id === id);
  const fields = [
    "Preço de aquisição",
    "Potência",
    "Torque",
    "Motorização",
    "Transmissão",
    "Km por mês",
    "Km por litro",
    "R$ por litro",
    "Seguro anual",
    "Impostos anuais",
    "Manutenção anual",
    "Parcela mensal",
    "Perda anual estimada",
  ];
  const xy = fields.map((k) =>
    v[k] ? Number(v[k].replace(",", ".")) : undefined,
  );
  const fuel =
    xy[5] != null && xy[6] && xy[7] != null
      ? (xy[5] / xy[6]) * xy[7]
      : undefined;
  const monthly = sum([
    fuel,
    ...xy.slice(8, 11).map((x) => (x != null ? x / 12 : undefined)),
    xy[11],
  ]);
  return (
    <section>
      <h3>Veículo {n}</h3>
      <select
        aria-label={"Veículo " + n}
        value={id}
        onChange={(e) => {
          const c = rows.find((r) => r.id === e.target.value);
          set(e.target.value);
          update(
            Object.fromEntries(
              fields
                .slice(0, 5)
                .map((k, i) => [
                  k,
                  i === 0 && c?.d.$Compra
                    ? String(+c.d.$Compra / 100)
                    : c?.d[k] || "",
                ]),
            ),
          );
        }}
      >
        <option value="">Hipotético</option>
        {rows
          .filter((r) => !r.m)
          .map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
      </select>
      {car && <p>Medido • {consumption(rows.filter((r) => r.car === id))}</p>}
      {fields.map((k, i) => (
        <label key={k}>
          {k}
          <input
            value={v[k] || ""}
            type={i > 4 ? "number" : "text"}
            min="0"
            onChange={(e) => update({ ...v, [k]: e.target.value })}
          />
        </label>
      ))}
      <p>
        Estimado / mês
        <br />
        {money(monthly == null ? undefined : monthly * 100)}
      </p>
      <p>
        Estimado / ano
        <br />
        {money(monthly == null ? undefined : monthly * 1200)}
      </p>
    </section>
  );
}
export function Compare({ rows }: { rows: Row[] }) {
  return (
    <>
      <details>
        <summary>Gastos reais por veículo</summary>
        {rows
          .filter((c) => !c.m && !c.layout?.private)
          .map((c) => (
            <section key={c.id}>
              <h3>{c.name}</h3>
              <Metrics values={financial(rows.filter((r) => r.car === c.id))} />
            </section>
          ))}
      </details>
      <p>
        Simulação temporária em reais. A soma considera somente desembolsos
        informados, sem aquisição ou perda patrimonial. Preencha os três campos
        de combustível para incluir esse gasto.
      </p>
      <div className="grid">
        <Scenario n={1} rows={rows} />
        <Scenario n={2} rows={rows} />
      </div>
    </>
  );
}
