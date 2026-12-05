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

test("hides passed subjects, marks blocked ones and still lets you pick them", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "malla.progress.plan-2023",
      JSON.stringify({ "electrotecnia-1": "passed" }),
    );
  });
  await page.goto("/agenda/");
  await page.waitForLoadState("networkidle");
  const heading = (n: RegExp) =>
    page.getByRole("heading", { level: 3, name: n });
  await expect(heading(/Electrotecnia I$/)).toHaveCount(0);
  await expect(page.getByText("(1 aprobada oculta)")).toBeVisible();

  await page.getByLabel("Mostrar también las aprobadas").check();
  await expect(heading(/Electrotecnia I$/)).toBeVisible();

  // Máquinas Eléctricas I needs more than Electrotecnia I: it is blocked but pickable.
  const card = page.getByRole("listitem").filter({
    has: heading(/Máquinas Eléctricas I$/),
  });
  await expect(card.getByText("Bloqueada")).toBeVisible();
  await card
    .getByRole("button", { name: /Elegir la comisión/ })
    .first()
    .click();
  await expect(page.getByText("1 materia en tu agenda")).toBeVisible();
});

test("division buttons describe their schedule to assistive tech", async ({
  page,
}) => {
  await page.goto("/agenda/");
  await page.waitForLoadState("networkidle");
  const button = page.getByRole("button", {
    name: "Elegir la comisión Q1092 de Fundamentos de Informática",
  });
  await expect(button).toHaveAccessibleDescription(/Noche.*Lunes/);
});

test("picks made in another tab show up and are not overwritten", async ({
  context,
  page,
}) => {
  await page.goto("/agenda/");
  await page.waitForLoadState("networkidle");
  await page
    .getByRole("button", {
      name: "Elegir la comisión Q1091 de Integración Eléctrica I",
    })
    .click();
  await expect(page.getByText("1 materia en tu agenda")).toBeVisible();

  const other = await context.newPage();
  await other.goto("/agenda/");
  await other.waitForLoadState("networkidle");
  await other
    .getByRole("button", {
      name: "Elegir la comisión Q1091 de Fundamentos de Informática",
    })
    .click();
  await expect(other.getByText("2 materias en tu agenda")).toBeVisible();

  await expect(page.getByText("2 materias en tu agenda")).toBeVisible();
});

test("the info button opens the subject's detail without choosing a division", async ({
  page,
}) => {
  await page.goto("/agenda/");
  await page.waitForLoadState("networkidle");
  await page
    .getByRole("button", {
      name: "Ver el detalle de Electrotecnia I",
      exact: true,
    })
    .click();
  const panel = page.getByRole("complementary", {
    name: "Detalle de la materia",
  });
  await expect(
    panel.getByRole("heading", { name: "Electrotecnia I" }),
  ).toBeVisible();
  await expect(
    page.getByText("Todavía no elegiste ninguna materia."),
  ).toBeVisible();
  await panel.getByRole("button", { name: "Cerrar detalle" }).click();
  await expect(panel).toHaveCount(0);
});
