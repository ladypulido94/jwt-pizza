import { test, expect } from "playwright-test-coverage";
import type { Page } from "@playwright/test";

async function mockDinerAccount(page: Page) {
  const account = { name: "", email: "", password: "" };
  const roles = [{ role: "diner" }];
  const session = () => ({
    user: { id: 2, name: account.name, email: account.email, roles },
    token: "diner-token",
  });

  await page.route("*/**/api/auth", async (route) => {
    const method = route.request().method();
    if (method === "DELETE") {
      await route.fulfill({ json: {} });
      return;
    }

    const { name, email, password } = route.request().postDataJSON();
    if (method === "POST") {
      Object.assign(account, { name, email, password });
    } else if (email !== account.email || password !== account.password) {
      await route.fulfill({ status: 401, json: { message: "Invalid credentials" } });
      return;
    }
    await route.fulfill({ json: session() });
  });

  await page.route("*/**/api/user/2", async (route) => {
    expect(route.request().method()).toBe("PUT");
    const { name, email, password } = route.request().postDataJSON();
    Object.assign(account, { name, email, password: password ?? account.password });
    await route.fulfill({ json: session() });
  });

  await page.route("*/**/api/order", (route) =>
    route.fulfill({ json: { orders: [] } }),
  );
}

test("updateUser", async ({ page }) => {
  await mockDinerAccount(page);
  const email = `user${Math.floor(Math.random() * 10000)}@jwt.com`;
  await page.goto("/");
  await page.getByRole("link", { name: "Register" }).click();
  await page.getByRole("textbox", { name: "Full name" }).fill("pizza diner");
  await page.getByRole("textbox", { name: "Email address" }).fill(email);
  await page.getByRole("textbox", { name: "Password" }).fill("diner");
  await page.getByRole("button", { name: "Register" }).click();

  await page.getByRole("link", { name: "pd" }).click();

  await page.getByRole("button", { name: "Edit" }).click();
  await page.getByRole("textbox").first().fill("pizza dinerx");
  await page.getByRole("button", { name: "Update" }).click();

  await page.waitForSelector('[role="dialog"].hidden', { state: "attached" });

  await expect(page.getByRole("main")).toContainText("pizza dinerx");

  await page.getByRole("link", { name: "Logout" }).click();
  await page.getByRole("link", { name: "Login" }).click();

  await page.getByRole("textbox", { name: "Email address" }).fill(email);
  await page.getByRole("textbox", { name: "Password" }).fill("diner");
  await page.getByRole("button", { name: "Login" }).click();

  await page.getByRole("link", { name: "pd" }).click();

  await expect(page.getByRole("main")).toContainText("pizza dinerx");
});

test("updateUserCredentials", async ({ page }) => {
  await mockDinerAccount(page);
  const email = `user${Date.now()}@jwt.com`;
  const updatedEmail = `updated-${email}`;

  await page.goto("/");
  await page.getByRole("link", { name: "Register" }).click();
  await page.getByRole("textbox", { name: "Full name" }).fill("pizza diner");
  await page.getByRole("textbox", { name: "Email address" }).fill(email);
  await page.getByRole("textbox", { name: "Password" }).fill("diner");
  await page.getByRole("button", { name: "Register" }).click();

  await page.getByRole("link", { name: "pd" }).click();
  await page.getByRole("button", { name: "Edit" }).click();
  const dialog = page.getByRole("dialog", { name: "Edit user" });
  await dialog.locator('input[type="email"]').fill(updatedEmail);
  await dialog.locator('input[type="password"]').fill("new-diner-password");
  await dialog.getByRole("button", { name: "Update" }).click();
  await expect(dialog).toBeHidden();

  await page.getByRole("link", { name: "Logout" }).click();
  await page.getByRole("link", { name: "Login" }).click();
  await page.getByRole("textbox", { name: "Email address" }).fill(updatedEmail);
  await page.getByRole("textbox", { name: "Password" }).fill("new-diner-password");
  await page.getByRole("button", { name: "Login" }).click();

  await page.getByRole("link", { name: "pd" }).click();
  await expect(page.getByRole("main")).toContainText(updatedEmail);
});

