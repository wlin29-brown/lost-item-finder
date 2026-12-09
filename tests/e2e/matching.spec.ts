import {test,expect} from "@playwright/test";
test.beforeEach(async({page})=>{
  await page.goto("/");
  await page.getByRole("navigation").getByRole("button",{name:"Find matches",exact:true}).click();
  await expect(page.getByRole("button",{name:"Find Matches",exact:true})).toBeEnabled({timeout:15000});
});
test("real local CLIP: text/image retrieval, cross-modal rejection and empty state",async({page})=>{
  await expect(page.getByRole("button",{name:"Find Matches",exact:true})).toBeEnabled();
  const results=page.getByRole("region",{name:"Matching results"});
  await page.getByLabel("Your listing").selectOption("demo-bag");
  await page.getByRole("button",{name:"Find Matches",exact:true}).click();
  await expect(results.getByRole("heading",{name:"Dark school bag"})).toBeVisible({timeout:90000});
  await page.getByLabel("Your listing").selectOption("demo-image-only");
  const crossResponse=page.waitForResponse(r=>r.url().includes("/api/matches/demo-image-only"));
  await page.getByRole("button",{name:"Find Matches",exact:true}).click();
  const body=await (await crossResponse).json();
  expect(body.matches.some((x:{profile:string})=>x.profile==="image")).toBe(true);
  expect(body.matches.some((x:{profile:string})=>x.profile==="cross")).toBe(false);
  await expect(results.getByRole("img",{name:"Candidate item"})).toBeVisible();
  await page.screenshot({path:"evaluation/results/browser-matching.png",fullPage:true});
  await page.getByLabel("Your listing").selectOption("demo-text-only");
  await page.getByRole("button",{name:"Find Matches",exact:true}).click();
  await expect(results.getByText("No potential matches found.",{exact:true})).toBeVisible();
  await page.getByLabel("Your listing").selectOption("demo-no-match");
  await page.getByRole("button",{name:"Find Matches",exact:true}).click();
  await expect(results.getByText("No potential matches found.",{exact:true})).toBeVisible();
});
test("displays backend failures rather than claiming no match",async({page})=>{
  await page.route("**/api/matches/**",route=>route.fulfill({status:503,contentType:"application/json",body:JSON.stringify({error:"Local matching models are unavailable."})}));
  await expect(page.getByRole("button",{name:"Find Matches",exact:true})).toBeEnabled();
  await page.getByRole("button",{name:"Find Matches",exact:true}).click();
  await expect(page.getByRole("alert")).toHaveText("Local matching models are unavailable.");
});
test("keeps the correct earbuds but rejects an absent item with conflicting sticker details",async({page})=>{
  await expect(page.getByRole("button",{name:"Find Matches",exact:true})).toBeEnabled();
  const results=page.getByRole("region",{name:"Matching results"});
  await page.getByLabel("Your listing").selectOption("demo-detail-present");
  await page.getByRole("button",{name:"Find Matches",exact:true}).click();
  await expect(results.getByText("White AirPods Pro in a white case with a blue whale sticker and a scratched hinge.",{exact:true})).toBeVisible({timeout:90000});
  await page.getByLabel("Your listing").selectOption("demo-detail-absent");
  await page.getByRole("button",{name:"Find Matches",exact:true}).click();
  await expect(results.getByText("No potential matches found.",{exact:true})).toBeVisible();
});

test("upstream form posts to API, search sees it, and real CLIP matches new items",async({page})=>{
  for (const status of ["Found something","Lost something"]) {
    await page.getByRole("navigation").getByRole("button",{name:"Report an item"}).click();
    await page.getByLabel(status,{exact:true}).check();
    await page.getByLabel("What is it?").fill("Black Canon camera");
    await page.getByLabel("Location",{exact:true}).fill("Rockefeller Library");
    await page.getByLabel("Details (optional)").fill("Black Canon camera with a red strap and a white owl sticker.");
    const posted=page.waitForResponse(r=>r.url().endsWith("/api/listings")&&r.request().method()==="POST");
    await page.getByRole("button",{name:"Post listing",exact:true}).click();
    expect((await posted).status()).toBe(201);
    await expect(page.getByRole("heading",{name:"Lost & Found",exact:true})).toBeVisible();
  }
  await page.reload();
  await page.getByLabel("Keyword search").fill("Canon owl");
  const cards=page.getByRole("region",{name:"Search results"}).getByRole("article");
  await expect(cards).toHaveCount(2);
  const lostCard=cards.filter({has:page.getByText("lost",{exact:true})});
  const matching=page.waitForResponse(r=>r.url().includes("/api/matches/"));
  await lostCard.getByRole("button",{name:"Find matches",exact:true}).click();
  const response=await matching;
  expect(response.status()).toBe(200);
  const body=await response.json();
  expect(body.mode).toBe("clip_rules");
  expect(body.matches[0].listing.title).toBe("Black Canon camera");
  expect(body.matches[0].acceptance).toBe("score_threshold");
  await expect(page.getByRole("region",{name:"Matching results"}).getByRole("heading",{name:"Black Canon camera"})).toBeVisible();
  await page.screenshot({path:"evaluation/results/browser-upstream-integration.png",fullPage:true});
});

test("upstream form reports server failures and allows retry",async({page})=>{
  await page.getByRole("navigation").getByRole("button",{name:"Report an item"}).click();
  await page.getByLabel("What is it?").fill("Test camera");
  await page.getByLabel("Location",{exact:true}).fill("Rock");
  await page.route("**/api/listings",route=>route.fulfill({status:503,contentType:"application/json",body:JSON.stringify({error:"Storage unavailable"})}));
  await page.getByRole("button",{name:"Post listing",exact:true}).click();
  await expect(page.getByRole("alert")).toHaveText("Storage unavailable");
  await expect(page.getByRole("button",{name:"Post listing",exact:true})).toBeEnabled();
});
