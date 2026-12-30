import { z } from "zod";
import { profiles, names, moduleOf, fields } from "./modules";
export const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(
    new Date(),
  );
export const br = (d: string) => d.split("-").reverse().join("/");
export const days = (end: string, start = today()) =>
  (Date.parse(end) - Date.parse(start)) / 86400000;
export const plus = (d: string, n: number) =>
  new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10);
const mods = z
  .array(
    z
      .int()
      .min(0)
      .max(names.length - 1),
  )
  .refine((x) => new Set(x).size === x.length);
export const layout = z.object({
  order: mods.refine((x) => x.length === names.length),
  visible: mods,
  alerts: mods,
  cards: mods,
  fav: mods,
  compact: z.boolean(),
  private: z.boolean(),
  charts: z.boolean(),
  home: z.int(),
  color: z
    .string()
    .regex(/^#[a-f0-9]{6}$/i)
    .or(z.literal("")),
});
export type Layout = z.infer<typeof layout>;
export function preset(p = "Completo"): Layout {
  const visible = profiles[p] || profiles.Completo;
  return {
    visible,
    alerts: visible,
    order: [...new Set([...visible, ...profiles.Completo])],
    cards: profiles.Completo,
    fav: visible.filter((i) => [1, 3, 4].includes(i)),
    compact: false,
    private: false,
    charts: true,
    home: -1,
    color: "",
  };
}
export const media = z.object({
  name: z.string(),
  url: z
    .string()
    .regex(
      /^data:(image\/(jpeg|png|webp|gif)|application\/pdf|audio\/(mpeg|mp4|wav)|video\/(mp4|webm|quicktime));base64,[a-zA-Z0-9+/]+=*$/,
    ),
});
const data = z
  .record(
    z
      .string()
      .refine((k) => !["__proto__", "constructor", "prototype"].includes(k)),
    z.string(),
  )
  .superRefine((v, ctx) => {
    for (const [k, x] of Object.entries(v))
      if (
        x &&
        ((k.startsWith("$") && !/^\d{1,14}$/.test(x)) ||
          (k.startsWith("#") && !/^\d{1,10}(\.\d{1,6})?$/.test(x)) ||
          (k.startsWith("@") && !z.iso.date().safeParse(x).success))
      )
        ctx.addIssue({ code: "custom", message: "Confira " + k.slice(1) });
  });
export type Data = Record<string, string>;
export const entry = z
  .object({
    id: z.uuid(),
    car: z.uuid(),
    m: z
      .int()
      .min(0)
      .max(18)
      .refine((n) => n !== 15),
    name: z.string().trim().min(1),
    date: z.iso.date(),
    created: z.number(),
    d: data,
    files: z.array(media),
    layout: layout.optional(),
    choices: z.record(z.string(), z.string()).optional(),
    star: z.boolean().optional(),
    demo: z.boolean().optional(),
  })
  .superRefine((r, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });
    const d = r.d;
    if ((r.m === 0) !== (r.id === r.car) || (!r.m && !r.layout))
      fail("Veículo inválido");
    if (r.m === 3 && !d.Combustível && d["?Completo"])
      fail("Identifique o combustível ou a energia para calcular o consumo.");
    if (r.m === 4 && !d["#Km"]) fail("Informe a leitura em km");
    if (
      r.m === 16 &&
      d["#Km inicial"] &&
      d["#Km"] &&
      +d["#Km inicial"] > +d["#Km"]
    )
      fail("Confira a distância da viagem");
    if (r.m === 3 && d["#Quantidade"] && +d["#Quantidade"] <= 0)
      fail("Quantidade deve ser positiva");
    if (
      r.m === 18 &&
      (!d["!Pneu"] ||
        !d.Evento ||
        (d.Evento === "Rodízio" &&
          (!d["!Trocar com"] || d["!Pneu"] === d["!Trocar com"])))
    )
      fail("Selecione os pneus do evento");
    if (
      d["#Intervalo em dias"] &&
      (!Number.isInteger(+d["#Intervalo em dias"]) ||
        +d["#Intervalo em dias"] > 36500)
    )
      fail("Intervalo de dias inválido");
  });
export type Row = z.infer<typeof entry>;
export function fresh(m = 0, car = "", p?: Layout): Row {
  const id = crypto.randomUUID();
  return {
    id,
    car: car || id,
    m,
    name: "",
    date: today(),
    created: Date.now(),
    d: {},
    files: [],
    layout: m ? undefined : p || preset(),
  };
}
export const sort = (a: Row, b: Row) =>
  a.date.localeCompare(b.date) || a.created - b.created;
export const visible = (r: Row, l: Layout) =>
  !r.m || l.visible.includes(moduleOf(r.m));
export const readings = (rows: Row[]) =>
  rows.filter((r) => r.d["#Km"]).sort(sort);
export function validate(rows: Row[]) {
  const map = new Map(rows.map((r) => [r.id, r])),
    last = new Map<string, number>(),
    positions = new Set<string>();
  if (rows.some((r) => r.demo) && rows.filter((r) => !r.m).length !== 1)
    throw Error("Remova a demonstração antes de adicionar veículos.");
  if (map.size !== rows.length) throw Error("Identificadores repetidos");
  for (const r of [...rows].sort(sort)) {
    if (map.get(r.car)?.m !== 0) throw Error("Veículo ausente");
    for (const [key, m] of Object.entries({
      "!Pneu": 6,
      "!Trocar com": 6,
      "!Contato": 17,
      "!Serviço": 1,
    })) {
      const id = r.d[key],
        ref = map.get(id);
      if (id && (!ref || ref.car !== r.car || ref.m !== m))
        throw Error("Vínculo inválido ou em uso. Verifique " + key.slice(1));
    }
    if (r.m === 18 && r.d.Evento === "Rodízio") {
      for (const id of [r.d["!Pneu"], r.d["!Trocar com"]]) {
        const tire = map.get(id)!;
        if (
          tire.date > r.date ||
          !tire.d.Posição ||
          tire.d.Posição === "Retirado"
        )
          throw Error(
            "Confira as posições e datas de instalação antes do rodízio.",
          );
      }
    }
    if (r.m === 6 && r.d.Posição && r.d.Posição !== "Retirado") {
      const k = r.car + r.d.Posição;
      if (positions.has(k))
        throw Error(
          "Posição ocupada. Registre um rodízio ou retire o pneu anterior.",
        );
      positions.add(k);
    }
    if (r.d["#Km"]) {
      const km = +r.d["#Km"];
      if (km < (last.get(r.car) ?? 0) && !r.d.Justificativa?.trim())
        throw Error(
          "Leitura inferior em " +
            br(r.date) +
            ". Confira as datas ou justifique a correção nessa leitura.",
        );
      last.set(r.car, km);
    }
  }
}
export const keys = (m: number) => [
  ...(m === 0 || ![5, 7, 11, 12, 13, 14, 17].includes(m) ? ["#Km"] : []),
  ...fields[m],
  "Tags",
  "~Observações",
];