test("update admin profile", async ({ page }) => {
  const admin = {
    id: "1",
    name: "Pizza Manager",
    email: "a@jwt.com",
    roles: [{ role: "admin" }],
  };
  await page.route("*/**/api/auth", (route) =>
    route.fulfill({ json: { user: admin, token: "abcdef" } }),
  );
  await page.route("*/**/api/order", (route) =>
    route.fulfill({ json: { orders: [] } }),
  );
  const updatedName = "Pizza Admin";

  await page.route("*/**/api/user/1", async (route) => {
    expect(route.request().method()).toBe("PUT");
    const user = route.request().postDataJSON();
    expect(user).toMatchObject({
      name: updatedName,
      email: "a@jwt.com",
      roles: admin.roles,
    });
    await route.fulfill({ json: { user, token: "abcdef" } });
  });

  await page.goto("/");
  await page.getByRole("link", { name: "Login" }).click();
  await page.getByRole("textbox", { name: "Email address" }).fill("a@jwt.com");
  await page.getByRole("textbox", { name: "Password" }).fill("admin");
  await page.getByRole("button", { name: "Login" }).click();
  await page.getByRole("link", { name: "PM", exact: true }).click();

  await page.getByRole("button", { name: "Edit" }).click();
  const dialog = page.getByRole("dialog", { name: "Edit user" });
  await dialog.getByRole("textbox", { name: "name:" }).fill(updatedName);
  await dialog.getByRole("button", { name: "Update" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("main")).toContainText(updatedName);
  await expect(page.getByRole("link", { name: "Admin", exact: true })).toBeVisible();
});

test("list users on the admin dashboard", async ({ page }) => {
  let dinerDeleted = false;
  await page.route("*/**/api/auth", (route) =>
    route.fulfill({
      json: {
        user: { id: 1, name: "Pizza Manager", email: "a@jwt.com", roles: [{ role: "admin" }] },
        token: "abcdef",
      },
    }),
  );
  await page.route(/\/api\/franchise\?/, (route) =>
    route.fulfill({ json: { franchises: [], more: false } }),
  );
  await page.route("*/**/api/user/2", async (route) => {
    expect(route.request().method()).toBe("DELETE");
    dinerDeleted = true;
    await route.fulfill({ status: 204 });
  });
  await page.route(/\/api\/user\?/, (route) => {
    const query = new URL(route.request().url()).searchParams;
    if (query.get("name") === "*Manager*") {
      expect(query.get("page")).toBe("1");
      return route.fulfill({
        json: {
          users: [{ id: 1, name: "Pizza Manager", email: "a@jwt.com", roles: [{ role: "admin" }] }],
          more: false,
        },
      });
    }
    const pageNumber = query.get("page");
    const firstPage = pageNumber === "1";
    return route.fulfill({
      json: {
        users: dinerDeleted || !firstPage
          ? [{ id: 3, name: "Pizza Franchisee", email: "f@jwt.com", roles: [{ role: "franchisee" }] }]
          : [{ id: 2, name: "Pizza Diner", email: "d@jwt.com", roles: [{ role: "diner" }] }],
        more: firstPage && !dinerDeleted,
      },
    });
  });

  await page.goto("/");
  await page.getByRole("link", { name: "Login" }).click();
  await page.getByRole("textbox", { name: "Email address" }).fill("a@jwt.com");
  await page.getByRole("textbox", { name: "Password" }).fill("admin");
  await page.getByRole("button", { name: "Login" }).click();
  await page.getByRole("link", { name: "Admin", exact: true }).click();

  const users = page.getByRole("table", { name: "Users" });
  const diner = users.getByRole("row").filter({ hasText: "Pizza Diner" });
  await expect(diner.getByRole("cell", { name: "Pizza Diner", exact: true })).toBeVisible();
  await expect(diner.getByRole("cell", { name: "d@jwt.com", exact: true })).toBeVisible();
  await expect(diner.getByRole("cell", { name: "diner", exact: true })).toBeVisible();

  const previous = page.getByRole("button", { name: "Previous users" });
  const next = page.getByRole("button", { name: "Next users" });
  await expect(previous).toBeDisabled();
  await next.click();
  await expect(users.getByRole("cell", { name: "Pizza Franchisee", exact: true })).toBeVisible();
  await expect(diner).toHaveCount(0);
  await expect(next).toBeDisabled();

  await previous.click();
  await expect(diner).toBeVisible();

  await next.click();
  await expect(previous).toBeEnabled();
  const filter = page.getByRole("textbox", { name: "Filter users by name" });
  const submitFilter = page.getByRole("button", { name: "Filter users", exact: true });
  await filter.fill("Manager");
  await submitFilter.click();
  await expect(users.getByRole("cell", { name: "Pizza Manager", exact: true })).toBeVisible();
  await expect(previous).toBeDisabled();
  await expect(next).toBeDisabled();
  await expect(diner).toHaveCount(0);

  await filter.clear();
  await submitFilter.click();
  await expect(diner).toBeVisible();

  page.once("dialog", (dialog) => dialog.accept());
  await diner.getByRole("button", { name: "Delete Pizza Diner" }).click();
  await expect(users.getByRole("cell", { name: "Pizza Franchisee", exact: true })).toBeVisible();
  await expect(diner).toHaveCount(0);
});
