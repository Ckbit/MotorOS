import { test, expect } from "@playwright/test";
test("garagem, oficina, painel e persistência offline", async ({
  page: p,
  context,
}) => {
  const btn = (name: string) => p.getByRole("button", { name, exact: true });
  const failures: string[] = [];
  p.on("pageerror", (e) => failures.push(e.message));
  p.on("dialog", async (d) => {
    if (d.type() === "alert") failures.push(d.message());
    await d.accept();
  });
  await p.goto("/");
  await expect(btn("Cadastrar veículo")).toBeVisible();
  expect((await btn("Cadastrar veículo").boundingBox())!.y).toBeLessThan(560);
  await btn("Cadastrar veículo").click();
  await p.getByLabel("Apelido do veículo").fill("Vento");
  await btn("Salvar veículo").click();
  await btn("Editar").click();
  await p.getByLabel("Apelido do veículo").fill("Sol");
  await btn("Salvar alterações").click();
  await expect(p.getByRole("heading", { name: "Sol" })).toBeVisible();
  await btn("Manutenções").click();
  await p.getByLabel("Título", { exact: true }).fill("Troca de óleo");
  await p.getByLabel("Quilometragem (km)").fill("1200");
  await btn("Salvar registro").click();
  await btn("Personalizar").click();
  const block = p.locator(".block").filter({ hasText: "Manutenções" }).first();
  await block.getByLabel("Visível").uncheck();
  await btn("Salvar painel").click();
  await expect(btn("Manutenções")).toHaveCount(0);
  await btn("Personalizar").click();
  await block.getByLabel("Visível").check();
  await btn("Salvar painel").click();
  await btn("Histórico").click();
  await expect(p.getByRole("button", { name: /Troca de óleo/ })).toBeVisible();
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await context.setOffline(true);
  await p.reload();
  await expect(p.getByText("Sol", { exact: true })).toBeVisible();
  await btn("Histórico").click();
  await expect(p.getByRole("button", { name: /Troca de óleo/ })).toBeVisible();
  await btn("Fazer backup").click();
  await expect(btn("Exportar JSON")).toBeVisible();
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  expect(failures).toEqual([]);
});
test("exporta e restaura em uma instalação vazia", async ({
  page: p,
  browser,
  baseURL,
}) => {
  const btn = (s: string) => p.getByRole("button", { name: s, exact: true });
  await p.goto("/");
  await btn("Cadastrar veículo").click();
  await p.getByLabel("Apelido do veículo").fill("Horizonte");
  await btn("Salvar veículo").click();
  await btn("Fazer backup").click();
  const file = p.waitForEvent("download");
  await btn("Exportar JSON").click();
  const path = await (await file).path();
  const other = await browser.newPage({ baseURL });
  other.on("dialog", (d) => d.accept());
  await other.goto("/");
  await other.getByRole("button", { name: /Restaurar backup/ }).click();
  await other.locator('input[accept=".json"]').setInputFiles(path);
  await expect(other.getByText(/Horizonte • 1 itens/)).toBeVisible();
  await other.getByRole("button", { name: "Mesclar" }).click();
  await expect(other.getByRole("heading", { name: "Horizonte" })).toBeVisible();
  await other.close();
});
test("confere atualização sem perder os registros", async ({ page: p }) => {
  await p.goto("/");
  await p.getByRole("button", { name: "Cadastrar veículo" }).click();
  await p.getByLabel("Apelido do veículo").fill("Mar");
  await p.getByRole("button", { name: "Salvar veículo" }).click();
  await expect(p.getByRole("heading", { name: "Mar" })).toBeVisible();
  await p.evaluate(async () => {
    const sw = await navigator.serviceWorker.ready;
    await sw.update();
  });
  await p.reload();
  await expect(p.getByRole("heading", { name: "Mar" })).toBeVisible();
});
test("mapeia CSV, confirma o lote e consulta o histórico", async ({
  page: p,
}) => {
  p.on("dialog", (d) => d.accept());
  await p.goto("/");
  await p.getByRole("button", { name: "Cadastrar veículo" }).click();
  await p.getByLabel("Apelido do veículo").fill("Meu veículo");
  await p.getByRole("button", { name: "Salvar veículo" }).click();
  await p.getByRole("button", { name: "Fazer backup" }).click();
  await p.getByText("Importar e exportar CSV").click();
  await p
    .locator('input[accept=".csv"]')
    .setInputFiles({
      name: "dados.csv",
      mimeType: "text/csv",
      buffer: Buffer.from("Título;Data;$Total\nAlinhamento;02/01/2025;80,50"),
    });
  await p.getByText("Validar linhas").click();
  await p.getByText("Confirmar importação").click();
  await p.getByRole("button", { name: "Histórico", exact: true }).click();
  const event = p.getByRole("button", { name: /Alinhamento/ });
  await expect(event).toContainText("02/01/2025");
  await expect(event).toContainText("80,50");
});
