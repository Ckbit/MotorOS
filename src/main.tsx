import {
  useState,
  useEffect,
  useRef,
  lazy,
  Suspense,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import { useLiveQuery } from "dexie-react-hooks";
import { useRegisterSW } from "virtual:pwa-register/react";
import {
  House,
  History,
  CalendarDays,
  Ellipsis,
  Search,
  Settings,
  Plus,
  ArrowRight,
  CarFront,
  SlidersHorizontal,
  CloudDownload,
  ShieldCheck,
  ChevronRight,
  X,
  ArrowLeft,
  Star,
  Grid2X2,
  List,
  PenLine,
  Check,
  Lock,
  ChartNoAxesCombined,
  BookOpen,
  Database,
  Bell,
  CircleHelp,
} from "lucide-react";
import "./style.css";
import { db, defaults, save, type Pref } from "./db";
import {
  fresh,
  br,
  preset,
  readings,
  sort,
  today,
  visible,
  type Row,
} from "./model";
import {
  options as categories,
  names,
  icons,
  title,
  moduleOf,
  profiles,
} from "./modules";
import { Config, Editor } from "./Editor";
import { due, money, num, status, consumption, financial } from "./calc";
import { decrypt, encrypt } from "./files";
import { Timeline, Agenda, Summary, Report, Compare, Details } from "./Views";
const Transfer = lazy(() => import("./Transfer"));
const panels: Record<string, string> = {
  pick: "Adicionar registro",
  setup: "Preferências",
  config: "Personalizar painel",
  backup: "Backup e dados",
  find: "Pesquisa global",
  help: "Como usar o MotorOS",
  more: "Mais opções",
  compare: "Comparador",
  modules: "Módulos do veículo",
  demo: "Explorar demonstração",
  notifications: "Alertas",
  welcome: "Configuração rápida",
};
const photo = (r: Row) =>
  r.files.find((f) => f.url.startsWith("data:image"))?.url;
const desc = (r: Row) =>
  [r.d.Marca, r.d.Modelo, r.d.Versão, r.d["#Ano-modelo"]]
    .filter(Boolean)
    .join(" ");
function Sheet({
  close,
  heading,
  children,
}: {
  close: () => void;
  heading: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={heading}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <article>
        <div className="line head">
          <h2>{heading}</h2>
          <button aria-label="Fechar" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </article>
    </dialog>
  );
}
function App() {
  const data = useLiveQuery(async () => ({
    rows: await db.rows.toArray(),
    p: (await db.prefs.get("user")) || defaults,
  }));
  const { rows = [], p = defaults } = data || {};
  const [id, choose] = useState(""),
    [page, go] = useState(-2),
    [panel, open] = useState(""),
    [item, set] = useState(fresh()),
    [layout, configure] = useState(preset()),
    [q, search] = useState(""),
    [arch, archive] = useState(false),
    [list, mode] = useState(false),
    [order, orderBy] = useState("Favoritos"),
    [toast, tell] = useState(""),
    [unlocked, unlock] = useState(""),
    [pass, password] = useState(""),
    [system, theme] = useState(
      matchMedia("(prefers-color-scheme: light)").matches,
    ),
    [, tick] = useState(today());
  const {
    needRefresh: [refresh],
    updateServiceWorker,
    offlineReady: [ready],
  } = useRegisterSW();
  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: light)"),
      sync = () => theme(mq.matches);
    mq.addEventListener("change", sync);
    const t = setInterval(() => tick(today()), 30000);
    return () => {
      mq.removeEventListener("change", sync);
      clearInterval(t);
    };
  }, []);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => tell(""), 2800);
      return () => clearTimeout(t);
    }
  }, [toast]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page, id]);
  const cars = rows
    .filter((x) => !x.m)
    .sort((a, b) =>
      order === "Nome"
        ? a.name.localeCompare(b.name)
        : order === "Recentes"
          ? b.created - a.created
          : Number(b.id === p.main) - Number(a.id === p.main) ||
            Number(!!b.star) - Number(!!a.star) ||
            a.created - b.created,
    );
  const car =
      cars.find((r) => r.id === id) ||
      cars.find((r) => r.id === p.main) ||
      cars[0] ||
      fresh(),
    l = car.layout!,
    local = rows
      .filter((x) => x.car === car.id)
      .sort(sort)
      .reverse(),
    records = local.filter((x) => x.m),
    shown = records.filter((r) => visible(r, l)),
    mods = l.order.filter((i) => l.visible.includes(i)),
    modules = mods.filter((m) => m !== 0 && m !== 15);
  const light = p.theme === "Claro" || (p.theme === "Automático" && system);
  const accent =
    (page !== -2 && l.color) || p.color || (light ? "#007663" : "#50e6c3");
  useEffect(() => {
    document.documentElement.classList.toggle("light", light);
    document.documentElement.style.setProperty("--accent", accent);
    const rgb = [1, 3, 5].map((i) => parseInt(accent.slice(i, i + 2), 16));
    document.documentElement.style.setProperty(
      "--ink",
      rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114 > 145
        ? "#071410"
        : "#fff",
    );
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", light ? "#f4f6f7" : "#0b0d10");
  }, [light, accent]);
  if (!data) return <main>Carregando MotorOS…</main>;
  async function pref(x: Partial<Pref>) {
    await db.transaction("rw", db.prefs, async () => {
      const old = await db.prefs.get("user");
      await db.prefs.put({ ...(old || defaults), ...x }, "user");
    });
  }
  if (p.lock && unlocked !== p.lock)
    return (
      <main>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await decrypt(p.lock!, pass);
              unlock(p.lock!);
              password("");
            } catch {
              alert("Senha incorreta");
            }
          }}
        >
          <h1>MotorOS</h1>
          <label>
            Senha local
            <input
              type="password"
              value={pass}
              onChange={(e) => password(e.target.value)}
            />
          </label>
          <button className="primary">
            <Lock />
            Desbloquear
          </button>
        </form>
      </main>
    );
  const close = () => {
    if (panel !== "edit" || confirm("Descartar alterações não salvas?"))
      open("");
  };
  function done(msg: string) {
    open("");
    tell(msg);
  }
  function nav(n: number, c = car) {
    choose(c.id);
    go(n);
    open("");
  }
  function enter(c: Row) {
    nav(c.layout!.visible.includes(c.layout!.home) ? c.layout!.home : -1, c);
  }
  function edit(r: Row) {
    set(r);
    open("edit");
  }
  function add(m: number, c = car) {
    if (!m && cars.some((c) => c.demo)) {
      open("demo");
      return;
    }
    const next = fresh(
      m,
      m ? c.id : "",
      p.models[p.profile] || preset(p.profile),
    );
    if (m === 3) {
      const x =
        c.d.Habitual ||
        rows
          .filter((a) => a.car === c.id && a.m === 3)
          .sort(sort)
          .at(-1)?.d.Combustível;
      if (x) next.d.Combustível = x;
    }
    edit(next);
  }
  function view(r: Row) {
    if (!r.m) enter(r);
    else {
      set(r);
      open("detail");
    }
  }
  function config() {
    configure(l);
    open("config");
  }
  async function remove(r: Row) {
    if (
      !confirm(
        "Excluir " +
          r.name +
          (r.m ? "?" : " e todo o histórico?") +
          " Uma cópia preventiva local ficará em Backup até a próxima operação destrutiva.",
      )
    )
      return;
    try {
      await save(
        [],
        r.m ? [r.id] : rows.filter((x) => x.car === r.id).map((x) => x.id),
      );
      if (!r.m) {
        nav(-2);
        if (r.demo)
          await pref({ forms: p.forms.filter((f) => f.car !== r.id) });
      }
      done("Excluído • cópia em Backup");
    } catch (e) {
      alert(String(e));
    }
  }
  const common = { rows, car, p, pref, done };
  const latest = new Map<string, Row>();
  for (const x of readings(rows)) latest.set(x.car, x);
  const km = (c: Row) => latest.get(c.id);
  const last = km(car),
    mileage = last ? +last.d["#Km"] : undefined;
  const byId = new Map(cars.map((c) => [c.id, c]));
  const live = rows.filter((r) => {
    const c = byId.get(r.car);
    return (
      r.m &&
      c?.layout?.alerts.includes(moduleOf(r.m)) &&
      !["Arquivado", "Vendido"].includes(c.d.Situação) &&
      (due(r) || r.d["#Km limite"]) &&
      !["Concluída", "Suspensa"].includes(status(r))
    );
  });
  const alerts = live.filter((r) => {
    const x = km(byId.get(r.car)!);
    return ["Vencida", "Próxima"].includes(
      status(r, x ? +x.d["#Km"] : undefined),
    );
  });
  const visibleCars = cars.filter(
    (x) =>
      arch === ["Arquivado", "Vendido"].includes(x.d.Situação) &&
      [x.name, desc(x), x.d.Placa]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  function links(items: [typeof House, string, () => void, string?][]) {
    return (
      <div className="tiles">
        {items.map(([Icon, name, action, sub]) => (
          <button key={name} onClick={action}>
            <i>
              <Icon />
            </i>
            <strong>
              {name}
              {sub && <small>{sub}</small>}
            </strong>
            <ChevronRight />
          </button>
        ))}
      </div>
    );
  }
  const selector = !!cars.length && (
    <select
      className="switch"
      aria-label="Trocar veículo"
      value={car.id}
      onChange={(e) => {
        const c = cars.find((a) => a.id === e.target.value)!;
        if (page === -3 || panel === "pick" || panel === "modules")
          choose(c.id);
        else enter(c);
      }}
    >
      {cars.map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
        </option>
      ))}
    </select>
  );
  const navs = [
    ["Garagem", House, -2],
    ["Histórico", History, -3],
    ["Adicionar", Plus, -5],
    ["Agenda", CalendarDays, -4],
    ["Mais", Ellipsis, -6],
  ] as const;
  const navigation = (
    <nav>
      {navs.map(([name, Icon, n]) => (
        <button
          key={n}
          className={
            n === -5
              ? "add"
              : page === n || (n === -2 && page >= -1)
                ? "selected"
                : ""
          }
          onClick={() =>
            n === -6
              ? open("more")
              : n === -5
                ? cars.length
                  ? open("pick")
                  : add(0)
                : nav(n)
          }
        >
          <Icon />
          {name}
        </button>
      ))}
    </nav>
  );
  const isEdit = rows.some((a) => a.id === item.id),
    mask = p.mask || l.private;
  const options = (
    <>
      <label>
        Seu nome
        <input
          defaultValue={p.name}
          onBlur={(e) => pref({ name: e.target.value })}
        />
      </label>
      <label>
        Tema
        <select
          value={p.theme}
          onChange={(e) => pref({ theme: e.target.value as Pref["theme"] })}
        >
          {["Escuro", "Claro", "Automático"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label>
        Cor de destaque
        <input
          type="color"
          value={p.color || accent}
          onChange={(e) => pref({ color: e.target.value })}
        />
      </label>
      <label>
        Perfil padrão
        <select
          value={p.profile}
          onChange={(e) => pref({ profile: e.target.value })}
        >
          {[...Object.keys(profiles), ...Object.keys(p.models)].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
    </>
  );
  const garage = (
    <>
      <div className="line heading">
        <h1>Minha garagem</h1>
        {cars.length ? (
          <button className="primary" onClick={() => add(0)}>
            <Plus />
            Novo veículo
          </button>
        ) : (
          <button
            aria-label="Configuração rápida"
            className="quiet"
            onClick={() => open("welcome")}
          >
            <SlidersHorizontal />
            Configuração rápida
          </button>
        )}
      </div>
      {!cars.length ? (
        <>
          <section className="hero">
            <div>
              <span className="eyebrow">
                <span /> BEM-VINDO
                {p.name ? " • " + p.name.toUpperCase() : " AO MOTOROS"}
              </span>
              <h2>
                Seu veículo.
                <br />
                Seu controle<span>.</span>
              </h2>
              <p>Manutenções, gastos e lembretes em um só lugar.</p>
              <button className="primary" onClick={() => add(0)}>
                <Plus />
                Cadastrar veículo
              </button>
            </div>
          </section>
          <div className="line section">
            <h2>Acesso rápido</h2>
          </div>
          {links([
            [CarFront, "Demonstração", () => open("demo"), "Explorar exemplo"],
            [
              CloudDownload,
              "Restaurar backup",
              () => open("backup"),
              "Importar dados",
            ],
            [
              BookOpen,
              "Primeiros passos",
              () => open("help"),
              "Guia do MotorOS",
            ],
          ])}
        </>
      ) : (
        <>
          <div className="line tools">
            <input
              type="search"
              placeholder="Pesquisar veículos"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
            <select
              aria-label="Ordenar"
              value={order}
              onChange={(e) => orderBy(e.target.value)}
            >
              {["Favoritos", "Nome", "Recentes"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <button aria-label="Alternar lista" onClick={() => mode(!list)}>
              {list ? <Grid2X2 /> : <List />}
            </button>
          </div>
          <label>
            <input
              type="checkbox"
              checked={arch}
              onChange={() => archive(!arch)}
            />
            Arquivados e vendidos
          </label>
          <div className={list ? "" : "cars"}>
            {visibleCars.map((c) => (
              <section
                className={"vehicle " + (list ? "horizontal" : "")}
                key={c.id}
              >
                <button
                  className="star"
                  aria-label="Favoritar"
                  onClick={() => save([{ ...c, star: !c.star }])}
                >
                  <Star fill={c.star ? "currentColor" : "none"} />
                </button>
                <button className="cover" onClick={() => enter(c)}>
                  {photo(c) ? (
                    <img src={photo(c)} alt={c.name} />
                  ) : (
                    <div className="placeholder">
                      <CarFront />
                    </div>
                  )}
                  <div>
                    <small>
                      {c.demo
                        ? "DEMONSTRAÇÃO"
                        : p.main === c.id
                          ? "PRINCIPAL"
                          : c.d.Situação || c.d.Veículo}
                    </small>
                    <h2>{c.name}</h2>
                    {desc(c)}
                    {c.layout!.visible.includes(4) && km(c) && (
                      <small>{num(+km(c)!.d["#Km"], " km")}</small>
                    )}
                  </div>
                </button>
              </section>
            ))}
          </div>
          {!visibleCars.length && <p>Nenhum veículo nesta seleção.</p>}
        </>
      )}
    </>
  );
  function summary(m: number) {
    const x = records.filter((r) => r.m === m),
      r = x[0];
    if (m === 0) return desc(car) || "Especificações";
    if (m === 4 && last) return num(mileage, " km") + " • " + br(last.date);
    if (m === 5 && !mask) {
      const stats = financial(local);
      return stats.Desembolso === "Não informado"
        ? "Sem gastos registrados"
        : (stats["Mês atual"] !== "Não informado"
            ? stats["Mês atual"] + " no mês • "
            : "") +
            stats.Desembolso +
            " acumulado" +
            (stats["Custo operacional / km"] !== "Não informado"
              ? " • " + stats["Custo operacional / km"] + "/km"
              : "");
    }
    if (m === 4 && !last) return "Sem leitura";
    if (m === 14 && !mask && !r && car.d.$Estimativa)
      return money(+car.d.$Estimativa) + " • " + br(car.date);
    if (m === 15) return "Preparar PDF";
    if (!r) return "Sem registros";
    if (m === 3) return br(r.date) + " • " + consumption(local);
    if (m === 8)
      return x.filter((a) => a.d.Estado !== "Resolvido").length + " em aberto";
    if (m === 2 || m === 7) {
      const a =
        x.find((a) => status(a, mileage) === "Vencida") ||
        x.find((a) => status(a, mileage) === "Próxima") ||
        r;
      return (
        a.name + " • " + status(a, mileage) + (due(a) ? " • " + br(due(a)) : "")
      );
    }
    if (m === 14 && !mask) return money(+r.d.$Estimativa) + " • " + br(r.date);
    return r.name + " • " + br(r.date);
  }
  const dash = (
    <>
      {car.demo && (
        <button onClick={() => remove(car)}>Remover demonstração</button>
      )}
      <section className="vehicle horizontal feature">
        {photo(car) ? (
          <img src={photo(car)} alt="" />
        ) : (
          <div className="placeholder">
            <CarFront />
          </div>
        )}
        <div>
          <small>{car.demo ? "DEMONSTRAÇÃO" : car.d.Veículo}</small>
          <h1>{car.name}</h1>
          <p>{desc(car)}</p>
          <div className="wrap">
            <button onClick={() => edit(car)}>
              <PenLine />
              Editar
            </button>
            <button onClick={config}>
              <SlidersHorizontal />
              Personalizar
            </button>
          </div>
        </div>
      </section>
      <div className="wrap section">
        {mods
          .filter((m) => l.fav.includes(m))
          .map((m) => (
            <button key={m} onClick={() => (m && m !== 15 ? add(m) : nav(m))}>
              {m && m !== 15 ? <Plus /> : null}
              {names[m]}
            </button>
          ))}
        <button onClick={() => open("modules")}>
          <Grid2X2 />
          Módulos
        </button>
      </div>
      <div className={"tiles " + (l.compact ? "compact" : "")}>
        {mods
          .filter((m) => l.cards.includes(m))
          .map((m) => {
            const Icon = icons[m];
            return (
              <button key={m} onClick={() => nav(m)}>
                <i>
                  <Icon />
                </i>
                <strong>
                  {names[m]}
                  {!l.compact && <small>{summary(m)}</small>}
                </strong>
                <ChevronRight />
              </button>
            );
          })}
      </div>
      {mods.includes(2) && (
        <details>
          <summary>Situação dos sistemas</summary>
          <Summary {...common} rows={shown} m={-1} km={mileage} mask={mask} />
        </details>
      )}
    </>
  );
  return (
    <>
      <header>
        <div>
          <button className="logo" onClick={() => nav(-2)}>
            <svg viewBox="0 0 52 26" fill="currentColor">
              <path d="M0 25 12 1h8L8 25zm12 0L24 1h8L20 25zm12 0L36 1h9l6 24h-9l-3-12-6 12z" />
            </svg>
            Motor<span>OS</span>
          </button>
          {navigation}
          <aside>
            <button aria-label="Pesquisar" onClick={() => open("find")}>
              <Search />
            </button>
            <button aria-label="Alertas" onClick={() => open("notifications")}>
              <Bell />
              {!!alerts.length && <b />}
            </button>
            <button aria-label="Preferências" onClick={() => open("setup")}>
              <Settings />
            </button>
          </aside>
        </div>
      </header>
      <main>
        {refresh && (
          <button onClick={() => updateServiceWorker(true)}>
            Atualização disponível • recarregar
          </button>
        )}
        {page === -2 ? (
          garage
        ) : (
          <>
            {page !== -4 && (
              <div className="line section">
                <button onClick={() => nav(page >= 0 ? -1 : -2)}>
                  <ArrowLeft />
                  {page >= 0 ? "Painel" : "Garagem"}
                </button>
                {selector}
              </div>
            )}
            {page === -1 ? (
              dash
            ) : page === -4 ? (
              <Agenda rows={live} cars={cars} view={view} all={rows} />
            ) : (
              <>
                <div className="line heading">
                  <h1>{page === -3 ? "Histórico" : names[page]}</h1>
                  {cars.length > 0 && page !== 15 && (
                    <button
                      className="primary"
                      onClick={() =>
                        page === -3
                          ? open("pick")
                          : page === 0
                            ? edit(car)
                            : add(page)
                      }
                    >
                      {page === 0 ? <PenLine /> : <Plus />}
                      {page === 0 ? "Editar" : "Adicionar"}
                    </button>
                  )}
                </div>
                {!cars.length ? (
                  <button onClick={() => add(0)}>Cadastrar veículo</button>
                ) : page === 0 ? (
                  <Details r={car} rows={local} mask={mask} />
                ) : page === 15 ? (
                  <Report car={car} rows={records} p={p} pref={pref} />
                ) : (
                  <>
                    {page === 6 && (
                      <button onClick={() => add(18)}>
                        Registrar rodízio ou evento
                      </button>
                    )}
                    <Timeline
                      key={car.id + page}
                      {...common}
                      rows={
                        page === -3
                          ? shown
                          : page === 5 || page === 4
                            ? local
                            : page === 12
                              ? records.filter(
                                  (x) =>
                                    x.m === 12 ||
                                    x.d["?Profissional"] ||
                                    (x.m === 16 && x.d.Uso === "Profissional"),
                                )
                              : records.filter((x) => moduleOf(x.m) === page)
                      }
                      m={page}
                      km={mileage}
                      mask={mask}
                      view={view}
                    />
                  </>
                )}
              </>
            )}
          </>
        )}
        <footer>
          <ShieldCheck /> Dados salvos apenas neste dispositivo <span>•</span>{" "}
          <button onClick={() => open("backup")}>Fazer backup</button>
        </footer>
      </main>
      {panel && (
        <Sheet
          key={panel}
          close={close}
          heading={
            panel === "edit"
              ? item.m
                ? title(item.m)
                : isEdit
                  ? "Editar veículo"
                  : "Novo veículo"
              : panel === "detail"
                ? title(item.m)
                : panels[panel]
          }
        >
          {panel === "edit" && (
            <Editor
              {...common}
              car={cars.find((c) => c.id === item.car) || car}
              initial={item}
              editing={isEdit}
              tech={page === 0}
              remove={remove}
              onSave={(r) => {
                if (!r.m && !isEdit) {
                  choose(r.id);
                  go(
                    r.layout!.visible.includes(r.layout!.home)
                      ? r.layout!.home
                      : -1,
                  );
                  archive(false);
                  search("");
                }
                done("Salvo no dispositivo");
              }}
            />
          )}
          {panel === "detail" && (
            <>
              <Details
                r={item}
                rows={rows.filter((a) => a.car === item.car)}
                mask={
                  p.mask ||
                  !!cars.find((a) => a.id === item.car)?.layout?.private
                }
              />
              <button onClick={() => edit(item)}>
                <PenLine />
                Editar registro
              </button>
            </>
          )}
          {panel === "config" && (
            <>
              <Config {...common} l={layout} set={configure} />
              <button
                className="primary sticky"
                onClick={async () => {
                  await save([{ ...car, layout }]);
                  nav(-1);
                  done("Painel atualizado");
                }}
              >
                Salvar painel
              </button>
            </>
          )}
          {panel === "more" &&
            links([
              ...(cars.length
                ? ([
                    [Grid2X2, "Módulos", () => open("modules")],
                    [SlidersHorizontal, "Personalizar painel", config],
                    [
                      Star,
                      "Tornar principal • " + car.name,
                      async () => {
                        await pref({ main: car.id });
                        done("Veículo principal definido");
                      },
                    ],
                  ] as [typeof House, string, () => void][])
                : []),
              [ChartNoAxesCombined, "Comparador", () => open("compare")],
              [Database, "Backup e dados", () => open("backup")],
              [Settings, "Preferências", () => open("setup")],
              [CircleHelp, "Guia de uso", () => open("help")],
            ])}
          {(panel === "pick" || panel === "modules") && (
            <>
              {selector}
              {links([
                ...(panel === "pick" ? modules : mods).map(
                  (m) =>
                    [
                      icons[m],
                      names[m],
                      () => (panel === "pick" ? add(m) : nav(m)),
                    ] as [typeof House, string, () => void],
                ),
                ...(panel === "pick"
                  ? [
                      [CarFront, "Novo veículo", () => add(0)] as [
                        typeof House,
                        string,
                        () => void,
                      ],
                    ]
                  : []),
                [Settings, "Personalizar painel", config],
              ])}
            </>
          )}
          {panel === "demo" && (
            <>
              <p>
                Uma garagem de exemplo, isolada dos registros reais. Remova o
                exemplo em Editar veículo antes de cadastrar seu veículo.
              </p>
              {cars.some((c) => c.demo) ? (
                <button onClick={() => remove(cars.find((c) => c.demo)!)}>
                  Remover demonstração
                </button>
              ) : (
                <button
                  className="primary"
                  onClick={async () => {
                    const c = {
                        ...fresh(),
                        name: "Coupé • Demonstração",
                        demo: true,
                        d: { Veículo: "Carro" },
                      },
                      r = {
                        ...fresh(1, c.id),
                        name: "Revisão de exemplo",
                        d: {
                          "#Km": "15000",
                          $Total: "45000",
                          Sistema: "Motor",
                        },
                      };
                    await save([c, r]);
                    enter(c);
                  }}
                >
                  Criar demonstração
                </button>
              )}
            </>
          )}
          {panel === "notifications" && (
            <>
              {alerts.length ? (
                alerts.map((r) => (
                  <button key={r.id} onClick={() => view(r)}>
                    {cars.find((c) => c.id === r.car)?.name} • {r.name}{" "}
                    {br(due(r))}
                  </button>
                ))
              ) : (
                <p>Nenhum alerta no momento.</p>
              )}
              <button onClick={() => nav(-4)}>Abrir agenda</button>
            </>
          )}
          {panel === "find" && (
            <>
              <label>
                <input
                  type="checkbox"
                  checked={p.hidden}
                  onChange={() => pref({ hidden: !p.hidden })}
                />
                Incluir módulos ocultos
              </label>
              <Timeline
                {...common}
                rows={rows.filter(
                  (r) => p.hidden || visible(r, byId.get(r.car)!.layout!),
                )}
                m={-7}
                mask={p.mask}
                view={view}
              />
            </>
          )}
          {panel === "compare" && (
            <Compare
              rows={
                p.mask
                  ? []
                  : rows.filter((x) => !byId.get(x.car)?.layout?.private)
              }
            />
          )}
          {panel === "backup" && cars.some((c) => c.demo) && (
            <button onClick={() => remove(cars.find((c) => c.demo)!)}>
              Remover demonstração antes de importar
            </button>
          )}{" "}
          {panel === "backup" && !cars.some((c) => c.demo) && (
            <Suspense fallback="Abrindo…">
              <Transfer
                {...common}
                done={(s) => {
                  nav(-2);
                  done(s);
                }}
              />
            </Suspense>
          )}
          {panel === "welcome" && (
            <>
              {options}
              <button className="primary" onClick={() => add(0)}>
                Cadastrar veículo
              </button>
              <button onClick={close}>Pular</button>
            </>
          )}
          {panel === "setup" && (
            <>
              {options}
              <label>
                <input
                  type="checkbox"
                  checked={p.mask}
                  onChange={() => pref({ mask: !p.mask })}
                />
                Ocultar valores e identificadores na consulta
              </label>
              {cars.length > 0 && (
                <button onClick={config}>Personalizar • {car.name}</button>
              )}
              <details>
                <summary>Categorias e sistemas</summary>
                <p>
                  Uma opção por linha. Alterações afetam sugestões futuras e
                  preservam o histórico.
                </p>
                {[
                  "Sistema",
                  "Categoria",
                  "Tipo",
                  "Ramo",
                  "Documento",
                  "Posição",
                  "Compromisso",
                ].map((k) => (
                  <label key={k}>
                    {k}
                    <textarea
                      rows={4}
                      defaultValue={(p.categories?.[k] || categories[k])
                        .split("|")
                        .join("\n")}
                      onBlur={(e) => {
                        const x = e.target.value
                          .split("\n")
                          .map((a) => a.trim())
                          .filter(Boolean)
                          .join("|");
                        void pref({ categories: { ...p.categories, [k]: x } });
                      }}
                    />
                  </label>
                ))}
              </details>
              <details>
                <summary>Modelos salvos</summary>
                {!p.forms.length && !Object.keys(p.models).length && (
                  <p>
                    Salve modelos no formulário de registro ou em Personalizar
                    painel.
                  </p>
                )}
                {p.forms.map((r) => (
                  <button
                    key={r.id}
                    onClick={async () => {
                      if (confirm("Excluir este modelo?")) {
                        await db.undo.put(
                          { version: 1, rows, prefs: p },
                          "last",
                        );
                        await pref({
                          forms: p.forms.filter((x) => x.id !== r.id),
                        });
                      }
                    }}
                  >
                    Excluir • {r.name}
                  </button>
                ))}
                {Object.keys(p.models).map((k) => (
                  <button
                    key={k}
                    onClick={async () => {
                      if (confirm("Excluir modelo de painel?")) {
                        await db.undo.put(
                          { version: 1, rows, prefs: p },
                          "last",
                        );
                        const models = { ...p.models };
                        delete models[k];
                        await pref({
                          models,
                          profile: p.profile === k ? "Completo" : p.profile,
                        });
                      }
                    }}
                  >
                    Excluir • {k}
                  </button>
                ))}
              </details>
              <details>
                <summary>Bloqueio local</summary>
                <p>
                  Barreira visual ao abrir o app. O banco local continua sem
                  criptografia. Guarde sua senha.
                </p>
                {p.lock ? (
                  <>
                    <button onClick={() => unlock("")}>Bloquear agora</button>
                    <button onClick={() => pref({ lock: undefined })}>
                      Remover senha
                    </button>
                  </>
                ) : (
                  <>
                    <input
                      type="password"
                      aria-label="Senha"
                      value={pass}
                      onChange={(e) => password(e.target.value)}
                    />
                    <button
                      disabled={pass.length < 8}
                      onClick={async () => {
                        const lock = await encrypt("ok", pass);
                        unlock(lock);
                        password("");
                        await pref({ lock });
                        tell("Bloqueio ativado");
                      }}
                    >
                      Definir senha (mín. 8)
                    </button>
                  </>
                )}
              </details>
              {links([
                [Database, "Backup e dados", () => open("backup")],
                [BookOpen, "Guia e instalação", () => open("help")],
              ])}
              <p>
                MotorOS 1.0 •{" "}
                {ready || navigator.serviceWorker?.controller
                  ? "Cache offline instalado"
                  : "Aguardando cache offline"}
              </p>
            </>
          )}
          {panel === "help" && (
            <>
              <h3>1. Adicione à Tela de Início</h3>
              <p>
                No Safari, toque em Compartilhar e em Adicionar à Tela de
                Início. Abra pelo ícone com internet e aguarde o cache offline
                em Preferências antes de desconectar.
              </p>
              <h3>2. Monte sua garagem</h3>
              <p>
                Cadastre um apelido e escolha um perfil. Em Personalizar, ajuste
                os cartões, alertas e atalhos. Use + para registrar serviços. A
                agenda mostra alertas dentro do app e exporta para o Calendário.
              </p>
              <h3>3. Proteja seu histórico</h3>
              <p>
                Os registros ficam no dispositivo. O sistema pode limpar os
                dados. Salve backups regulares em Arquivos e restaure ao trocar
                de aparelho ou de endereço.
              </p>
              <button onClick={() => open("backup")}>
                Backup e dados
                <ArrowRight />
              </button>
            </>
          )}
        </Sheet>
      )}
      {toast && (
        <div role="status">
          <Check />
          {toast}
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
