import { test, expect } from "@playwright/test";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join, extname } from "node:path";
test("ativa nova versão sob /MotorOS/ somente após confirmação", async ({
  page: p,
}) => {
  let version = 1;
  const types: Record<string, string> = {
    ".html": "text/html",
    ".js": "text/javascript",
    ".css": "text/css",
    ".webmanifest": "application/manifest+json",
    ".woff2": "font/woff2",
    ".png": "image/png",
    ".webp": "image/webp",
  };
  const server = createServer(async (req, res) => {
    const path = new URL(req.url!, "http://localhost").pathname;
    if (!path.startsWith("/MotorOS/")) {
      res.writeHead(404).end();
      return;
    }
    const file = path.slice(9) || "index.html";
    try {
      let data = await readFile(join("dist", file));
      if (file === "sw.js")
        data = Buffer.from(
          data
            .toString()
            .replace(
              /(url:"index.html",revision:")[^"]+/,
              "$1build-" + version,
            ),
        );
      if (file === "index.html")
        data = Buffer.from(
          data
            .toString()
            .replace("<title>MotorOS", "<title>MotorOS " + version),
        );
      res.writeHead(200, {
        "Content-Type": types[extname(file)] || "application/octet-stream",
        "Cache-Control": "no-store",
      });
      res.end(data);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const addr = server.address();
    if (!addr || typeof addr === "string") throw Error();
    await p.goto("http://127.0.0.1:" + addr.port + "/MotorOS/");
    await p.getByRole("button", { name: "Cadastrar veículo" }).click();
    await p.getByLabel("Apelido do veículo").fill("Serra");
    await p.getByRole("button", { name: "Salvar veículo" }).click();
    await expect(p.getByRole("heading", { name: "Serra" })).toBeVisible();
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await p.reload();
    await expect(p).toHaveTitle("MotorOS 1");
    version = 2;
    await p.evaluate(async () => {
      await (await navigator.serviceWorker.ready).update();
    });
    await expect(p.getByText(/Atualização disponível/)).toBeVisible({
      timeout: 9000,
    });
    await expect(p).toHaveTitle("MotorOS 1");
    await p.getByText(/Atualização disponível/).click();
    await expect(p).toHaveTitle("MotorOS 2", { timeout: 10000 });
    await expect(p.getByRole("heading", { name: "Serra" })).toBeVisible();
  } finally {
    server.close();
  }
});
