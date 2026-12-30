import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { db, save, restore, snapshot, parse } from "./db";
import {
  fresh,
  preset,
  validate,
  visible,
  today,
  plus,
  type Data,
} from "./model";
import {
  consumption,
  cost,
  cents,
  status,
  financial,
  distance,
  positions,
  sum,
} from "./calc";
import { encrypt, decrypt } from "./files";
const car = { ...fresh(), name: "Carro" };
let index = 0;
function row(m: number, d: Data = {}) {
  return { ...fresh(m, car.id), name: "Registro", d, created: ++index };
}
const fuel = (km: string, q: string, full = true) =>
  row(3, { "#Km": km, "#Quantidade": q, "?Completo": full ? "Sim" : "" });
beforeEach(async () => {
  await db.rows.clear();
  await db.undo.clear();
});
describe("Regras", () => {
  it("soma parciais e ignora volumes antes e depois do ciclo", () =>
    expect(
      consumption([
        fuel("0", "25", false),
        fuel("10", "20"),
        fuel("120", "5", false),
        fuel("310", "25"),
        fuel("400", "10", false),
      ]),
    ).toBe("10 km/L"));
  it("não mede sem ciclo nem através de lacunas", () => {
    expect(
      consumption([
        fuel("10", "20"),
        fuel("120", "", false),
        fuel("310", "25"),
      ]),
    ).toBe("Não informado");
    expect(consumption([fuel("10", "20")])).toBe("Não informado");
  });
  it("mede eletricidade", () => {
    const a = [fuel("10", "20"), fuel("160", "30")];
    a.forEach((r) => (r.d.Combustível = "Eletricidade"));
    expect(consumption(a)).toBe("5 km/kWh");
  });
  it("arredonda preços decimais e soma centavos", () => {
    expect(
      cost(row(3, { "#Quantidade": "10.5", "#Preço unitário": "5.99" })),
    ).toBe(6290);
    expect(cents("10,01")).toBe("1001");
    expect(() => cents("1,999")).toThrow();
    expect(sum([])).toBeUndefined();
  });
  it("não duplica visita, peças vinculadas ou diagnósticos", () => {
    const r = row(1, { $Peças: "550", $Total: "650" });
    const a = [
      r,
      row(10, { "!Serviço": r.id, $Total: "550" }),
      row(8, { "!Serviço": r.id, $Total: "650" }),
    ];
    expect(sum(a.map(cost))).toBe(650);
    expect(cost(row(1))).toBeUndefined();
    expect(
      financial([row(5, { Categoria: "Financiamento", $Total: "900" })])
        .Operacional,
    ).toBe("Não informado");
  });
  it("prazos vencem pelo primeiro limite", () => {
    const r = row(2, {
      "@Vencimento": plus(today(), 35),
      "#Km limite": "3000",
    });
    expect(status(r, 3001)).toBe("Vencida");
    expect(status(r, 2550)).toBe("Próxima");
    expect(status(r)).toBe("Sem leitura");
    r.d["?Suspensa"] = "Sim";
    expect(status(r)).toBe("Suspensa");
  });
  it("registra rodízio sem mutar posição inicial", () => {
    const a = row(6, { Posição: "A" }),
      b = row(6, { Posição: "B" }),
      x = row(18, { Evento: "Rodízio", "!Pneu": a.id, "!Trocar com": b.id });
    const pos = positions([a, b, x]);
    expect(pos.get(a.id)).toBe("B");
    expect(pos.get(b.id)).toBe("A");
    expect(a.d.Posição).toBe("A");
  });
  it("exige justificativa para retrocesso", () => {
    const a = [car, row(4, { "#Km": "80" }), row(4, { "#Km": "70" })];
    expect(() => validate(a)).toThrow();
    a[2].d.Justificativa = "Novo hodômetro";
    validate(a);
    expect(distance(a)).toBeUndefined();
  });
  it("autentica o backup", async () => {
    const x = await encrypt("teste", "segredo");
    expect(await decrypt(x, "segredo")).toBe("teste");
    await expect(decrypt(x, "outra")).rejects.toThrow();
  });
});
describe("IndexedDB", () => {
  it("persiste edições e mantém histórico ao ocultar e reativar", async () => {
    const a = row(3, { $Total: "500" });
    await save([car, a]);
    const b = { ...car, name: "Novo", layout: preset("Básico") };
    await save([b]);
    expect(visible(a, b.layout)).toBe(false);
    expect((await db.rows.get(b.id))?.name).toBe("Novo");
    await save([car]);
    expect(visible(a, car.layout!)).toBe(true);
    expect(await db.rows.get(a.id)).toEqual(a);
  });
  it("isola vínculos e desfaz lote inválido", async () => {
    const b = { ...fresh(), name: "Moto" },
      x = row(1);
    await expect(
      save([car, b, x, { ...row(10, { "!Serviço": x.id }), car: b.id }]),
    ).rejects.toThrow();
    expect(await db.rows.count()).toBe(0);
  });
  it("valida versão, arquivos, restaura e mescla por id", async () => {
    await save([car, row(1)]);
    const s = await snapshot();
    expect(() => parse({ ...s, version: 9 })).toThrow();
    expect(() =>
      parse({
        ...s,
        rows: [{ ...car, files: [{ name: "a", url: "javascript:void(0)" }] }],
      }),
    ).toThrow();
    await restore({ version: 1, rows: [] }, false);
    expect((await db.undo.get("last"))?.rows.length).toBe(2);
    await restore(s, true);
    await restore(s, true);
    expect(await db.rows.count()).toBe(2);
  });
  it("grava 40 veículos e 4 mil registros", async () => {
    const cars = Array.from({ length: 40 }, (_, i) => ({
      ...fresh(),
      name: String(i),
    }));
    await save(
      cars.flatMap((c) => [
        c,
        ...Array.from({ length: 100 }, () => ({ ...row(1), car: c.id })),
      ]),
    );
    expect(await db.rows.where("[car+m]").equals([cars[0].id, 1]).count()).toBe(
      100,
    );
  });
});
it("migra v1 para v2 sem descartar veículo", async () => {
  const Dexie = (await import("dexie")).default;
  db.close();
  await Dexie.delete("MotorOS");
  const old = new Dexie("MotorOS");
  old.version(1).stores({ rows: "id,car,m,date", prefs: "" });
  await old.table("rows").add(car);
  old.close();
  await db.open();
  expect(await db.rows.where("[car+m]").equals([car.id, 0]).first()).toEqual(
    car,
  );
});
it("permite trocar ordem, manter alertas e remover cartões", () => {
  const l = preset("Básico"),
    n = { ...l, order: [...l.order].reverse(), cards: [0], visible: [0] };
  const r = row(1);
  expect(visible(r, n)).toBe(false);
  expect(n.alerts).toContain(1);
  expect(l.visible).toContain(1);
  expect(n.order[0]).not.toBe(l.order[0]);
});
it("calcula custo por km no intervalo medido sem incluir desembolso posterior", async () => {
  const { perKm } = await import("./calc");
  const a = [
    row(4, { "#Km": "100" }),
    row(4, { "#Km": "200" }),
    row(1, { $Total: "1000" }),
    { ...row(5, { $Total: "9900" }), date: plus(today(), 1) },
  ];
  expect(perKm(a)).toBe(10);
  expect(perKm([a[0], a[0]])).toBeUndefined();
});
it("preserva diagnóstico e peças, inclusive após editar a visita", async () => {
  const visit = row(1, { $Total: "7000" }),
    piece = row(10, {
      "!Serviço": visit.id,
      "#Quantidade": "2",
      $Unitário: "500",
    }),
    issue = row(8, {
      "!Serviço": visit.id,
      Estado: "Resolvido",
      "OBD-II": "P0000",
    });
  await save([car, visit, piece, issue]);
  await save([{ ...visit, d: { $Total: "7500" } }]);
  expect(sum((await db.rows.toArray()).map(cost))).toBe(7500);
  await expect(save([], [visit.id])).rejects.toThrow();
  expect(await db.rows.get(issue.id)).toEqual(issue);
});
