import Dexie, { type Table } from "dexie";
import { z } from "zod";
import { entry, layout, validate, type Row } from "./model";
const prefs = z.object({
  theme: z.enum(["Escuro", "Claro", "Automático"]),
  color: z
    .string()
    .regex(/^#[a-f0-9]{6}$/i)
    .or(z.literal("")),
  profile: z.string().refine((x) => !(x in Object.prototype)),
  categories: z.record(z.string(), z.string()).optional(),
  report: z.array(z.string()).optional(),
  name: z.string(),
  main: z.string(),
  hidden: z.boolean(),
  mask: z.boolean(),
  models: z.record(z.string(), layout),
  forms: z.array(entry),
  lock: z.string().optional(),
});
export type Pref = z.infer<typeof prefs>;
export const defaults: Pref = {
  theme: "Escuro",
  color: "",
  profile: "Completo",
  name: "",
  main: "",
  hidden: false,
  mask: false,
  models: {},
  forms: [],
};
export const backup = z.object({
  version: z.literal(1),
  rows: z.array(entry),
  prefs: prefs.optional(),
});
export type Pack = z.infer<typeof backup>;
export const db = new Dexie("MotorOS") as Dexie & {
  rows: Table<Row, string>;
  prefs: Table<Pref, string>;
  undo: Table<Pack, string>;
};
db.version(1).stores({ rows: "id,car,m,date", prefs: "" });
db.version(2).stores({ rows: "id,car,m,date,[car+m]", undo: "" });
export function parse(input: unknown) {
  const parsed = backup.safeParse(input);
  if (!parsed.success)
    throw Error(
      "Arquivo ou campos inválidos. " + parsed.error.issues[0].message,
    );
  validate(parsed.data.rows);
  return parsed.data;
}
export async function snapshot(): Promise<Pack> {
  return {
    version: 1,
    rows: await db.rows.toArray(),
    prefs: (await db.prefs.get("user")) || defaults,
  };
}
export async function save(rows: Row[], remove: string[] = []) {
  await db.transaction("rw", db.rows, db.prefs, db.undo, async () => {
    const old = await snapshot();
    const oldById = new Map(old.rows.map((x) => [x.id, x]));
    if (
      remove.length ||
      rows.some((r) => {
        const before = oldById.get(r.id);
        return before?.files.some((f) => !r.files.some((x) => x.url === f.url));
      })
    )
      await db.undo.put(old, "last");
    const ids = new Set([...rows.map((r) => r.id), ...remove]);
    const clean = rows.map((r) => {
      const result = entry.safeParse(r);
      if (!result.success) throw Error(result.error.issues[0].message);
      return result.data;
    });
    validate([...old.rows.filter((r) => !ids.has(r.id)), ...clean]);
    await db.rows.bulkDelete(remove);
    await db.rows.bulkPut(clean);
  });
}
export async function restore(input: Pack, merge: boolean) {
  const p = parse(input);
  await db.transaction("rw", db.rows, db.prefs, db.undo, async () => {
    const old = await snapshot();
    await db.undo.put(old, "last");
    if (merge) {
      const ids = new Set(old.rows.map((r) => r.id));
      const add = p.rows.filter((r) => !ids.has(r.id));
      validate([...old.rows, ...add]);
      await db.rows.bulkAdd(add);
    } else {
      await db.rows.clear();
      await db.rows.bulkPut(p.rows);
    }
    if (p.prefs && (!merge || !old.rows.length))
      await db.prefs.put({ ...p.prefs, lock: old.prefs?.lock }, "user");
  });
}
