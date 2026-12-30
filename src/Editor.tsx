import { DateField } from "./DateField";
import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Paperclip,
  Star,
  Trash2,
  Plus,
} from "lucide-react";
import {
  fresh,
  keys,
  preset,
  plus,
  type Row,
  type Layout,
  type Data,
} from "./model";
import { profiles, icons, names, options, title, label } from "./modules";
import { cents, cost, money, unit } from "./calc";
import { save, type Pref } from "./db";
import { attach } from "./files";
export type Common = {
  p: Pref;
  pref: (p: Partial<Pref>) => Promise<void>;
  rows: Row[];
  car: Row;
  done: (msg: string) => void;
};
export function Config({
  l,
  set,
  rows,
  p,
  pref,
}: Pick<Common, "rows" | "p" | "pref"> & {
  l: Layout;
  set: (l: Layout) => void;
}) {
  const change = (v: Partial<Layout>) => set({ ...l, ...v });
  return (
    <>
      <label>
        Aplicar perfil ou copiar configuração
        <select
          value=""
          onChange={(e) => {
            const x = e.target.value;
            if (x)
              set(
                rows.find((r) => r.id === x)?.layout ||
                  p.models[x] ||
                  preset(x),
              );
          }}
        >
          <option value="">Escolher…</option>
          {[...Object.keys(profiles), ...Object.keys(p.models)].map((x) => (
            <option key={x}>{x}</option>
          ))}
          {rows
            .filter((r) => !r.m)
            .map((r) => (
              <option value={r.id} key={r.id}>
                Copiar de {r.name}
              </option>
            ))}
        </select>
      </label>
      <div className="line">
        <label>
          Início
          <select
            value={l.home}
            onChange={(e) => change({ home: +e.target.value })}
          >
            <option value={-1}>Painel</option>
            {l.visible.map((i) => (
              <option key={i} value={i}>
                {names[i]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Destaque
          <input
            type="color"
            value={l.color || p.color || "#48edce"}
            onChange={(e) => change({ color: e.target.value })}
          />
        </label>
      </div>
      {(["compact", "private", "charts"] as const).map((k, i) => (
        <label key={k}>
          <input
            type="checkbox"
            checked={l[k]}
            onChange={() => change({ [k]: !l[k] })}
          />
          {["Visual compacto", "Ocultar valores", "Mostrar gráficos"][i]}
        </label>
      ))}
      <p>
        Ocultar preserva dados e cálculos, inclusive custos. Alertas ativos
        continuam na agenda global. A ordem abaixo define o painel.
      </p>
      {l.order.map((m, i) => {
        const Icon = icons[m];
        function move(n: number) {
          const order = [...l.order];
          order.splice(i, 1);
          order.splice(i + n, 0, m);
          change({ order });
        }
        return (
          <section className="block" key={m}>
            <div className="line">
              <Icon />
              <strong>{names[m]}</strong>
              {[-1, 1].map((n) => (
                <button
                  type="button"
                  key={n}
                  disabled={i + n < 0 || i + n >= l.order.length}
                  aria-label={n < 0 ? "Subir" : "Descer"}
                  onClick={() => move(n)}
                >
                  {n < 0 ? <ArrowUp /> : <ArrowDown />}
                </button>
              ))}
            </div>
            <div className="wrap">
              {(["visible", "cards", "fav", "alerts"] as const).map((k, j) => (
                <label key={k}>
                  <input
                    type="checkbox"
                    checked={l[k].includes(m)}
                    onChange={() =>
                      change({
                        [k]: l[k].includes(m)
                          ? l[k].filter((x) => x !== m)
                          : [...l[k], m],
                      })
                    }
                  />
                  {["Visível", "Cartão", "Favorito", "Alertas"][j]}
                </label>
              ))}
            </div>
          </section>
        );
      })}
      <div className="wrap">
        <button type="button" onClick={() => set(preset(p.profile))}>
          Restaurar padrão
        </button>
        <button
          type="button"
          onClick={async () => {
            const x = prompt("Nome do modelo")?.trim();
            if (x && !(x in profiles) && !(x in p.models)) {
              await pref({ models: { ...p.models, [x]: l } });
              alert("Modelo salvo");
            }
          }}
        >
          Salvar como modelo
        </button>
      </div>
    </>
  );
}
export const displayData = (r: Row) =>
  Object.fromEntries(
    Object.entries(r.d).map(([k, x]) => [
      k,
      k.startsWith("$") && x ? (+x / 100).toFixed(2).replace(".", ",") : x,
    ]),
  );
export const normalize = (d: Data) =>
  Object.fromEntries(
    Object.entries(d)
      .filter(([, x]) => x.trim())
      .map(([k, x]) => [
        k,
        k.startsWith("$")
          ? cents(x)
          : k.startsWith("#")
            ? x.replace(",", ".")
            : x.trim(),
      ]),
  );
export function Editor(
  props: Common & {
    initial: Row;
    editing: boolean;
    remove: (r: Row) => void;
    onSave: (r: Row) => void;
    tech?: boolean;
  },
) {
  const { initial, editing, rows, p, pref, tech } = props;
  const [r, set] = useState({ ...initial, d: displayData(initial) }),
    [busy, wait] = useState(false),
    [original, keep] = useState(initial.m === 7),
    [template, model] = useState(false),
    [renew, select] = useState(""),
    [extra, field] = useState(""),
    [kind, type] = useState("Texto");
  const { m, d, files } = r,
    local = rows
      .filter((a) => a.car === r.car)
      .sort((a, b) => b.date.localeCompare(a.date) || b.created - a.created);
  const update = (v: Partial<Row>) => set((old) => ({ ...old, ...v }));
  const put = (k: string, x: string) => update({ d: { ...d, [k]: x } });
  const list = keys(m);
  if (list.includes("#Km") && !list.includes("Justificativa"))
    list.push("Justificativa");
  if ([1, 3, 5, 6, 7, 8, 9, 10, 12, 16].includes(m))
    list.push("?Já contabilizado");
  if (
    [1, 3, 5, 6, 7, 8, 9, 10].includes(m) &&
    props.car.layout?.visible.includes(12)
  )
    list.push("?Profissional");
  const custom = Object.keys(d).filter((k) => !list.includes(k));
  function input(k: string) {
    const name = label(k),
      v = d[k] || "",
      choices =
        (r.choices?.[k] || p.categories?.[k] || options[k])?.split("|") || [],
      ref = k === "!Contato" ? 17 : k === "!Serviço" ? 1 : 6;
    const suggestions = [
      ...new Set([...choices, ...local.map((x) => x.d[k]).filter(Boolean)]),
    ].slice(0, 60);
    const id = "list" + list.indexOf(k);
    return (
      <label key={k} className={k.startsWith("~") ? "wide" : ""}>
        {k.startsWith("?") ? (
          <>
            <input
              type="checkbox"
              checked={!!v}
              onChange={(e) => put(k, e.target.checked ? "Sim" : "")}
            />
            {name === "Completo"
              ? "Tanque ou carga completa"
              : name === "Profissional"
                ? "Incluir este gasto no resultado profissional"
                : name}
          </>
        ) : (
          <>
            {k === "#Km"
              ? m === 16
                ? "Km final"
                : "Quilometragem (km)"
              : k === "#Quantidade" && m === 3
                ? "Quantidade (" + unit(r) + ")"
                : name + (k.startsWith("$") ? " (R$)" : "")}
            {k.startsWith("!") ? (
              <select value={v} onChange={(e) => put(k, e.target.value)}>
                <option value="">Selecionar…</option>
                {local
                  .filter((x) => x.m === ref)
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name} {x.date.split("-").reverse().join("/")}
                    </option>
                  ))}
              </select>
            ) : k.startsWith("~") ? (
              <textarea value={v} onChange={(e) => put(k, e.target.value)} />
            ) : choices.length &&
              ![
                "Sistema",
                "Categoria",
                "Posição",
                "Compromisso",
                "Tipo",
                "Documento",
                "Ramo",
              ].includes(k) ? (
              <select value={v} onChange={(e) => put(k, e.target.value)}>
                <option value="">Não informado</option>
                {choices.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            ) : k.startsWith("@") ? (
              <DateField value={v} change={(x) => put(k, x)} />
            ) : (
              <>
                <input
                  type="text"
                  inputMode={"#$".includes(k[0]) ? "decimal" : undefined}
                  placeholder={
                    k === "Justificativa"
                      ? "Correção de leitura"
                      : k === "$Total"
                        ? "Automático se detalhado"
                        : choices.length
                          ? "Escolha ou digite"
                          : undefined
                  }
                  list={id}
                  value={v}
                  onChange={(e) => put(k, e.target.value)}
                />
                <datalist id={id}>
                  {suggestions.map((a) => (
                    <option key={a} value={a} />
                  ))}
                </datalist>
              </>
            )}
          </>
        )}
      </label>
    );
  }
  async function submit() {
    wait(true);
    try {
      const clean = {
          ...Object.fromEntries(custom.map((k) => [k, ""])),
          ...normalize(d),
        },
        next = {
          ...r,
          d: clean,
          name:
            r.name.trim() ||
            [d.Marca, d.Modelo].filter(Boolean).join(" ") ||
            (!m ? "" : d.Categoria || d.Combustível || d.Documento || title(m)),
        };
      if (!next.name) throw Error("Informe o apelido, a marca ou o modelo.");
      const batch = [next],
        plan = local.find((x) => x.id === renew);
      if (plan) {
        const a = { ...plan.d };
        if (+a["#Intervalo em dias"])
          a["@Vencimento"] = plus(r.date, +a["#Intervalo em dias"]);
        else delete a["@Vencimento"];
        if (+a["#Intervalo em km"]) {
          if (!clean["#Km"]) throw Error("Informe a leitura para renovar.");
          a["#Km limite"] = String(+clean["#Km"] + +a["#Intervalo em km"]);
        } else delete a["#Km limite"];
        delete a["?Concluído"];
        if (!a["@Vencimento"] && !a["#Km limite"]) a["?Concluído"] = "Sim";
        batch.push({ ...plan, d: a });
      }
      await save(batch);
      if (!m && !editing && navigator.storage?.persist)
        void navigator.storage.persist().catch(() => false);
      if (template)
        await pref({
          forms: [
            ...p.forms,
            {
              ...fresh(m, r.car),
              choices: r.choices,
              name: next.name,
              d: Object.fromEntries(
                Object.entries(clean).filter(
                  ([k]) =>
                    !k.startsWith("!") && k !== "#Km" && !k.startsWith("@"),
                ),
              ),
            },
          ],
        });
      props.onSave(next);
    } catch (e) {
      alert(
        e instanceof Error
          ? e.message
          : "Erro ao salvar. Confira o espaço disponível.",
      );
    } finally {
      wait(false);
    }
  }
  let preview;
  try {
    preview = cost({ ...r, d: normalize(d) });
  } catch {}
  const limit = m === 3 ? 6 : m === 0 ? 5 : 4;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      {m > 0 && !editing && p.forms.some((x) => x.m === m) && (
        <label>
          Usar modelo
          <select
            onChange={(e) => {
              const x = p.forms.find((a) => a.id === e.target.value);
              if (x)
                update({ name: x.name, d: displayData(x), choices: x.choices });
            }}
          >
            <option value="">Selecionar</option>
            {p.forms
              .filter((x) => x.m === m)
              .map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
          </select>
        </label>
      )}
      <div className="grid">
        <label className={m ? "" : "wide"}>
          {m === 0
            ? "Apelido do veículo"
            : m === 10 || m === 17
              ? "Nome"
              : "Título"}
          <input
            placeholder={
              !m ? "Ex. Meu carro" : m === 1 ? "Ex. Troca de óleo" : title(m)
            }
            value={r.name}
            onChange={(e) => update({ name: e.target.value })}
          />
        </label>
        <label>
          {!m
            ? "Data da leitura"
            : m === 6 || m === 10
              ? "Instalação"
              : m === 7
                ? "Emissão"
                : "Data"}
          <DateField
            required
            value={r.date}
            change={(date) => update({ date })}
          />
        </label>
        {list.slice(0, limit).map(input)}
      </div>
      {!m && !editing && (
        <label>
          Perfil de módulos
          <select
            defaultValue={p.profile}
            onChange={(e) =>
              update({
                layout: p.models[e.target.value] || preset(e.target.value),
              })
            }
          >
            {[...Object.keys(profiles), ...Object.keys(p.models)].map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </label>
      )}
      {[1, 6, 7, 8, 9, 10, 12, 16, 5].includes(m) && (
        <p>
          Informe apenas custos novos. Vínculos com serviços e “Já
          contabilizado” excluem o valor dos gastos. O total manual substitui a
          soma dos itens.
        </p>
      )}
      {m === 3 && (
        <p>
          Informe o preço por unidade com até seis casas decimais. Com
          quantidade e preço, deixe o total vazio para calcular. Use a caixa de
          carga completa somente quando atingir o mesmo nível de referência.
        </p>
      )}
      {m === 2 && (
        <p>
          Vale o primeiro limite atingido. Antecedência padrão de 7 dias e 500
          km, ajustável abaixo. Defina intervalos conforme sua fonte.
        </p>
      )}
      <details open={tech}>
        <summary>
          {m ? "Mais detalhes" : "Dados adicionais e ficha técnica"}
        </summary>
        <div className="grid">{list.slice(limit).map(input)}</div>
      </details>
      {m === 1 && props.car.layout?.visible.includes(2) && (
        <label>
          Concluir e renovar preventiva
          <select value={renew} onChange={(e) => select(e.target.value)}>
            <option value="">Não atualizar</option>
            {local
              .filter((x) => x.m === 2)
              .map((x) => (
                <option value={x.id} key={x.id}>
                  {x.name}
                </option>
              ))}
          </select>
          Somente limites com intervalo serão renovados.
        </label>
      )}
      {!m && !editing && (
        <details>
          <summary>Personalizar módulos</summary>
          <Config
            {...props}
            l={r.layout!}
            set={(layout) => update({ layout })}
          />
        </details>
      )}
      <details open={!!custom.length}>
        <summary>Campos personalizados</summary>
        {custom.map((k) => (
          <div className="line" key={k}>
            {input(k)}
            <button
              type="button"
              aria-label="Remover campo"
              onClick={() => {
                const v = { ...d };
                delete v[k];
                update({ d: v });
              }}
            >
              <Trash2 />
            </button>
          </div>
        ))}
        <div className="line">
          <input
            aria-label="Novo campo"
            placeholder="Nome do campo"
            value={extra}
            onChange={(e) => field(e.target.value)}
          />
          <select
            aria-label="Tipo de campo"
            value={kind}
            onChange={(e) => type(e.target.value)}
          >
            {[
              "Texto",
              "Número",
              "Data",
              "Dinheiro",
              "Checklist",
              "Seleção",
            ].map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
          <button
            type="button"
            aria-label="Criar campo"
            onClick={() => {
              const k =
                (
                  {
                    Número: "#",
                    Data: "@",
                    Dinheiro: "$",
                    Checklist: "?",
                    Seleção: "",
                  } as Data
                )[kind] || "";
              if (extra.trim()) {
                const key = k + "• " + extra.trim();
                if (kind === "Seleção")
                  update({
                    choices: {
                      ...r.choices,
                      [key]: prompt("Opções separadas por |") || "",
                    },
                  });
                put(key, d[key] || "");
                field("");
              }
            }}
          >
            <Plus />
          </button>
        </div>
      </details>
      <label className="upload">
        <Paperclip /> {m ? "Anexar arquivos" : "Adicionar fotos e arquivos"}
        <input
          type="file"
          multiple
          accept="image/*,application/pdf,audio/*,video/*"
          disabled={busy}
          onChange={async (e) => {
            wait(true);
            try {
              update({
                files: [
                  ...files,
                  ...(await Promise.all(
                    Array.from(e.target.files || []).map((f) =>
                      attach(f, original),
                    ),
                  )),
                ],
              });
            } catch {
              alert("Não foi possível ler o arquivo. Tente outro formato.");
            } finally {
              wait(false);
            }
          }}
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={original}
          onChange={(e) => keep(e.target.checked)}
        />
        Preservar originais ao anexar
      </label>
      {files.map((f, i) => (
        <div className="line" key={i}>
          {f.url.startsWith("data:image") && (
            <img width="62" src={f.url} alt="" />
          )}
          <a download={f.name} href={f.url}>
            {f.name}
          </a>
          <button
            type="button"
            aria-label="Tornar principal"
            onClick={() =>
              update({ files: [f, ...files.filter((x) => x !== f)] })
            }
          >
            <Star fill={i ? "none" : "currentColor"} />
          </button>
          <button
            type="button"
            aria-label="Excluir anexo"
            onClick={() => {
              if (confirm("Remover ao salvar?"))
                update({ files: files.filter((x) => x !== f) });
            }}
          >
            <Trash2 />
          </button>
        </div>
      ))}
      {m > 0 && (
        <label>
          <input
            type="checkbox"
            checked={template}
            onChange={(e) => model(e.target.checked)}
          />
          Salvar também como modelo
        </label>
      )}
      {preview != null && <p>Gasto contabilizado • {money(preview)}</p>}
      <div className="line sticky">
        {editing && (
          <button
            type="button"
            aria-label="Excluir"
            className="danger"
            onClick={() => props.remove(initial)}
          >
            <Trash2 />
          </button>
        )}
        <button className="primary grow" disabled={busy}>
          {busy
            ? "Aguarde…"
            : editing
              ? "Salvar alterações"
              : m
                ? "Salvar registro"
                : "Salvar veículo"}
        </button>
      </div>
    </form>
  );
}
