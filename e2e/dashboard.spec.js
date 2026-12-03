import { expect, test } from "@playwright/test";
import { LEGAL_VERSION } from "../src/logic/consent.js";

// La dashboard minimal (marmo e neon): è l'interfaccia di partenza
async function seed(page, extra = {}) {
  await page.addInitScript((data) => {
    if (!sessionStorage.getItem("seeded")) {
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem("daily-app-data", JSON.stringify(data));
    }
  }, {
    onboarded: true,
    consent: { version: LEGAL_VERSION, acceptedAt: "2026-10-27T09:00:00.000Z" },
    settings: { blockAlerts: false, userName: "Giulia" },
    folders: [{ id: "f1", name: "Casa" }],
    jobs: [],
    workouts: [],
    ...extra,
  });
}

function watchErrors(page) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" && !/favicon|Failed to load resource/i.test(message.text())) {
      errors.push(message.text());
    }
  });
  return errors;
}

function nav(page) {
  return page.locator('nav[aria-label="Sezioni"]:visible');
}

async function expectNoHorizontalScroll(page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, "la pagina non deve scorrere in orizzontale").toBeLessThanOrEqual(1);
}

test("dashboard: saluto, riquadri e grafico, ogni sezione si apre", async ({ page }) => {
  const errors = watchErrors(page);
  await seed(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /Giulia\./ })).toBeVisible();
  for (const name of ["Da fare", "Oggi in agenda", "Sport", "Promemoria", "Andamento"]) {
    await expect(page.getByRole("heading", { level: 2, name, exact: true })).toBeVisible();
  }
  await expect(page.locator(".bar-chart svg")).toBeVisible();
  await expectNoHorizontalScroll(page);

  for (const [label, heading] of [
    ["Calendario", null],
    ["Attività", "Quello che conta per te"],
    ["Sport", "Sport"],
    ["Obiettivi", "Lo schema 9×9"],
    ["Dashboard", /Giulia\./],
  ]) {
    await nav(page).getByRole("button", { name: label, exact: true }).click();
    if (heading) {
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    }
    await expectNoHorizontalScroll(page);
  }
  await expect(page.getByText("Idee")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("cose da fare in cartelle: creo, aggiungo, sposto, elimino la cartella", async ({ page }) => {
  const errors = watchErrors(page);
  await seed(page);
  await page.goto("/");
  const tasks = page.getByRole("region", { name: "Da fare" });

  await tasks.getByRole("button", { name: "Cartella", exact: true }).click();
  await tasks.getByRole("textbox", { name: "Nome della cartella" }).fill("Lavoro");
  await tasks.getByRole("button", { name: "Crea" }).click();
  await expect(tasks.getByRole("tab", { name: /Lavoro/, selected: true })).toBeVisible();

  // Aggiunta con la cartella aperta: finisce lì
  await tasks.getByRole("textbox", { name: "Nuova cosa da fare" }).fill("Preparare le slide");
  await tasks.getByRole("button", { name: "Aggiungi" }).click();
  const row = tasks.getByRole("listitem").filter({ hasText: "Preparare le slide" });
  await expect(row.locator(".task-meta")).toHaveText(/Lavoro/);

  await row.getByRole("combobox", { name: "Cartella di Preparare le slide" }).selectOption({ label: "Casa" });
  await expect(tasks.getByText("Questa cartella è vuota.")).toBeVisible();
  await tasks.getByRole("tab", { name: /Casa/ }).click();
  await expect(tasks.getByRole("listitem").filter({ hasText: "Preparare le slide" })).toBeVisible();

  await tasks.getByRole("button", { name: "Elimina cartella" }).click();
  await expect(tasks.getByRole("tab", { name: /Casa/ })).toHaveCount(0);
  await expect(tasks.getByRole("listitem").filter({ hasText: "Preparare le slide" }).locator(".task-meta")).toHaveText(/Senza cartella/);

  await tasks.getByRole("checkbox", { name: "Preparare le slide" }).check();
  await page.reload();
  await expect(page.getByRole("checkbox", { name: "Preparare le slide" })).toBeChecked();
  expect(errors).toEqual([]);
});

test("sport: registro una palestra con esercizi e la ritrovo nello storico e nei massimali", async ({ page }) => {
  const errors = watchErrors(page);
  await seed(page);
  await page.goto("/");
  await page.getByRole("region", { name: "Sport", exact: true }).getByRole("button", { name: "Registra allenamento" }).click();
  const dialog = page.getByRole("dialog", { name: "Registra allenamento" });
  await dialog.getByRole("button", { name: "Palestra" }).click();
  await dialog.getByLabel("Durata in minuti").fill("60");
  await dialog.getByRole("combobox", { name: "Esercizio 1" }).fill("Panca piana");
  await dialog.getByRole("spinbutton", { name: "Kg" }).fill("70");
  await dialog.getByRole("button", { name: "Salva allenamento" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Sport", exact: true }).getByText("1 sessione da lunedì")).toBeVisible();

  await nav(page).getByRole("button", { name: "Sport", exact: true }).click();
  await expect(page.getByRole("region", { name: "Storico" }).getByText(/2[.,]?100 kg sollevati/)).toBeVisible();
  await expect(page.getByRole("region", { name: "Massimali in palestra" }).getByText("Panca piana")).toBeVisible();

  // Corsa con distanza: il passo si calcola da solo
  await page.getByRole("button", { name: "Registra allenamento" }).click();
  await dialog.getByRole("button", { name: "Corsa" }).click();
  await dialog.getByLabel("Durata in minuti").fill("30");
  await dialog.getByLabel("Distanza in km").fill("6");
  await dialog.getByRole("button", { name: "Salva allenamento" }).click();
  await expect(page.getByText(/6 km, 5'00"\/km/)).toBeVisible();
  await expectNoHorizontalScroll(page);
  expect(errors).toEqual([]);
});

test("personalizza: nascondo un riquadro e cambio marmo, poi passo all'alto impatto e torno", async ({ page }) => {
  const errors = watchErrors(page);
  await seed(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Personalizza" }).click();
  await page.getByRole("group", { name: "Disposizione di Da smistare" }).getByRole("button", { name: "Visibile" }).click();
  await page.getByRole("button", { name: "Fatto" }).click();
  await expect(page.getByRole("heading", { name: "Da smistare" })).toHaveCount(0);

  // Sul telefono le impostazioni stanno in alto, non nella barra delle sezioni
  await page.getByRole("button", { name: "Impostazioni", exact: true }).filter({ visible: true }).click();
  await page.getByRole("button", { name: "Marmo bianco" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "bianco");
  await page.getByRole("radio", { name: "Rosa" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-neon", "rosa");

  await page.getByRole("switch", { name: "Modalità alto impatto" }).click();
  await expect(page.locator(".today-title")).toBeVisible();
  await expect(page.locator("html")).not.toHaveAttribute("data-shell", "calm");

  await page.getByRole("button", { name: "Impostazioni" }).click();
  await page.getByRole("switch", { name: "Modalità alto impatto" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Impostazioni" })).toBeVisible();
  await nav(page).getByRole("button", { name: "Dashboard", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Da smistare" })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("salvadanaio: creo un obiettivo, verso e si riempie", async ({ page }) => {
  const errors = watchErrors(page);
  await seed(page, { savings: [] });
  await page.goto("/");
  const piggy = page.getByRole("region", { name: "Salvadanaio" });
  await piggy.getByRole("textbox", { name: "Per cosa risparmi" }).fill("Bici nuova");
  await piggy.getByRole("textbox", { name: "Quanto vuoi mettere da parte, in euro" }).fill("200");
  await piggy.getByRole("button", { name: "Crea obiettivo" }).click();
  await expect(piggy.getByRole("img", { name: "Salvadanaio pieno al 0%" })).toBeVisible();

  await piggy.getByRole("button", { name: /Metti 50/ }).click();
  await piggy.getByRole("textbox", { name: "Altro importo, in euro" }).fill("12,50");
  await piggy.getByRole("button", { name: "Metti nel salvadanaio" }).click();
  await expect(piggy.getByText("62,50 €")).toBeVisible();
  await expect(piggy.getByRole("img", { name: "Salvadanaio pieno al 31%" })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("region", { name: "Salvadanaio" }).getByText("62,50 €")).toBeVisible();
  await expectNoHorizontalScroll(page);
  expect(errors).toEqual([]);
});
