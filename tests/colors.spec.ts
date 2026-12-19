import {test, expect} from "@playwright/test";
test("composition colors update the preview and survive reload", async ({page}) => {
  await page.goto("/");
  await page.locator(".layouts").getByText("Prodotto").click();
  const canvas=page.locator("canvas");
  await expect(page.getByText("Esporta",{exact:true})).toBeEnabled();
  const before=await canvas.evaluate(c=>c.toDataURL());
  await page.getByRole("button",{name:"Petrolio"}).click();
  expect(await canvas.evaluate(c=>c.toDataURL())).not.toBe(before);
  await expect(page.locator(".status")).toHaveText("Salvato in locale");
  await page.reload();
  await expect(page.getByRole("button",{name:"Petrolio"})).toHaveAttribute("aria-pressed","true");
  await page.getByRole("button",{name:"Scuro"}).click();
  await expect(page.getByRole("button",{name:"Petrolio"})).toHaveAttribute("aria-pressed","true");
});
