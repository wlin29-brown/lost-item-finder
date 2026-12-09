import {test,expect} from "@playwright/test";

test("search offers Report; desktop and mobile form share the search design",async({page})=>{
  await page.goto("/");
  await expect(page.getByRole("heading",{name:"Blue Hydro Flask"})).toBeVisible({timeout:15000});
  await expect(page.getByRole("button",{name:"Sign in with Brown"})).toBeVisible();
  await page.screenshot({path:"evaluation/results/browser-auth-search.png",fullPage:true});
  await page.getByRole("main").getByRole("button",{name:"Report an item",exact:true}).click();
  await expect(page.getByLabel("What is it?")).toBeVisible();
  await expect(page.locator("form.search-panel")).toBeVisible();
  await page.screenshot({path:"evaluation/results/browser-auth-report.png",fullPage:true});
  await page.setViewportSize({width:390,height:844});
  await expect(page.getByLabel("Image link (optional)")).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:"evaluation/results/browser-auth-report-mobile.png",fullPage:true});
});

test("unauthenticated account cannot use Report or personal matching in authenticated mode",async({page})=>{
  await page.route("**/api/my/listings",route=>route.fulfill({status:401,json:{error:"Sign in with your Brown account"}}));
  await page.goto("/");
  await expect(page.getByRole("heading",{name:"Blue Hydro Flask"})).toBeVisible();
  await page.getByRole("main").getByRole("button",{name:"Report an item",exact:true}).click();
  await expect(page.getByRole("alert")).toHaveText("Sign in with your Brown account");
  await expect(page.getByRole("button",{name:"Post listing",exact:true})).toHaveCount(0);
  await page.getByRole("navigation").getByRole("button",{name:"Find matches",exact:true}).click();
  await expect(page.getByRole("alert")).toHaveText("Sign in with your Brown account");
  await expect(page.getByLabel("Your listing")).toHaveCount(0);
});
