import { test, expect } from "@playwright/test";

test.use({ locale: "es-AR", viewport: { width: 1400, height: 900 } });

test("plans a week and flags a clash", async ({ page }) => {
  await page.goto("/agenda/");
  await page.waitForLoadState("networkidle");
  await expect(
    page.getByRole("heading", { level: 1, name: "Agenda de cursada" }),
  ).toBeVisible();
  await expect(
    page.getByText("Todavía no elegiste ninguna materia."),
  ).toBeVisible();

  await page
    .getByRole("button", {
      name: "Elegir la comisión Q1091 de Integración Eléctrica I",
    })
    .click();
  await expect(page.getByText("1 materia en tu agenda")).toBeVisible();
  await expect(page.getByText("Hay choques de horario")).toHaveCount(0);

  // Wednesday modules 3–4 (Q1093) overlap Integración Eléctrica I Q1091 (modules 3–5).
  await page
    .getByRole("button", {
      name: "Elegir la comisión Q1093 de Fundamentos de Informática",
    })
    .click();
  await expect(page.getByText("2 materias en tu agenda")).toBeVisible();
  await expect(page.getByText("Hay choques de horario")).toBeVisible();

  // Switching to Q1091 (modules 1–2) clears the clash.
  await page
    .getByRole("button", {
      name: "Elegir la comisión Q1091 de Fundamentos de Informática",
    })
    .click();
  await expect(page.getByText("Hay choques de horario")).toHaveCount(0);
  await page
    .getByRole("button", {
      name: "Elegir la comisión Q1093 de Fundamentos de Informática",
    })
    .click();
  await page.reload();
  await page.waitForLoadState("networkidle");
  await expect(page.getByText("2 materias en tu agenda")).toBeVisible();

  await page.getByRole("button", { name: "Vaciar agenda" }).click();
  await expect(
    page.getByText("Todavía no elegiste ninguna materia."),
  ).toBeVisible();
});

test("is reachable from the map", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.getByRole("link", { name: "Agenda" }).first().click();
  await expect(page).toHaveURL(/\/agenda\/$/);
});

test("filters the subjects with the search box", async ({ page }) => {
  await page.goto("/agenda/");
  await page.waitForLoadState("networkidle");
  const search = page.getByRole("searchbox", { name: "Buscar materia" });
  await search.fill("electrotecnia");
  await expect(page.getByText("2 materias", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 3, name: /Electrotecnia I$/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 3, name: /Fundamentos de Informática/ }),
  ).toHaveCount(0);
  await search.fill("zzzz");
  await expect(page.getByText("No hay materias que coincidan.")).toBeVisible();
});
