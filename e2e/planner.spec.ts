import { test, expect } from "@playwright/test";

test.use({ locale: "es-AR", viewport: { width: 1400, height: 900 } });

test("the card menu moves a subject to a year and picks its division", async ({
  page,
}) => {
  await page.goto("/plan/");
  await page.waitForLoadState("networkidle");

  // Integración Eléctrica II has two divisions: the menu lists them and the years.
  await page
    .getByRole("button", { name: "Mover Integración Eléctrica II a otro año" })
    .click();
  const menu = page.getByRole("menu", {
    name: "Mover Integración Eléctrica II a otro año",
  });
  await expect(menu.getByRole("group", { name: "Comisión" })).toBeVisible();
  await menu.getByRole("menuitemradio", { name: /Q2052/ }).click();
  // Choosing a division keeps the menu open, so the year can be chosen next.
  await expect(menu).toBeVisible();
  await menu.getByRole("menuitemradio", { name: /^Sin asignar/ }).click();
  await expect(menu).toBeHidden();

  // A subject with one division only offers the years.
  await page
    .getByRole("button", { name: "Mover Máquinas Eléctricas I a otro año" })
    .first()
    .click();
  const single = page.getByRole("menu");
  await expect(single.getByRole("group", { name: "Comisión" })).toHaveCount(0);
  const firstYear = single.getByRole("menuitemradio").nth(1);
  await firstYear.click();

  // It is now in the first year, which is the planner, and survives a reload.
  await page.reload();
  await page.waitForLoadState("networkidle");
  const agenda = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("malla.agenda.plan-2023") ?? "{}"),
  );
  expect(Object.keys(agenda)).toEqual(["maquinas-electricas-1"]);
});
