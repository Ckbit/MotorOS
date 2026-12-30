import { useState, useEffect } from "react";
import Papa from "papaparse";
import { Download } from "lucide-react";
import { db, parse, restore, save, type Pack } from "./db";
import { download, encrypt, decrypt } from "./files";
import { br, fresh, keys, type Data, type Row } from "./model";
import { type Common, displayData, normalize } from "./Editor";
import { names } from "./modules";
import { num } from "./calc";
export default function Transfer({ p, rows, car, done }: Common) {
  const [id, select] = useState(""),
    [lite, reduce] = useState(false),
    [pass, set] = useState(""),
    [pack, preview] = useState<Pack>(),
    [busy, wait] = useState(false),
    [storage, usage] = useState(""),
    [m, kind] = useState(1),
    [csv, load] = useState<Data[]>([]),
    [mapping, map] = useState<Data>({}),
    [target, choose] = useState(car.id),
    [staged, stage] = useState<Row[]>([]);
  const cars = rows.filter((x) => !x.m),
    cols = ["Título", "Data", ...keys(m), "?Já contabilizado"];
  useEffect(() => {
    navigator.storage?.estimate?.().then(({ usage: u, quota: q }) => {
      if (u != null && q)
        usage(
          num(u / 1048576, " MB") +
            " de " +
            num(q / 1048576, " MB") +
            (u / q > 0.8 ? " • Pouco espaço disponível" : ""),
        );
    });
  }, []);
  async function run(f: () => Promise<void>) {
    wait(true);
    try {
      await f();
    } catch (e) {
      alert(
        e instanceof Error && e.name === "Error"
          ? e.message
          : "Falha. Confira arquivo, senha e espaço disponível.",
      );
    } finally {
      wait(false);
    }
  }
  async function exportData() {
    const x: Pack = {
      version: 1,
      rows: rows
        .filter((r) => !id || r.car === id)
        .map((r) => (lite ? { ...r, files: [] } : r)),
      prefs: id ? undefined : { ...p, lock: undefined },
    };
    const s = JSON.stringify(x);
    download(pass ? await encrypt(s, pass) : s, "backup.json");
  }
  async function apply(x: Pack, merge = false) {
    if (
      confirm(
        merge
          ? "Adicionar registros inéditos mantendo os locais?"
          : "Substituir todos os dados? A cópia local anterior será substituída pelo estado atual.",
      )
    ) {
      await restore(x, merge);
      done("Dados atualizados");
    }
  }
  const ids = new Set(rows.map((r) => r.id));
  return (
    <fieldset disabled={busy}>
      <p>Armazenamento local • {storage || "estimativa indisponível"}</p>
      <p>
        O sistema pode apagar os dados. Salve o JSON em Arquivos ou no iCloud
        Drive. Não há sincronização automática.
      </p>
      <label>
        Exportar
        <select value={id} onChange={(e) => select(e.target.value)}>
          <option value="">Todos os veículos e preferências</option>
          {cars.map((c) => (
            <option value={c.id} key={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        <input type="checkbox" checked={lite} onChange={() => reduce(!lite)} />
        Reduzido, sem anexos
      </label>
      <label>
        Senha opcional para exportar ou abrir
        <input
          type="password"
          autoComplete="new-password"
          value={pass}
          onChange={(e) => set(e.target.value)}
        />
        Sem senha o backup fica legível. Senhas perdidas não podem ser
        recuperadas.
      </label>
      <button className="primary" onClick={() => run(exportData)}>
        <Download />
        Exportar {pass ? "criptografado" : "JSON"}
      </button>
      <h3>Restaurar backup</h3>
      <label>
        Selecionar JSON
        <input
          type="file"
          accept=".json"
          onChange={(e) => {
            const f = e.target.files?.[0];
            preview(undefined);
            e.target.value = "";
            if (f)
              run(async () => {
                const s = await f.text();
                preview(
                  parse(
                    JSON.parse(JSON.parse(s).aes ? await decrypt(s, pass) : s),
                  ),
                );
              });
          }}
        />
      </label>
      {pack && (
        <section className="block">
          <h3>Prévia</h3>
          <p>
            {pack.rows
              .filter((r) => !r.m)
              .map((r) => r.name)
              .join(", ")}{" "}
            • {pack.rows.length} itens •{" "}
            {pack.rows.filter((r) => ids.has(r.id)).length} IDs repetidos
          </p>
          <p>
            Mesclar preserva itens locais de mesmo ID. Substituir remove também
            veículos fora deste arquivo.
          </p>
          <div className="wrap">
            <button onClick={() => run(() => apply(pack, true))}>
              Mesclar
            </button>
            <button className="danger" onClick={() => run(() => apply(pack))}>
              Substituir tudo
            </button>
          </div>
        </section>
      )}
      {!!cars.length && (
        <details>
          <summary>Importar e exportar CSV</summary>
          <select
            aria-label="Destino"
            value={target}
            onChange={(e) => {
              choose(e.target.value);
              stage([]);
            }}
          >
            {cars.map((c) => (
              <option value={c.id} key={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Registros"
            value={m}
            onChange={(e) => {
              kind(+e.target.value);
              stage([]);
              load([]);
            }}
          >
            {[1, 3, 5].map((i) => (
              <option key={i} value={i}>
                {names[i]}
              </option>
            ))}
          </select>
          <button
            onClick={() =>
              download(
                "\ufeff" +
                  Papa.unparse(
                    {
                      fields: cols,
                      data: rows
                        .filter((r) => r.car === target && r.m === m)
                        .map((r) =>
                          cols.map((k) =>
                            k === "Título"
                              ? r.name
                              : k === "Data"
                                ? br(r.date)
                                : displayData(r)[k] || "",
                          ),
                        ),
                    },
                    { delimiter: ";", escapeFormulae: true },
                  ),
                names[m] + ".csv",
                "text/csv",
              )
            }
          >
            Baixar CSV
          </button>
          <label>
            Importar com cabeçalhos
            <input
              type="file"
              accept=".csv"
              onChange={(e) => {
                const f = e.target.files?.[0];
                load([]);
                stage([]);
                if (f)
                  run(async () => {
                    const res = Papa.parse<Data>(await f.text(), {
                      header: true,
                      skipEmptyLines: "greedy",
                    });
                    if (res.errors.length || !res.data.length)
                      throw Error("Confira cabeçalho, linhas e delimitadores.");
                    load(res.data);
                    map(
                      Object.fromEntries(
                        cols.map((k) => [k, k in res.data[0] ? k : ""]),
                      ),
                    );
                  });
              }}
            />
          </label>
          {csv.length > 0 && (
            <>
              <p>
                {csv.length} linhas. Confira o mapeamento. Data e título
                obrigatórios. Valores em reais, datas DD/MM/AAAA, caixas
                marcadas com Sim.
              </p>
              {cols.map((k) => (
                <label key={k}>
                  {k}
                  <select
                    value={mapping[k]}
                    onChange={(e) => {
                      map({ ...mapping, [k]: e.target.value });
                      stage([]);
                    }}
                  >
                    <option value="">Ignorar</option>
                    {Object.keys(csv[0]).map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
              ))}
              <details>
                <summary>Revisar e corrigir linhas</summary>
                {csv.map((r, i) => (
                  <section key={i}>
                    <h3>Linha {i + 2}</h3>
                    {Object.keys(r).map((k) => (
                      <label key={k}>
                        {k}
                        <input
                          value={r[k]}
                          onChange={(e) => {
                            load(
                              csv.map((x, j) =>
                                i === j ? { ...x, [k]: e.target.value } : x,
                              ),
                            );
                            stage([]);
                          }}
                        />
                      </label>
                    ))}
                  </section>
                ))}
              </details>
              <button
                onClick={() =>
                  run(async () => {
                    const batch = csv.map((r, i) => {
                      try {
                        const get = (k: string) => r[mapping[k]] || "";
                        const d = Object.fromEntries(
                          cols.slice(2).map((k) => {
                            let x = get(k);
                            if (k.startsWith("@"))
                              x = x.split("/").reverse().join("-");
                            if (k.startsWith("?") && x) {
                              if (!/^(sim|não)$/i.test(x)) throw Error();
                              if (x.toLowerCase() === "não") x = "";
                            }
                            return [k, x];
                          }),
                        );
                        const a = {
                          ...fresh(m, target),
                          date: get("Data").split("/").reverse().join("-"),
                          name: get("Título"),
                          d: normalize(d),
                        };
                        parse({ version: 1, rows: [...rows, a] });
                        return a;
                      } catch {
                        throw Error("Revise linha " + (i + 2));
                      }
                    });
                    parse({ version: 1, rows: [...rows, ...batch] });
                    stage(batch);
                  })
                }
              >
                Validar linhas
              </button>
              {!!staged.length && (
                <>
                  <p>
                    {staged.length} novos registros. CSV cria novos IDs,
                    inclusive para repetições.
                  </p>
                  <button
                    onClick={() =>
                      run(async () => {
                        if (confirm("Adicionar todas as linhas?")) {
                          await save(staged);
                          done("CSV importado");
                        }
                      })
                    }
                  >
                    Confirmar importação
                  </button>
                </>
              )}
            </>
          )}
        </details>
      )}
      <details>
        <summary>Recuperação e exclusão</summary>
        <p>
          Uma cópia local é guardada antes de excluir ou restaurar, até a
          próxima operação. Exporte antes de prosseguir.
        </p>
        <button
          onClick={() =>
            run(async () => {
              const old = await db.undo.get("last");
              if (old) await apply(old);
              else alert("Sem cópia anterior.");
            })
          }
        >
          Recuperar cópia anterior
        </button>
        <button
          className="danger"
          onClick={() =>
            run(async () => {
              if (
                confirm(
                  "Exportar cópia preventiva e apagar inclusive o histórico de recuperação?",
                )
              ) {
                await exportDataFull();
                if (
                  confirm(
                    "Verifique se o download foi salvo. Apagar definitivamente?",
                  )
                ) {
                  await db.transaction(
                    "rw",
                    db.rows,
                    db.prefs,
                    db.undo,
                    async () => {
                      await db.rows.clear();
                      await db.prefs.clear();
                      await db.undo.clear();
                    },
                  );
                  done("Dados removidos");
                }
              }
            })
          }
        >
          Apagar todos os dados
        </button>
      </details>
    </fieldset>
  );
  async function exportDataFull() {
    const s = JSON.stringify({
      version: 1,
      rows,
      prefs: { ...p, lock: undefined },
    });
    download(pass ? await encrypt(s, pass) : s, "preventivo.json");
  }
}
