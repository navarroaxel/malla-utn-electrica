import { test, expect } from "@playwright/test";

test.use({ locale: "es-AR", viewport: { width: 1400, height: 900 } });

test("the info button opens the subject's detail without switching it on", async ({
  page,
}) => {
  await page.goto("/horarios/");
  await page.waitForLoadState("networkidle");
  await expect(page.getByText("No prendiste ninguna materia.")).toBeVisible();

  await page
    .getByRole("button", { name: "Ver el detalle de Electrotecnia I" })
    .first()
    .click();
  const panel = page.getByRole("complementary", {
    name: "Detalle de la materia",
  });
  await expect(
    panel.getByRole("heading", { name: "Electrotecnia I" }),
  ).toBeVisible();
  await expect(page.getByText("No prendiste ninguna materia.")).toBeVisible();

  // A subject linked from the panel replaces the one shown.
  await panel
    .getByRole("button", { name: /Física I/ })
    .first()
    .click();
  await expect(
    panel.getByRole("heading", {
      name: "Física I",
      exact: true,
    }),
  ).toBeVisible();

  await panel.getByRole("button", { name: "Cerrar detalle" }).click();
  await expect(panel).toHaveCount(0);
});
