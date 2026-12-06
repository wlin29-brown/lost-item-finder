import {defineConfig} from "@playwright/test";
export default defineConfig({
  testDir:"tests/e2e",workers:1,timeout:120000,
  use:{baseURL:"http://127.0.0.1:5177",headless:true,channel:"chrome",locale:"en-US",launchOptions:{args:["--lang=en-US"],env:{...process.env,LANG:"en_US.UTF-8",LC_ALL:"en_US.UTF-8"}},trace:"retain-on-failure"},
  webServer:[
    {command:"npm run dev:api",url:"http://127.0.0.1:3171/api/health",env:{PORT:"3171",MATCH_MODE:"clip_rules"},timeout:30000},
    {command:"npx vite --host 127.0.0.1 --port 5177 --strictPort",url:"http://127.0.0.1:5177",env:{MATCH_API_URL:"http://127.0.0.1:3171"},timeout:30000},
  ],
});
