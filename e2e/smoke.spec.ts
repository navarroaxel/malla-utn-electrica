import { test, expect } from "@playwright/test";

test.describe("Spanish browser", () => {
  test.use({ locale: "es-AR" });

  test("renders in Spanish and switches to English without changing the URL", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "es-AR");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Plan de Carrera",
    );

    await page.getByRole("button", { name: "Cambiar a inglés" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Degree Plan",
    );
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page).toHaveURL(/\/$/);

    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Degree Plan",
    );
  });
});

test.describe("English browser", () => {
  test.use({ locale: "en-US" });

  test("renders in English by default", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Degree Plan",
    );
  });
});

test.describe("navigation", () => {
  test.use({ locale: "es-AR" });

  test("every page shares one navigation and marks the current page", async ({
    page,
  }) => {
    const pages = [
      { path: "/", name: "Malla" },
      { path: "/agenda/", name: "Agenda" },
      { path: "/horarios/", name: "Horarios por nivel" },
      { path: "/plan/", name: "Planificador" },
      { path: "/recursos/", name: "Recursos" },
    ];
    for (const { path, name } of pages) {
      await page.goto(path);
      const nav = page.getByRole("navigation", {
        name: "Navegación principal",
      });
      await expect(nav.getByRole("link")).toHaveText(pages.map((p) => p.name));
      await expect(nav.locator("[aria-current=page]")).toHaveText(name);
    }
    await page.goto("/materias/fisica-2/");
    const nav = page.getByRole("navigation", { name: "Navegación principal" });
    await expect(nav.locator("[aria-current=page]")).toHaveCount(0);
  });
});
