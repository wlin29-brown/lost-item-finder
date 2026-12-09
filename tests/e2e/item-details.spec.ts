import {test,expect} from "@playwright/test";

test("search opens the selected item details without requiring sign-in",async({page})=>{
  await page.route("**/api/my/listings",route=>route.fulfill({status:401,json:{error:"Sign in with your Brown account"}}));
  await page.goto("/");
  const card=page.getByRole("article").filter({has:page.getByRole("heading",{name:"Found AirPods case",exact:true})});
  await card.getByRole("button",{name:"View details",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Found AirPods case",exact:true})).toBeVisible();
  const details=page.getByRole("region",{name:"Item details",exact:true});
  await expect(details.getByText("Location: Rockefeller Library",{exact:true})).toBeVisible();
  await expect(details.getByText("Status: found",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Back to search",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Lost & Found",exact:true})).toBeVisible();
});

test("new reports can be opened from search with their live details",async({page})=>{
  await page.goto("/");
  await page.getByRole("navigation").getByRole("button",{name:"Report an item",exact:true}).click();
  await page.getByLabel("What is it?").fill("Green notebook detail test");
  await page.getByLabel("Location",{exact:true}).fill("SciLi second floor");
  await page.getByLabel("Details (optional)").fill("Green cover with a silver star sticker.");
  await page.getByRole("button",{name:"Post listing",exact:true}).click();
  const card=page.getByRole("article").filter({has:page.getByRole("heading",{name:"Green notebook detail test",exact:true})});
  await card.getByRole("button",{name:"View details",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Green notebook detail test",exact:true})).toBeVisible();
  await expect(page.getByText("Description: Green cover with a silver star sticker.",{exact:true})).toBeVisible();
});

test("details distinguishes missing items from server failures",async({page})=>{
  for(const status of [404,503]) {
    await page.goto("/");
    const card=page.getByRole("article").filter({has:page.getByRole("heading",{name:"Blue Hydro Flask",exact:true})});
    await expect(card).toBeVisible();
    await page.route(/\/api\/listings\/[^/?]+$/,route=>route.fulfill({status,json:{error:"Unavailable"}}));
    await card.getByRole("button",{name:"View details",exact:true}).click();
    if(status===404) await expect(page.getByText("Sorry, item not found :(",{exact:true})).toBeVisible();
    else await expect(page.getByRole("alert")).toHaveText("Could not load listing (503)");
    await page.unroute(/\/api\/listings\/[^/?]+$/);
  }
});
