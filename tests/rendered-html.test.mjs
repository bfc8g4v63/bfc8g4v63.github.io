import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { normalizeLineCommand } from "../app/api/line/commands.ts";
import { locationSearchQueries } from "../lib/location-search.ts";
import { nationalSportsCentersFor } from "../lib/national-sports-centers.ts";
import { arrangementNameKey } from "../lib/arrangement.ts";
import { firstWholePartyTable } from "../lib/meal-auto-fill-rules.ts";

test("legacy host renders the GitHub Pages handoff", async () => {
  const [page, layout] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
  ]);
  assert.match(layout, /好日子｜相聚｜免註冊活動\/聚會\/座位管理與安排/);
  assert.match(page, /正在前往好日子相聚/);
  assert.match(page, /https:\/\/bfc8g4v63\.github\.io/);
});

test("memory capsule is shared through the GitHub Pages entry without exposing the legacy host", async () => {
  const [entry, readme] = await Promise.all([
    readFile(new URL("../docs/memory-capsule/index.html", import.meta.url), "utf8"),
    readFile(new URL("../README.md", import.meta.url), "utf8"),
  ]);
  assert.match(entry, /https:\/\/bfc8g4v63\.github\.io\/memory-capsule\//);
  assert.match(entry, /memory-capsule-continue/);
  assert.doesNotMatch(entry, /chatgpt\.site/);
  assert.match(readme, /https:\/\/bfc8g4v63\.github\.io\/memory-capsule\//);
});

test("memory capsule moderation keeps reports family-scoped and hides only after manager action", async () => {
  const [schema, reports, dashboard, page, styles] = await Promise.all([
    readFile(new URL("../db/schema.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/memory/families/[familyId]/reports/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/memory/families/[familyId]/dashboard/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/memory-capsule/MemoryCapsuleApp.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(schema, /export const memoryReports/);
  assert.match(schema, /export const memoryAuditLogs/);
  assert.match(reports, /requireFamilyRole\(request, familyId, \["owner", "admin"\]\)/);
  assert.match(reports, /report_created/);
  assert.match(reports, /hiddenAt/);
  assert.match(dashboard, /isNull\(memoryMedia\.hiddenAt\)/);
  assert.match(dashboard, /isNull\(memoryComments\.hiddenAt\)/);
  assert.match(page, /內容回報/);
  assert.match(styles, /\.memory-reports/);
});

test("memory owner quota control keeps its CTA centered and full-width on mobile", async () => {
  const [settings, page, styles] = await Promise.all([
    readFile(new URL("../app/api/memory/families/[familyId]/settings/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/memory-capsule/MemoryCapsuleApp.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(settings, /requireFamilyRole\(request, familyId, \["owner"\]\)/);
  assert.match(page, /setQuotaGb\(String\(Math\.max\(1, Math\.round\(nextDashboard\.storage\.quotaBytes/);
  assert.match(page, /className="memory-storage memory-quota-control"/);
  assert.match(page, /className="memory-cta-wrap"><button className="memory-secondary"/);
  assert.match(styles, /\.memory-quota-control \{ display:flex; align-items:end; justify-content:space-between; gap:16px; \}/);
  assert.match(styles, /\.memory-quota-control \.memory-cta-wrap \{ width:100%; \}/);
  assert.match(styles, /\.memory-quota-control \.memory-secondary \{ width:100%; \}/);
});

test("memory retention only lets the owner permanently clean content after 30 days", async () => {
  const [retention, page, styles] = await Promise.all([
    readFile(new URL("../app/api/memory/families/[familyId]/retention/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/memory-capsule/MemoryCapsuleApp.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(retention, /requireFamilyRole\(request, familyId, \["owner"\]\)/);
  assert.match(retention, /const RETENTION_DAYS = 30/);
  assert.match(retention, /signedR2Url\("DELETE", item\.objectKey/);
  assert.match(retention, /action: "retention_purged"/);
  assert.match(page, /30 天保留區/);
  assert.match(page, /永久清理已逾期內容/);
  assert.match(styles, /\.memory-retention \{ display:flex; align-items:end; justify-content:space-between/);
  assert.match(styles, /\.memory-retention \.memory-cta-wrap,.memory-retention \.memory-danger-button \{ width:100%; \}/);
});

test("memory owners can export private ZIP backups with a centered responsive CTA", async () => {
  const [exportRoute, zip, page, styles, checklist] = await Promise.all([
    readFile(new URL("../app/api/memory/families/[familyId]/export/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/memory/zip.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/memory-capsule/MemoryCapsuleApp.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
    readFile(new URL("../docs/memory-capsule/ACCEPTANCE.md", import.meta.url), "utf8"),
  ]);
  assert.match(exportRoute, /requireFamilyRole\(request, familyId, \["owner"\]\)/);
  assert.match(exportRoute, /const MAX_DIRECT_EXPORT_BYTES = 2 \* 1024 \* 1024 \* 1024/);
  assert.match(exportRoute, /requestUrl\.searchParams\.get\("check"\) === "1"/);
  assert.match(exportRoute, /action: "backup_export_started"/);
  assert.match(exportRoute, /"content-type": "application\/zip"/);
  assert.match(exportRoute, /signedR2Url\("GET", item\.objectKey/);
  assert.match(zip, /Data descriptor makes it possible to write private R2 files straight to/);
  assert.match(page, /下載 ZIP 備份/);
  assert.match(page, /const startExport = async/);
  assert.match(page, /className="memory-storage memory-export"/);
  assert.match(styles, /\.memory-export \{ display:flex; align-items:end; justify-content:space-between; gap:16px; \}/);
  assert.match(styles, /\.memory-export \.memory-secondary \{ width:100%; \}/);
  assert.match(checklist, /iPhone Safari/);
  assert.match(checklist, /Android Chrome/);
  assert.match(checklist, /LINE 內建瀏覽器/);
});

test("free Cloudflare entry stays fixed while activity clients retain the Brave-compatible backend", async () => {
  const [proxy, homeClient, eventClient] = await Promise.all([
    readFile(new URL("../cloudflare/gooddays-proxy-worker.mjs", import.meta.url), "utf8"),
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
    readFile(new URL("../docs/e/app.js", import.meta.url), "utf8"),
  ]);
  assert.match(proxy, /const UPSTREAM_ORIGIN = "https:\/\/good-days-family-events\.x0925234139\.chatgpt\.site"/);
  assert.match(proxy, /const PUBLIC_ORIGIN = "https:\/\/gooddays\.carewear\.workers\.dev"/);
  assert.match(proxy, /new URL\(`\$\{incoming\.pathname\}\$\{incoming\.search\}`, UPSTREAM_ORIGIN\)/);
  assert.match(proxy, /function upstreamHeaders/);
  assert.match(proxy, /"sec-ch-ua"/);
  assert.match(proxy, /function isMemoryApiRequest/);
  assert.match(proxy, /if \(!isMemoryApiRequest\(request\) && !isUriApiRequest\(request\)\) headers\.delete\("cookie"\)/);
  assert.match(proxy, /function isMemoryAuthRequest/);
  assert.match(proxy, /function apiGatewayError/);
  assert.match(proxy, /if \(!isMemoryAuthRequest\(request\)\) responseHeaders\.delete\("set-cookie"\)/);
  assert.match(proxy, /function addApiCorsHeaders/);
  assert.match(proxy, /headers\.set\("Access-Control-Allow-Origin", APP_ORIGIN\)/);
  assert.match(proxy, /headers\.set\("Access-Control-Allow-Credentials", "true"\)/);
  assert.match(proxy, /request\.method === "OPTIONS"/);
  assert.match(proxy, /redirect: "manual"/);
  assert.match(proxy, /rewriteInternalLocation\(location\)/);
  assert.match(homeClient, /https:\/\/good-days-family-events\.x0925234139\.chatgpt\.site\/api/);
  assert.match(eventClient, /https:\/\/good-days-family-events\.x0925234139\.chatgpt\.site\/api/);
  assert.match(homeClient, /credentials: "omit"/);
  assert.match(eventClient, /credentials: "omit"/);
});

test("memory capsule Phase 1 keeps LINE identity, invitation and family scopes server-side", async () => {
  const [schema, auth, families, migration, progress, callback, logout] = await Promise.all([
    readFile(new URL("../db/schema.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/memory/auth.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/memory/families.ts", import.meta.url), "utf8"),
    readFile(new URL("../drizzle/0016_large_bug.sql", import.meta.url), "utf8"),
    readFile(new URL("../docs/memory-capsule/PROGRESS.md", import.meta.url), "utf8"),
    readFile(new URL("../app/api/memory/auth/callback/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/memory/auth/logout/route.ts", import.meta.url), "utf8"),
  ]);
  assert.match(schema, /memoryFamilies/);
  assert.match(schema, /memoryFamilyMembers/);
  assert.match(schema, /memoryFamilyInvites/);
  assert.match(schema, /uniqueIndex\("memory_family_members_family_subject_unique"\)/);
  assert.match(auth, /MEMORY_LINE_LOGIN_CHANNEL_SECRET/);
  assert.match(auth, /MEMORY_SESSION_SECRET/);
  assert.match(auth, /MEMORY_PUBLIC_ORIGIN/);
  assert.match(auth, /MEMORY_PUBLIC_ORIGIN 必須是純 HTTPS 網域來源/);
  assert.match(auth, /HttpOnly; SameSite=Lax/);
  assert.match(auth, /inviteCodeHash/);
  assert.doesNotMatch(auth, /inviteCode:\s*inviteCode/);
  assert.match(auth, /profile\.nonce !== nonce/);
  assert.match(auth, /requireFamilyRole/);
  assert.match(families, /eq\(memoryFamilyMembers\.familyId, invite\.familyId\)/);
  assert.match(families, /lt\(memoryFamilyInvites\.useCount, invite\.maxUses\)/);
  assert.match(migration, /CREATE TABLE `memory_families`/);
  assert.match(migration, /CREATE TABLE `memory_family_members`/);
  assert.match(progress, /Phase 1/);
  assert.match(callback, /headers\.append\("set-cookie", value\)/);
  assert.match(callback, /publicUrl\(request, destination\)/);
  assert.doesNotMatch(callback, /cookies\.join\(", "\)/);
  assert.match(logout, /headers\.append\("set-cookie", clearMemoryCookie\(MEMORY_SESSION_COOKIE/);
});

test("memory capsule media, interaction and curation remain family-scoped with centered mobile CTAs", async () => {
  const [schema, families, upload, complete, r2, page, styles, invites, members, capsules, comments, reactions, media, migration] = await Promise.all([
    readFile(new URL("../db/schema.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/memory/families.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/memory/families/[familyId]/uploads/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/memory/families/[familyId]/uploads/[mediaId]/complete/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/memory/r2.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/memory-capsule/MemoryCapsuleApp.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
    readFile(new URL("../app/api/memory/families/[familyId]/invites/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/memory/families/[familyId]/members/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/memory/families/[familyId]/capsules/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/memory/families/[familyId]/comments/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/memory/families/[familyId]/reactions/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/memory/media/[mediaId]/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../drizzle/0019_brief_layla_miller.sql", import.meta.url), "utf8"),
  ]);
  assert.match(schema, /export const memoryCapsules/);
  assert.match(schema, /export const memoryMedia/);
  assert.match(schema, /export const memoryComments/);
  assert.match(schema, /export const memoryReactions/);
  assert.match(schema, /coverMediaId/);
  assert.match(schema, /capturedAt/);
  assert.match(schema, /uploadState: text\("upload_state"\)/);
  assert.match(upload, /PHOTO_MIME_TYPES/);
  assert.match(upload, /VIDEO_MIME_TYPES/);
  assert.match(upload, /MAX_PHOTO_BYTES/);
  assert.match(upload, /MAX_VIDEO_BYTES/);
  assert.match(upload, /storageQuotaBytes/);
  assert.match(upload, /signedR2Url\("PUT"/);
  assert.match(complete, /signedR2Url\("GET"/);
  assert.match(complete, /headers: \{ range: "bytes=0-0" \}/);
  assert.match(complete, /content-range/);
  assert.match(complete, /Content-Length here: for a range response it is only the one byte read/);
  assert.match(complete, /actualSize !== media\.byteSize/);
  assert.match(r2, /MEMORY_R2_SECRET_ACCESS_KEY/);
  assert.match(r2, /AWS4-HMAC-SHA256/);
  assert.match(r2, /response-content-disposition/);
  assert.match(r2, /downloadDisposition/);
  assert.match(page, /使用 LINE 進入/);
  assert.match(page, /使用 LINE 接受邀請/);
  assert.match(page, /建立邀請連結/);
  assert.match(page, /複製邀請連結/);
  assert.match(page, /memory-community/);
  assert.match(families, /陳水金家族皇宴/);
  assert.match(page, /＋ 新增照片/);
  assert.match(page, /＋ 新增影片/);
  assert.match(page, /媒體上傳進度/);
  assert.match(page, /重試這一份/);
  assert.match(page, /video\/mp4,video\/quicktime/);
  assert.match(page, /<video controls playsInline/);
  assert.match(page, /播放不相容？下載原始影片/);
  assert.match(page, /download=\{item\.originalFilename\}/);
  assert.match(page, /15 \* 60/);
  assert.match(page, /正在重試/);
  assert.match(page, /安全儲存回應/);
  assert.match(page, /const completed = await uploadOne\(\{ \.\.\.entry, prepared: undefined \}\)/);
  assert.match(page, /家族空間/);
  assert.match(page, /寫下一段文字回憶/);
  assert.match(page, /替長輩代傳時，填入長輩稱呼/);
  assert.match(page, /保存文字回憶/);
  assert.match(page, /建立膠囊/);
  assert.match(page, /膠囊封面/);
  assert.match(page, /拍攝日期/);
  assert.match(page, /我們的回憶，<br \/><em>一直都在。<\/em>/);
  assert.match(invites, /publicUrl, requireFamilyRole/);
  assert.match(invites, /new URL\(publicUrl\(request, "\/memory-capsule"\)\)/);
  assert.match(invites, /body\.role === "admin" && access\.membership\.role === "owner"/);
  assert.doesNotMatch(invites, /memoryRole\(body\.role\)/);
  assert.match(members, /body\.role !== "admin" && body\.role !== "member"/);
  assert.match(styles, /\.memory-cta-wrap \{ display:flex; justify-content:center; align-items:center/);
  assert.match(styles, /\.memory-media-card img,\.memory-media-card video/);
  assert.match(styles, /\.memory-video-fallback \{ display:flex; justify-content:center; align-items:center/);
  assert.match(styles, /\.memory-video-fallback \.memory-secondary \{ width:100%; \}/);
  assert.match(styles, /\.memory-storage-meter/);
  assert.match(styles, /\.memory-community-grid \{ display:grid/);
  assert.match(styles, /@media \(max-width:680px\) \{ \.memory-community/);
  assert.match(styles, /\.memory-section-heading \.memory-primary \{ width:100%; \}/);
  assert.match(styles, /\.memory-editor-actions \{ display:flex; justify-content:center/);
  assert.match(styles, /\.memory-text-memory/);
  assert.match(styles, /\.memory-upload-actions \{ display:flex; justify-content:center; align-items:center/);
  assert.match(styles, /\.memory-upload-actions \.memory-primary,\.memory-upload-actions \.memory-secondary \{ width:100%; \}/);
  assert.match(capsules, /requireFamilyRole\(request, familyId, MANAGERS\)/);
  assert.match(capsules, /verifiedCover/);
  assert.match(comments, /eq\(memoryMedia\.familyId, familyId\)/);
  assert.match(comments, /displayAs/);
  assert.match(reactions, /onConflictDoNothing/);
  assert.match(media, /media\.authorMemberId !== access\.membership\.id/);
  assert.match(media, /deletedAt: new Date\(\)\.toISOString\(\)/);
  assert.match(migration, /CREATE TABLE `memory_comments`/);
  assert.match(migration, /CREATE TABLE `memory_reactions`/);
});

test("public activity response is summary-only", async () => {
  const [route, client] = await Promise.all([
    readFile(new URL("../app/api/events/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
  ]);
  assert.doesNotMatch(route, /name:\s*rsvps\.name/);
  assert.doesNotMatch(route, /diet:\s*rsvps\.diet/);
  assert.doesNotMatch(route, /contactPhone:\s*events\.contactPhone/);
  assert.match(route, /attendingPeople/);
  assert.doesNotMatch(client, /tel:/);
  assert.match(client, /聯絡電話、姓名與飲食備註僅活動管理者可查看/);
  assert.match(client, /\/admin\/event/);
});

test("contact phone accepts Taiwan numbers and international E.164 while rejecting malformed mobile lengths", async () => {
  const [route, client] = await Promise.all([
    readFile(new URL("../app/api/events/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
  ]);
  assert.match(route, /function normalizeContactPhone/);
  assert.match(route, /\^\\\+\[1-9\]\\d\{6,14\}\$/);
  assert.match(route, /\^09\\d\{8\}\$/);
  assert.match(route, /\^0\\d\{8,9\}\$/);
  assert.match(route, /台灣手機請填 10 碼/);
  assert.match(route, /contactPhone === null/);
  assert.match(client, /function normalizeContactPhone/);
  assert.match(client, /台灣手機 10 碼；海外請加 \+國碼/);
  assert.match(client, /placeholder="0912 345 678 或 \+國碼"/);
  assert.match(client, /海外請加 \+國碼，例如 \+886 972 111 111/);
  assert.match(client, /class="form-row contact-fields"/);
  assert.match(client, /body\.contactPhone = phone\.value/);
});

test("venue suggestions search after a typing pause and fill a chosen Taiwan address", async () => {
  const [route, detailsRoute, client, styles, locationSearch] = await Promise.all([
    readFile(new URL("../app/api/location-search/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/location-search/details/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
    readFile(new URL("../docs/styles.css", import.meta.url), "utf8"),
    readFile(new URL("../lib/location-search.ts", import.meta.url), "utf8"),
  ]);
  assert.match(route, /NOMINATIM_SEARCH_URL/);
  assert.match(route, /GOOGLE_AUTOCOMPLETE_URL/);
  assert.match(route, /GOOGLE_PLACES_API_KEY/);
  assert.match(route, /includedRegionCodes: \["tw"\]/);
  assert.match(route, /ZHONGLI_LOCATION_BIAS/);
  assert.match(route, /locationBias: ZHONGLI_LOCATION_BIAS/);
  assert.match(route, /viewbox: ZHONGLI_VIEWBOX/);
  assert.match(route, /中壢 \$\{query\}, 桃園, 台灣/);
  assert.match(route, /function prioritizeZhongli/);
  assert.match(route, /text\.includes\("中壢"\)/);
  assert.match(route, /query\.length >= 3/);
  assert.match(detailsRoute, /GOOGLE_PLACES_API_KEY/);
  assert.match(detailsRoute, /X-Goog-FieldMask": "displayName,formattedAddress"/);
  assert.match(detailsRoute, /rateLimit\(request, "location-search-details", 6, 60 \* 1000\)/);
  assert.match(detailsRoute, /GOOGLE_PLACE_DETAILS_DAILY_LIMIT = 60/);
  assert.match(detailsRoute, /location-google-place-details-daily/);
  assert.match(route, /nationalSportsCentersFor/);
  assert.match(route, /rateLimit\(request, "location-search", 20, 60 \* 1000\)/);
  assert.match(route, /GOOGLE_AUTOCOMPLETE_DAILY_LIMIT = 240/);
  assert.match(route, /location-google-autocomplete-daily/);
  assert.match(route, /countrycodes: "tw"/);
  assert.match(route, /User-Agent": "GoodDaysFamilyEvents/);
  assert.match(route, /CACHE_TTL_MS/);
  assert.match(route, /中壢國民運動中心/);
  assert.match(route, /桃園市中壢區三光路350號/);
  assert.match(route, /"中壢國民運動中心"\.startsWith\(query\)/);
  assert.match(route, /function combineSuggestions/);
  assert.match(route, /limit: "10"/);
  assert.match(route, /query\.includes\("中壢"\) && query\.includes\("運動"\) && query\.includes\("中心"\)/);
  assert.match(route, /遠東 SOGO 中壢店/);
  assert.match(route, /桃園市中壢區元化路357號/);
  assert.match(route, /query\.includes\("中壢"\) && query\.includes\("sogo"\)/);
  assert.match(route, /replaceAll\("臺", "台"\)/);
  assert.match(locationSearch, /separateTaiwanAddress/);
  assert.match(route, /locationSearchQueries/);
  assert.match(route, /MIN_NOMINATIM_INTERVAL_MS = 1_100/);
  assert.doesNotMatch(client, /id="location-search"/);
  assert.match(client, /輸入至少 2 個字/);
  assert.match(client, /query\.length < 2/);
  assert.match(client, /locationInput\.value\.trim\(\)\.length >= 2/);
  assert.match(client, /requestJson\("\/location-search", \{ query, sessionToken: locationSearchSessionToken \}\)/);
  assert.match(client, /requestJson\("\/location-search\/details"/);
  assert.match(client, /locationSearchSessionToken/);
  assert.match(client, /setTimeout\(searchLocationSuggestions, 650\)/);
  assert.match(client, /locationInput\.addEventListener\("keydown"/);
  assert.match(client, /event\.key === "ArrowDown"/);
  assert.match(client, /data-location-suggestion/);
  assert.match(client, /addressInput\.value = place\.address/);
  assert.match(client, /OpenStreetMap contributors/);
  assert.match(client, /Google \/ OpenStreetMap contributors/);
  assert.match(styles, /\.location-lookup-hint \{ color:var\(--ink-soft\); font-size:14px; font-weight:700; \}/);
  assert.match(styles, /\.location-suggestion\.is-active/);
});

test("location search uses general Taiwan address variants instead of venue-specific rewrites", () => {
  assert.deepEqual(locationSearchQueries("桃園市中壢區三光路350號"), [
    "桃園市 中壢區 三光路 350號",
    "中壢區 三光路 350號",
    "桃園市中壢區三光路350號",
  ]);
  assert.deepEqual(locationSearchQueries("臺北市 信義區 市府路45號"), [
    "臺北市 信義區 市府路 45號",
    "信義區 市府路 45號",
    "臺北市 信義區 市府路45號",
  ]);
  assert.deepEqual(locationSearchQueries("　台北101　"), ["台北101"]);
  const centers = nationalSportsCentersFor("國民運動中心");
  assert.equal(centers[0]?.name, "中壢國民運動中心");
  assert.equal(centers.length, 10);
  assert.equal(nationalSportsCentersFor("桃園運動中心")[0]?.name, "桃園國民運動中心");
});

test("venues, addresses, map navigation and weekdays stay consistent across surfaces", async () => {
  const [schema, init, eventsRoute, accessRoute, homeClient, eventClient, lineLib, imageRoute] = await Promise.all([
    readFile(new URL("../db/schema.ts", import.meta.url), "utf8"),
    readFile(new URL("../db/init.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/events/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/events/access/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
    readFile(new URL("../docs/e/app.js", import.meta.url), "utf8"),
    readFile(new URL("../app/api/line/lib.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/line/arrangement-image/route.tsx", import.meta.url), "utf8"),
  ]);
  assert.match(schema, /address: text\("address"\)\.notNull\(\)\.default\(""\)/);
  assert.match(init, /ALTER TABLE events ADD COLUMN address/);
  assert.match(eventsRoute, /const address = clean\(body\.address, 200\)/);
  assert.match(accessRoute, /address: event\.address/);
  assert.match(homeClient, /<input name="location" value="\$\{esc\(event\?\.location\)\}" required type="text"[\s\S]*data-1p-ignore/);
  assert.match(homeClient, /"eventAddress", event\?\.address/);
  assert.match(homeClient, /placeholder="例如：101、中壢 SOGO"/);
  assert.match(homeClient, /placeholder="例如：臺北市信義區西村里市府路45號"/);
  assert.match(homeClient, /"eventAddress", event\?\.address, 'type="text"[\s\S]*data-1p-ignore/);
  assert.match(homeClient, /www\.google\.com\/maps\/search/);
  assert.match(eventClient, /在 Google 地圖開啟/);
  assert.match(homeClient, /function formatShortDate/);
  assert.match(lineLib, /export function lineDateLabel/);
  assert.match(lineLib, /日期｜\$\{lineDateLabel\(event\.eventDate\)\}/);
  assert.match(imageRoute, /日期｜\{dateWithWeekday\(event\.eventDate\)\}/);
});

test("LINE webhook verifies signatures and reminder workflow uses a secret", async () => {
  const [webhook, ingress, workflow, reminders, scheduler, lineLib] = await Promise.all([
    readFile(new URL("../app/api/line/webhook/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/line/ingress/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../.github/workflows/line-reminders.yml", import.meta.url), "utf8"),
    readFile(new URL("../app/api/line/run-reminders/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../scheduler-worker/src/index.js", import.meta.url), "utf8"),
    readFile(new URL("../app/api/line/lib.ts", import.meta.url), "utf8"),
  ]);
  assert.match(webhook, /verifyLineSignature/);
  assert.match(webhook, /x-goodday-line-relay/);
  assert.match(webhook, /isTrustedRelay/);
  assert.match(ingress, /verifyLineSignature/);
  assert.match(ingress, /getRequestExecutionContext/);
  assert.match(ingress, /api\/line\/webhook/);
  assert.match(webhook, /x-line-signature|signature/i);
  assert.match(webhook, /LINE can abandon the webhook connection in a few hundred milliseconds/);
  assert.match(webhook, /const processing = processWebhookEvents\(payload\.events \|\| \[\], request\.url\)/);
  assert.match(webhook, /context\.waitUntil\(processing\)/);
  assert.match(webhook, /「管理綁定」只能在你與好日子小幫手的一對一私訊使用/);
  assert.match(lineLib, /群組通知需在各 LINE 群組另行綁定/);
  assert.match(workflow, /secrets\.REMINDER_SECRET/);
  assert.match(workflow, /Authorization: Bearer/);
  assert.match(lineLib, /SCHEDULER_SECRET/);
  assert.match(reminders, /matchesSecret/);
  assert.match(scheduler, /ctx\.waitUntil\(runDueReminders\(env\)\)/);
  assert.match(scheduler, /Reminder service returned/);
});

test("Yandy entry redirects straight to the private app with an accessible fallback", async () => {
  const [oldPage, page, sw] = await Promise.all([
    readFile(new URL("../docs/fairy/index.html", import.meta.url), "utf8"),
    readFile(new URL("../docs/Yandy/index.html", import.meta.url), "utf8"),
    readFile(new URL("../docs/sw.js", import.meta.url), "utf8"),
  ]);
  assert.match(oldPage, /仙女已回歸仙界/);
  assert.match(page, /name="robots" content="noindex,nofollow,noarchive"/);
  assert.match(page, /https:\/\/gooddays\.carewear\.workers\.dev\/uri/);
  assert.doesNotMatch(page, /access-password|fairy\.js|fairy\.css/);
  assert.match(page, /http-equiv="refresh" content="0;url=https:\/\/gooddays\.carewear\.workers\.dev\/uri"/);
  assert.match(page, /window\.location\.replace\("https:\/\/gooddays\.carewear\.workers\.dev\/uri"\)/);
  assert.match(page, /\.cta\{[^}]*justify-content:center;[^}]*margin:22px auto 0;[^}]*padding:/);
  assert.match(page, /\.fallback\{[^}]*padding:32px 24px/);
  assert.match(sw, /Yandy\|fairy/);
});

test("privacy controls protect group broadcasts and expire operational data", async () => {
  const [webhook, lineAdmin, reminders, rsvp, guide] = await Promise.all([
    readFile(new URL("../app/api/line/webhook/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/admin/line/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/line/run-reminders/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/rsvps/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../docs/line-bot-guide.html", import.meta.url), "utf8"),
  ]);
  assert.match(webhook, /includeDiet/);
  assert.match(webhook, /includeNote/);
  assert.match(lineAdmin, /includeDiet/);
  assert.match(lineAdmin, /includeNote/);
  assert.match(reminders, /90 \* 24 \* 60 \* 60 \* 1000/);
  assert.match(rsvp, /export async function DELETE/);
  assert.match(guide, /3 個月後自動永久刪除/);
});

test("LINE roster broadcasts can disclose diet and notes independently", async () => {
  const [summary, schemaInit, client, guide] = await Promise.all([
    readFile(new URL("../app/api/line/lib.ts", import.meta.url), "utf8"),
    readFile(new URL("../db/init.ts", import.meta.url), "utf8"),
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
    readFile(new URL("../docs/line-bot-guide.html", import.meta.url), "utf8"),
  ]);
  assert.match(summary, /includeDiet = false, includeNote = false/);
  assert.match(summary, /includeDiet \? `飲食：/);
  assert.match(summary, /includeNote \? `備註：/);
  assert.match(schemaInit, /include_diet/);
  assert.match(schemaInit, /include_note/);
  assert.match(client, /name="includeDiet"/);
  assert.match(client, /name="includeNote"/);
  assert.match(guide, /分別選擇是否包含/);
});

test("calendar reminders keep a small late-delivery tolerance while the two-hour reminder stays relative", async () => {
  const [reminders, lineLib, adminLine, workflow] = await Promise.all([
    readFile(new URL("../app/api/line/run-reminders/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/line/lib.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/admin/line/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../.github/workflows/line-reminders.yml", import.meta.url), "utf8"),
  ]);
  assert.match(reminders, /T18:00:00\+08:00/);
  assert.match(reminders, /taipeiEvening\(eventDate, 7\)/);
  assert.match(reminders, /taipeiEvening\(eventDate, 1\)/);
  assert.match(reminders, /const allowedLateMinutes = 20/);
  assert.match(reminders, /key: "seven_days"[\s\S]*?window: allowedLateMinutes/);
  assert.match(reminders, /key: "one_day"[\s\S]*?window: allowedLateMinutes/);
  assert.match(reminders, /key: "two_hours"[\s\S]*?window: allowedLateMinutes/);
  assert.match(workflow, /cron: "\*\/5 \* \* \* \*"/);
  assert.match(reminders, /eventTime - 120 \* 60 \* 1000/);
  assert.match(adminLine, /seven_days: "活動前 7 天提醒（測試）"/);
  assert.match(adminLine, /one_day: "活動前 1 天提醒（測試）"/);
  assert.match(adminLine, /two_hours: "活動前 2 小時提醒（測試）"/);
  assert.match(adminLine, /活動前 2 小時提醒（測試）/);
  assert.match(await readFile(new URL("../docs/app.js", import.meta.url), "utf8"), /id="line-seven-day-test"/);
  assert.match(await readFile(new URL("../docs/app.js", import.meta.url), "utf8"), /id="line-one-day-test"/);
  assert.match(await readFile(new URL("../docs/app.js", import.meta.url), "utf8"), /id="line-two-hour-test"/);
  assert.match(reminders, /shareCode: events\.shareCode/);
  assert.match(lineLib, /shareCode: string/);
  assert.match(lineLib, /eventShareUrl\(event\.shareCode, event\.shareToken\)/);
  assert.doesNotMatch(lineLib, /github\.io\/\?event=/);
  assert.match(adminLine, /eventCard\(\{[\s\S]*?\.\.\.access\.event/);
  assert.match(lineLib, /type: "flex"/);
  assert.match(lineLib, /label: "查看／回覆"/);
});

test("activity arrangements keep allocation private and validate split family assignments", async () => {
  const [admin, rsvp, schema, schemaInit, client, styles, migration, autoFillMigration, autoFill] = await Promise.all([
    readFile(new URL("../app/api/admin/event/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/rsvps/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../db/schema.ts", import.meta.url), "utf8"),
    readFile(new URL("../db/init.ts", import.meta.url), "utf8"),
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
    readFile(new URL("../docs/styles.css", import.meta.url), "utf8"),
    readFile(new URL("../drizzle/0005_neat_harpoon.sql", import.meta.url), "utf8"),
    readFile(new URL("../drizzle/0021_unusual_monster_badoon.sql", import.meta.url), "utf8"),
    readFile(new URL("../lib/meal-auto-fill.ts", import.meta.url), "utf8"),
  ]);
  assert.match(schema, /export const mealTables/);
  assert.match(schema, /export const mealAssignments/);
  assert.match(schema, /autoFillMealSeating/);
  assert.match(schemaInit, /CREATE TABLE IF NOT EXISTS meal_tables/);
  assert.match(schemaInit, /CREATE TABLE IF NOT EXISTS meal_assignments/);
  assert.match(schemaInit, /auto_fill_meal_seating/);
  assert.match(migration, /CREATE TABLE `meal_tables`/);
  assert.match(migration, /CREATE TABLE `meal_assignments`/);
  assert.match(autoFillMigration, /ALTER TABLE `events` ADD `auto_fill_meal_seating`/);
  assert.match(admin, /action === "save_meal_seating"/);
  assert.match(admin, /totalForRsvp > \(attending\.get\(rsvpId\) \|\| 0\)/);
  assert.match(admin, /totalForTable > table\.capacity/);
  assert.match(admin, /totalTableCapacity > eventCapacity/);
  assert.match(admin, /mealSeating:/);
  assert.match(admin, /const autoFillMealSeating = body\.autoFillMealSeating === true/);
  assert.match(rsvp, /db\.delete\(mealAssignments\)/);
  assert.match(rsvp, /autoFillWholeParty\(eventId, rsvpId, partySize\)/);
  assert.match(admin, /autoFillWholeParty\(access\.event\.id, rsvpId, partySize!\)/);
  assert.match(autoFill, /firstWholePartyTable/);
  assert.match(client, /function initMealSeating/);
  assert.match(client, /活動總人數/);
  assert.match(client, /安排區總容量不可超過此人數/);
  assert.match(client, /已達活動總人數/);
  assert.match(client, /swapAllocations/);
  assert.match(client, /<h3>活動安排<\/h3>/);
  assert.match(client, /尚有 \$\{unassignedPeople\} 人未安排/);
  assert.match(client, /id="jump-to-arrangements"/);
  assert.match(client, /scrollIntoView\(\{ behavior: "smooth", block: "start" \}\)/);
  assert.match(client, /桌遊、滑雪等活動/);
  assert.match(client, /同一筆報名超過空位時/);
  assert.match(client, /function autoAssignBySignupOrder/);
  assert.match(client, /function planWholePartyFill/);
  assert.match(client, /id="meal-fill-unassigned"/);
  assert.match(client, /未安排提醒與補位/);
  assert.match(client, /只會補入非預備區且完整放得下的報名/);
  assert.match(client, /已補入 \$\{fillPlan\.additions\.length\} 筆、\$\{fillPlan\.people\} 人/);
  assert.match(client, /手動安排／自動補入空位/);
  assert.match(client, /剩 1 位空間時不會把 2 人報名拆開/);
  assert.match(client, /id="meal-auto-arrange"/);
  assert.match(client, /table\.isReserve/);
  assert.match(client, /rsvp\.partySize <= candidate\.capacity/);
  assert.match(client, /啟用自動補入空位會先依報名順序重建目前安排/);
  assert.match(admin, /orderBy\(asc\(rsvps\.createdAt\)\)/);
  assert.match(client, /function enableTouchPartyDrag/);
  assert.match(client, /touchDropTableAt\(pointerEvent\.clientX, pointerEvent\.clientY\)/);
  assert.match(client, /enableTouchPartyDrag\(card, card\.dataset\.seatSelect\)/);
  assert.match(client, /style="--meal-assignment-weight:\$\{assignmentWeight\}"/);
  assert.match(styles, /\.meal-table-grid/);
  assert.match(styles, /\.meal-table-card\.touch-drop-target/);
  assert.match(styles, /\.meal-workspace \{ margin-bottom:30px/);
  assert.match(styles, /\.meal-table-card \{ grid-template-rows:auto auto auto minmax\(0,1fr\) auto/);
  assert.match(styles, /\.meal-assignment \{ flex:var\(--meal-assignment-weight,1\) 1 0; min-height:64px/);
  assert.match(styles, /@media \(max-width:780px\) \{ \.meal-workspace \{ margin-bottom:22px/);
  assert.match(styles, /@media \(max-width:780px\) and \(orientation:landscape\) \{ \.meal-workspace/);
  assert.match(styles, /\.meal-auto-arrange-toggle \{[^}]*justify-content:center/);
  assert.match(styles, /@media \(max-width:780px\) \{ \.meal-auto-arrange \{[^}]*flex-direction:column/);
  assert.match(styles, /\.meal-auto-arrange-toggle \{ inline-size:100%; min-height:48px/);
  assert.match(styles, /\.meal-fill-check-action \{[^}]*justify-content:center/);
  assert.match(styles, /\.meal-fill-check-action \.secondary \{[^}]*min-height:46px/);
  assert.match(styles, /@media \(max-width:780px\) \{ \.meal-fill-check \{[^}]*flex-direction:column/);
  assert.match(styles, /\.meal-fill-check-action \.secondary \{ width:100%; min-height:48px/);
  assert.match(styles, /\.arrangement-status\.pending/);
  assert.doesNotMatch(await readFile(new URL("../app/api/events/route.ts", import.meta.url), "utf8"), /mealTables/);
});

test("automatic fill never splits a party into a smaller remaining space", () => {
  const tables = [
    { id: "court-a", capacity: 8, isReserve: false, sortOrder: 0 },
    { id: "reserve", capacity: 8, isReserve: true, sortOrder: 1 },
  ];
  const assignments = [{ tableId: "court-a", people: 7 }];
  assert.equal(firstWholePartyTable(tables, assignments, 2), undefined);

  const eligible = firstWholePartyTable([
    ...tables,
    { id: "court-b", capacity: 2, isReserve: false, sortOrder: 2 },
  ], assignments, 2);
  assert.equal(eligible?.id, "court-b");
});

test("activity arrangements require unique names within an activity", async () => {
  const [admin, schema, schemaInit, client, migration] = await Promise.all([
    readFile(new URL("../app/api/admin/event/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../db/schema.ts", import.meta.url), "utf8"),
    readFile(new URL("../db/init.ts", import.meta.url), "utf8"),
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
    readFile(new URL("../drizzle/0006_ambiguous_trauma.sql", import.meta.url), "utf8"),
  ]);
  assert.equal(arrangementNameKey("第 5 桌"), arrangementNameKey("第5桌"));
  assert.equal(arrangementNameKey("紅　隊"), arrangementNameKey("紅隊"));
  assert.match(admin, /arrangementNameKey/);
  assert.match(admin, /安排區名稱「\$\{name\}」/);
  assert.match(schema, /nameKey: text\("name_key"\)/);
  assert.match(schema, /meal_tables_event_name_key_unique/);
  assert.match(schemaInit, /meal_tables_event_name_key_unique/);
  assert.match(schemaInit, /legacy-\$\{table\.id\}/);
  assert.match(client, /function tableNameErrors/);
  assert.match(client, /與「\$\{name\}」名稱重複/);
  assert.match(client, /新安排區 \$\{index\}/);
  assert.match(migration, /runtime schema initializer/);
  assert.doesNotMatch(migration, /ALTER TABLE/);
});

test("paid activities calculate fixed per-person fees without exposing payment records publicly", async () => {
  const [eventsRoute, accessRoute, rsvpRoute, adminRoute, schema, schemaInit, migration, homeClient, eventClient] = await Promise.all([
    readFile(new URL("../app/api/events/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/events/access/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/rsvps/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/admin/event/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../db/schema.ts", import.meta.url), "utf8"),
    readFile(new URL("../db/init.ts", import.meta.url), "utf8"),
    readFile(new URL("../drizzle/0012_brown_tyger_tiger.sql", import.meta.url), "utf8"),
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
    readFile(new URL("../docs/e/app.js", import.meta.url), "utf8"),
  ]);
  assert.match(schema, /feePerPerson: integer\("fee_per_person"\)/);
  assert.match(schema, /paymentStatus: text\("payment_status"\)/);
  assert.match(schemaInit, /fee_per_person INTEGER NOT NULL DEFAULT 0/);
  assert.match(schemaInit, /payment_status TEXT NOT NULL DEFAULT 'not_applicable'/);
  assert.match(migration, /ADD `fee_per_person`/);
  assert.match(migration, /ADD `payment_status`/);
  assert.match(eventsRoute, /MAX_FEE_PER_PERSON/);
  assert.match(eventsRoute, /feePerPerson: fee/);
  assert.match(accessRoute, /feePerPerson: event\.feePerPerson/);
  assert.match(rsvpRoute, /paymentStatus = response !== "attending"/);
  assert.match(adminRoute, /action === "update_payment"/);
  assert.match(adminRoute, /paidAmount/);
  assert.match(homeClient, /name="feeMode" value="paid"/);
  assert.match(homeClient, /收款管理/);
  assert.match(homeClient, /data-rsvp-payment/);
  assert.doesNotMatch(homeClient, /下載 CSV 名單|exportRsvps|text\/csv/);
  assert.match(eventClient, /本戶應收：/);
  assert.doesNotMatch(accessRoute, /paymentStatus/);
});

test("LINE roster command accepts both 啟動 and 啓動", () => {
  assert.equal(normalizeLineCommand("原神啟動"), "原神啟動");
  assert.equal(normalizeLineCommand(" 原神　啓動 "), "原神啟動");
  assert.equal(normalizeLineCommand("「安排。」"), "安排");
  assert.equal(normalizeLineCommand("安\u200B排！"), "安排");
  assert.equal(normalizeLineCommand("安排!測試"), "安排測試");
});

test("LINE roster pages and normal command results use bounded Flex cards with a text fallback", async () => {
  const [lineLib, webhook, guide, client, styles] = await Promise.all([
    readFile(new URL("../app/api/line/lib.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/line/webhook/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../docs/line-bot-guide.html", import.meta.url), "utf8"),
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
    readFile(new URL("../docs/styles.css", import.meta.url), "utf8"),
  ]);
  assert.match(lineLib, /export function rsvpSummaryCard/);
  assert.match(lineLib, /export const lineRosterPageSize = 8/);
  assert.match(lineLib, /function rosterPageInfo/);
  assert.match(lineLib, /第 \$\{page\} \/ \$\{totalPages\} 頁/);
  assert.match(lineLib, /查看活動與完整資訊/);
  assert.match(lineLib, /export function lineStatusCard/);
  assert.match(webhook, /async function replyCardWithTextFallback/);
  assert.match(webhook, /function requestedRosterPage/);
  assert.match(webhook, /名單頁碼格式不正確/);
  assert.match(webhook, /rsvpSummaryCard\(targetEvent, registrations, includeDiet, includeNote, page\)/);
  assert.match(webhook, /名單只有 \$\{totalPages\} 頁/);
  assert.match(webhook, /title: "好日子小幫手已加入"/);
  assert.match(webhook, /title: "通知群組綁定成功"/);
  assert.match(webhook, /title: "綁定碼無效或已過期"/);
  assert.match(webhook, /title: "近期活動尚未建立安排"/);
  assert.match(webhook, /lineStatusCard\(\{/);
  assert.match(guide, /名單摘要圖卡/);
  assert.match(guide, /原神啟動 20260930 2/);
  assert.match(client, /data-line-command/);
  assert.match(client, /LINE 指令已複製/);
  assert.match(styles, /\.line-command-card \.secondary \{ display:inline-flex; align-items:center; justify-content:center;/);
  assert.match(styles, /\.line-command-card \.secondary \{ min-height:42px; \}/);
});

test("bound LINE groups can show a privacy-safe current activity arrangement image", async () => {
  const [webhook, lineLib, imageRoute, client, guide] = await Promise.all([
    readFile(new URL("../app/api/line/webhook/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/line/lib.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/line/arrangement-image/route.tsx", import.meta.url), "utf8"),
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
    readFile(new URL("../docs/line-bot-guide.html", import.meta.url), "utf8"),
  ]);
  assert.equal(normalizeLineCommand(" 安 排 "), "安排");
  assert.match(webhook, /command\.startsWith\("安排"\)/);
  assert.match(webhook, /mealTables/);
  assert.match(webhook, /activityArrangementImageUrl/);
  assert.match(webhook, /await replyMessages\(event\.replyToken, messages\)/);
  assert.doesNotMatch(webhook, /pushArrangement/);
  assert.match(lineLib, /X-Line-Retry-Key/);
  assert.match(webhook, /lineCommandLogs/);
  assert.match(webhook, /webhookEventId/);
  assert.match(webhook, /lineWebhookDeliveries/);
  assert.match(webhook, /claimWebhookEvent/);
  assert.match(webhook, /Date\.now\(\) - 15_000/);
  assert.match(webhook, /stale in-progress claim must not suppress/);
  assert.match(webhook, /fallback_sent/);
  assert.match(lineLib, /export async function activityArrangementImageUrl/);
  assert.match(lineLib, /export async function pushMessages/);
  assert.match(lineLib, /verifyActivityArrangementImage/);
  assert.match(lineLib, /LINE fetches image URLs again when a conversation is reopened/);
  assert.doesNotMatch(lineLib, /slot !== currentSlot/);
  assert.match(lineLib, /crypto\.randomUUID\(\)/);
  assert.match(imageRoute, /new ImageResponse/);
  assert.match(imageRoute, /Content-Type|Cache-Control/);
  assert.match(imageRoute, /NotoSansTC-Regular\.otf/);
  assert.match(imageRoute, /PAGE_SIZE = 6/);
  assert.match(imageRoute, /CARD_BASE_HEIGHT = 270/);
  assert.match(imageRoute, /CARD_ENTRY_HEIGHT = 52/);
  assert.match(imageRoute, /card\.table\.note \? CARD_TABLE_NOTE_HEIGHT/);
  assert.match(imageRoute, /boxSizing: "border-box"/);
  assert.match(imageRoute, /\+ 80/);
  assert.doesNotMatch(imageRoute, /rsvps\.diet|rsvps\.note/);
  assert.match(client, /輸入「安排」會顯示安排圖卡/);
  assert.match(client, /小幫手最近紀錄/);
  assert.match(client, /copy-binding-code/);
  assert.match(client, /綁定指令已複製/);
  assert.match(guide, /<dt>安排<\/dt>/);
  assert.match(guide, /圖卡/);
});

test("creators can manage activities with an independent management link without exposing admin rights to guests", async () => {
  const [eventsRoute, auth, lineAdmin, client] = await Promise.all([
    readFile(new URL("../app/api/events/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/admin/auth.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/admin/line/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
  ]);
  assert.match(eventsRoute, /managerToken = crypto\.randomUUID\(\)/);
  assert.match(eventsRoute, /managerTokenHash/);
  assert.match(eventsRoute, /#token=/);
  assert.match(auth, /managerToken/);
  assert.match(auth, /credentialIterations = 100_000/);
  assert.match(auth, /crypto\.getRandomValues\(new Uint8Array\(16\)\)/);
  assert.doesNotMatch(auth, /210_000/);
  assert.match(lineAdmin, /body\.managerToken/);
  assert.match(client, /managerAuthFromLink/);
  assert.match(client, /設定 LINE 小幫手/);
  assert.match(client, /class="form-actions creator-next-actions"/);
  assert.match(client, /class="line-share-button creator-line-share"/);
  assert.match(client, /分享到 LINE/);
  assert.match(client, /請保存管理連結/);
  assert.match(client, /管理我的活動/);
  assert.match(client, /type="text" name="editCode" data-secret[\s\S]*autocomplete="off"/);
  assert.doesNotMatch(client, /new-password|type="password"/);
  assert.match(client, /\["copy", "cut", "dragstart"\]/);
  assert.match(client, /儲存在這台裝置/);
  assert.match(client, /good-days-manager-return-links/);
  assert.match(client, /這台裝置已保存的管理入口/);
});

test("LINE manager alerts pair an account with an event instead of trusting a creator name", async () => {
  const [schema, schemaInit, webhook, lineAdmin, recovery, rsvp, lineLib, lineManagerLink, auth, adminEvent, client, guide] = await Promise.all([
    readFile(new URL("../db/schema.ts", import.meta.url), "utf8"),
    readFile(new URL("../db/init.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/line/webhook/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/admin/line/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/creator-recovery/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/rsvps/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/line/lib.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/admin/line-manager-link.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/admin/auth.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/admin/event/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
    readFile(new URL("../docs/line-bot-guide.html", import.meta.url), "utf8"),
  ]);
  assert.match(schema, /lineManagerBindCodes/);
  assert.match(schema, /lineManagerBatchBindCodes/);
  assert.match(schema, /lineManagerTargets/);
  assert.match(schemaInit, /CREATE TABLE IF NOT EXISTS line_manager_bind_codes/);
  assert.match(schemaInit, /CREATE TABLE IF NOT EXISTS line_manager_batch_bind_codes/);
  assert.match(schemaInit, /CREATE TABLE IF NOT EXISTS line_manager_targets/);
  assert.match(lineAdmin, /create_manager_binding_code/);
  assert.match(lineAdmin, /clear_manager_targets/);
  assert.match(webhook, /管理綁定/);
  assert.match(webhook, /pairManagerAlert/);
  assert.match(webhook, /lineManagerBatchBindCodes/);
  assert.match(webhook, /sourceType === "user"/);
  assert.match(rsvp, /notifyPairedManagers/);
  assert.match(rsvp, /getRequestExecutionContext/);
  assert.match(rsvp, /lineManagerUrl\(input\.eventId, target\.id\)/);
  assert.match(lineLib, /managerRsvpCard/);
  assert.match(lineLib, /type: "flex"/);
  assert.match(lineLib, /label: "開啟管理", uri: input\.managerUrl/);
  assert.match(rsvp, /pushMessages\(target\.lineUserId, \[card\]\)/);
  assert.match(adminEvent, /lineManagerUrl\(input\.eventId, target\.id\)/);
  assert.match(lineManagerLink, /line-manager-link:/);
  assert.match(lineManagerLink, /lineManagerTargets\.eventId/);
  assert.match(auth, /verifyLineManagerToken/);
  assert.match(adminEvent, /managerTargetCount/);
  assert.match(adminEvent, /管理者代為新增報名/);
  assert.match(adminEvent, /queueManagerNotification/);
  assert.match(client, /管理者私訊提醒/);
  assert.match(client, /manager-alert-code/);
  assert.match(client, /批次啟用管理者私訊提醒/);
  assert.match(client, /create_manager_batch_binding_code/);
  assert.match(recovery, /create_manager_batch_binding_code/);
  assert.match(recovery, /lineManagerBatchBindCodes/);
  assert.match(recovery, /if \(selected\.length === 1\)[\s\S]*lineManagerBindCodes/);
  assert.match(recovery, /const \[\[single\], \[batch\]\] = await Promise\.all/);
  assert.match(guide, /管理綁定 925843/);
  assert.match(guide, /管理活動連結/);
});

test("an activity invitation provides a verified route to the full management dashboard", async () => {
  const [homeClient, eventClient] = await Promise.all([
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
    readFile(new URL("../docs/e/app.js", import.meta.url), "utf8"),
  ]);
  assert.match(eventClient, /管理這場活動/);
  assert.match(eventClient, /開啟完整管理後台/);
  assert.match(eventClient, /good-days-manager-code:/);
  assert.match(eventClient, /destination\.searchParams\.set\("manage", currentEvent\.id\)/);
  assert.doesNotMatch(eventClient, /function renderManager/);
  assert.match(homeClient, /sessionStorage\.getItem\(`good-days-manager-code:\$\{eventId\}`\)/);
  assert.match(homeClient, /return editCode \? \{ type: "code", value: editCode, eventId \} : null/);
});

test("creator recovery and attendee-roster privacy stay gated", async () => {
  const [recovery, access, rsvp, client, eventClient] = await Promise.all([
    readFile(new URL("../app/api/creator-recovery/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/events/access/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/rsvps/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
    readFile(new URL("../docs/e/app.js", import.meta.url), "utf8"),
  ]);
  assert.match(recovery, /action === "search"/);
  assert.match(recovery, /creatorName: match\.creatorName/);
  assert.match(recovery, /editCode\.length < 4/);
  assert.match(recovery, /editCodeHash/);
  assert.match(recovery, /orderBy\(desc\(events\.createdAt\)\)/);
  assert.match(recovery, /capacity: events\.capacity/);
  assert.match(recovery, /attendingPeople/);
  assert.match(recovery, /remainingCapacity/);
  assert.match(recovery, /lineGroupName/);
  assert.match(recovery, /managerTargetCount/);
  assert.match(recovery, /unassignedPeople/);
  assert.match(access, /viewerTokenHash/);
  assert.match(access, /event\.attendanceVisibility === "all"/);
  assert.match(access, /event\.attendanceVisibility === "opt_in" && attendeeToken/);
  assert.match(rsvp, /shareName/);
  assert.match(client, /管理我的活動/);
  assert.match(client, /剩餘 \$\{remaining\} 名額/);
  assert.match(client, /已額滿/);
  assert.match(client, /function recoveryOperationalStatus/);
  assert.match(client, /批次啟用管理者私訊提醒/);
  assert.match(client, /這只會設定「有人報名時私訊通知我」/);
  assert.match(client, /群組內公開通知/);
  assert.match(client, /recovery-unlock-form.*minlength="4"/);
  assert.doesNotMatch(client, /recovery-search-form/);
  assert.match(eventClient, /公開我的顯示名稱給同場參加者/);
});

test("ended and cancelled activities are retained only for the recovery window", async () => {
  const [eventsRoute, reminders] = await Promise.all([
    readFile(new URL("../app/api/events/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/line/run-reminders/route.ts", import.meta.url), "utf8"),
  ]);
  assert.match(eventsRoute, /cancelledAt/);
  assert.match(reminders, /status = 'cancelled'/);
  assert.match(reminders, /event_date < \$\{expiry\}/);
});

test("visitor count has its own footer row", async () => {
  const [page, styles] = await Promise.all([
    readFile(new URL("../docs/index.html", import.meta.url), "utf8"),
    readFile(new URL("../docs/styles.css", import.meta.url), "utf8"),
  ]);
  assert.match(page, /class="visitor-count" id="visitor-count"/);
  assert.match(page, /id="visitor-count-value"/);
  assert.match(page, /© 2026 NELSON HSIEH · v1\.2\.191/);
  assert.doesNotMatch(page, /footer-social-link/);
  assert.doesNotMatch(page, /footer-portfolio-link/);
  assert.match(styles, /grid-template-areas:"visitor visitor visitor" "owner tagline top"/);
  assert.match(styles, /grid-template-areas:"visitor" "owner" "tagline" "top"/);
});

test("visitor count retains its baseline and counts each anonymized IP once per rolling day", async () => {
  const [route, schema, migration] = await Promise.all([
    readFile(new URL("../app/api/site-stats/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../db/schema.ts", import.meta.url), "utf8"),
    readFile(new URL("../drizzle/0011_chubby_nemesis.sql", import.meta.url), "utf8"),
  ]);
  assert.match(route, /24 \* 60 \* 60 \* 1000/);
  assert.match(route, /HMAC/);
  assert.match(route, /INSERT OR IGNORE INTO site_visit_windows/);
  assert.match(route, /DELETE FROM site_visit_windows WHERE expires_at <= \?/);
  assert.match(schema, /siteVisitWindows/);
  assert.doesNotMatch(schema, /ip_address|client_ip/i);
  assert.match(migration, /site_visit_windows_increment_homepage_views/);
  assert.match(migration, /views` = `views` \+ 1/);
});

test("the service worker replaces cached management assets when a frontend release ships", async () => {
  const [page, eventPage, worker] = await Promise.all([
    readFile(new URL("../docs/index.html", import.meta.url), "utf8"),
    readFile(new URL("../docs/e/index.html", import.meta.url), "utf8"),
    readFile(new URL("../docs/sw.js", import.meta.url), "utf8"),
  ]);
  assert.match(page, /\/app\.js\?v=1\.2\.191/);
  assert.match(eventPage, /\/e\/app\.js\?v=1\.2\.191/);
  assert.match(worker, /good-days-github-v177/);
  assert.match(worker, /self\.skipWaiting\(\)/);
});

test("homepage access-option numerals stay centered inside their discs", async () => {
  const styles = await readFile(new URL("../docs/styles.css", import.meta.url), "utf8");
  assert.match(styles, /\.access-option-home::before \{ box-sizing:border-box; display:flex; align-items:center; justify-content:center; padding:0; line-height:1; text-align:center; \}/);
  assert.match(styles, /@media \(max-width:780px\).*\.access-option-home::before \{ left:19px; width:48px; height:48px; font-size:22px; \}/);
});

test("the public event page retries a slow mobile access request before showing an error", async () => {
  const client = await readFile(new URL("../docs/e/app.js", import.meta.url), "utf8");
  assert.match(client, /async function loadEventData\(\)/);
  assert.match(client, /attempt < 2/);
  assert.match(client, /20_000/);
  assert.match(client, /await wait\(500\)/);
});

test("activity date and time controls support direct editing, desktop wheel and touch adjustment", async () => {
  const [client, styles] = await Promise.all([
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
    readFile(new URL("../docs/styles.css", import.meta.url), "utf8"),
  ]);
  assert.match(client, /class="time-wheel" data-time-wheel=/);
  assert.match(client, /type="tel" class="time-wheel-input" data-time-input="\$\{name\}" data-time-target="\$\{wheelPrefix\}" data-time-value="\$\{targetName\}" inputmode="numeric"/);
  assert.match(client, /placeholder="--" value="\$\{esc\(selected\[name\]\)\}"/);
  assert.match(client, /class="time-wheel-unit"/);
  assert.match(client, /function updateEditableTimeInput/);
  assert.match(client, /number >= 0 && number <= 23/);
  assert.match(client, /number === 0 \? "am" : "pm"/);
  assert.match(client, /convertedHour = number === 0 \? 12 : number - 12/);
  assert.match(client, /輸入 13 到 23 會自動轉為下午/);
  assert.match(client, /function enableTimeWheels/);
  assert.match(client, /const previousValue = input\.value/);
  assert.match(client, /name === "hour" && previousValue !== "12" && options\[next\]\[0\] === "12"/);
  assert.match(client, /periodInput\.value === "am" \? "pm" : periodInput\.value === "pm" \? "am" : ""/);
  assert.match(client, /function enableDateWheels/);
  assert.match(client, /data-date-wheel/);
  assert.match(client, /function dateWheelSegment/);
  assert.match(client, /function updateDateWheel/);
  assert.match(client, /segment === "month"/);
  assert.match(client, /segment === "day"/);
  assert.match(client, /addEventListener\("wheel"/);
  assert.match(client, /addEventListener\("touchstart"/);
  assert.match(client, /addEventListener\("touchend"/);
  assert.doesNotMatch(client, /<select name="time/);
  assert.match(client, /class="time-picker-required">必填/);
  assert.match(styles, /\.time-picker \{[^}]*grid-template-rows:auto auto 68px/);
  assert.match(styles, /\.time-wheel \{[^}]*height:68px/);
  assert.match(styles, /input\[type="date"\]\) > input \{ min-height:68px; height:68px/);
  assert.match(styles, /grid-template-columns:minmax\(128px,1\.25fr\) minmax\(90px,\.85fr\) minmax\(90px,\.85fr\)/);
  assert.match(styles, /\.form-row:has\(\.time-picker\) \{ grid-template-columns:minmax\(230px,1fr\) minmax\(340px,1\.25fr\)/);
  assert.match(styles, /@media \(max-width:780px\) \{ \.form-row:has\(\.time-picker\) \{ grid-template-columns:minmax\(0,1fr\); \}\.time-picker \{ grid-template-columns:repeat\(3,minmax\(0,1fr\)\); \} \}/);
  assert.match(styles, /\.modal \.form-row:has\(\.time-picker\) \{ grid-template-columns:minmax\(0,1fr\); \}/);
  assert.match(styles, /#clone-event-form > \*,#event-form > \* \{ min-width:0; max-width:100%; \}/);
  assert.match(styles, /#clone-event-form \.form-actions button \{ display:inline-flex; align-items:center; justify-content:center; \}/);
  assert.match(styles, /\.modal-close \{[^}]*display:grid; place-items:center;/);
  assert.match(styles, /\.time-wheel-input \{[^}]*height:100%/);
  assert.match(styles, /\.time-wheel-input \{[^}]*padding:0 1\.25em 0 0/);
  assert.match(styles, /\.time-wheel-input-wrap \{[^}]*position:relative/);
  assert.match(client, /editable\.addEventListener\("focus", \(\) => editable\.select\(\)\)/);
  assert.match(client, /const normalized = name === "minute" \? String\(number\)\.padStart\(2, "0"\)/);
  assert.match(styles, /\.time-wheel-unit \{[^}]*position:absolute/);
  assert.doesNotMatch(styles, /\.time-wheel-value \{[^}]*text-overflow:ellipsis/);
});

test("a full activity keeps its RSVP button and explanation in separate rows", async () => {
  const [client, styles] = await Promise.all([
    readFile(new URL("../docs/e/app.js", import.meta.url), "utf8"),
    readFile(new URL("../docs/styles.css", import.meta.url), "utf8"),
  ]);
  assert.match(client, /class="rsvp-full-state"/);
  assert.match(styles, /\.rsvp-full-state \{[^}]*gap:18px/);
});

test("modal backdrops stay open until an explicit close action", async () => {
  const [homeClient, eventClient] = await Promise.all([
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
    readFile(new URL("../docs/e/app.js", import.meta.url), "utf8"),
  ]);
  assert.match(homeClient, /if \(close\) return requestModalClose\(\);/);
  assert.match(homeClient, /keyEvent\.key !== "Escape"/);
  assert.doesNotMatch(homeClient, /clickEvent\.target\.classList\.contains\("modal-backdrop"\)/);
  assert.match(eventClient, /event\.target\.closest\("\[data-close\]"\)/);
  assert.match(eventClient, /event\.key === "Escape"/);
  assert.doesNotMatch(eventClient, /event\.target\.classList\.contains\("modal-backdrop"\)/);
});

test("public pages provide crawl discovery while individual event pages remain private", async () => {
  const [page, guide, eventPage, robots, sitemap] = await Promise.all([
    readFile(new URL("../docs/index.html", import.meta.url), "utf8"),
    readFile(new URL("../docs/line-bot-guide.html", import.meta.url), "utf8"),
    readFile(new URL("../docs/e/index.html", import.meta.url), "utf8"),
    readFile(new URL("../docs/robots.txt", import.meta.url), "utf8"),
    readFile(new URL("../docs/sitemap.xml", import.meta.url), "utf8"),
  ]);
  assert.match(page, /name="robots" content="index,follow,max-image-preview:large"/);
  assert.match(page, /rel="canonical" href="https:\/\/bfc8g4v63\.github\.io\/"/);
  assert.match(page, /property="og:site_name" content="好日子"/);
  assert.match(page, /"@type":"WebSite","name":"好日子"/);
  assert.match(page, /"alternateName":\["相聚","好日子活動"\]/);
  assert.match(page, /name="description" content="讓家人朋友輕鬆相聚的活動管理系統"/);
  assert.match(page, /<title>好日子｜相聚活動管理、聚會安排與 LINE 提醒<\/title>/);
  assert.match(page, /好日子，<br><em>讓相聚簡單成行。<\/em>/);
  assert.match(page, /WebApplication/);
  assert.match(guide, /rel="canonical" href="https:\/\/bfc8g4v63\.github\.io\/line-bot-guide\.html"/);
  assert.match(eventPage, /name="robots" content="noindex,nofollow"/);
  assert.match(robots, /Allow: \//);
  assert.match(robots, /Sitemap: https:\/\/bfc8g4v63\.github\.io\/sitemap\.xml/);
  assert.match(sitemap, /https:\/\/bfc8g4v63\.github\.io\/<\/loc>/);
  assert.match(sitemap, /line-bot-guide\.html/);
  assert.doesNotMatch(sitemap, /\/e\//);
});

test("RSVP capacity is enforced atomically while existing attendees can reduce their reply", async () => {
  const [rsvp, schemaInit, eventClient] = await Promise.all([
    readFile(new URL("../app/api/rsvps/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../db/init.ts", import.meta.url), "utf8"),
    readFile(new URL("../docs/e/app.js", import.meta.url), "utf8"),
  ]);
  assert.match(schemaInit, /rsvps_capacity_before_insert/);
  assert.match(schemaInit, /rsvps_capacity_before_update/);
  assert.match(schemaInit, /RAISE\(ABORT, 'capacity_exceeded'\)/);
  assert.match(rsvp, /function errorMessages/);
  assert.match(rsvp, /message\.includes\("capacity_exceeded"\)/);
  assert.match(rsvp, /這個活動已額滿/);
  assert.match(eventClient, /目前已額滿。可先留下候補人數與備註/);
});

test("only a verified creator can cancel or permanently delete an activity", async () => {
  const [eventsRoute, client] = await Promise.all([
    readFile(new URL("../app/api/events/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
  ]);
  assert.match(eventsRoute, /export async function DELETE/);
  assert.match(eventsRoute, /requireEventManager\(body\.id, body\.editCode, body\.managerToken\)/);
  assert.match(eventsRoute, /eq\(events\.status, "active"\)/);
  assert.match(client, /function eventManagerPayload/);
  assert.match(client, /Object\.assign\(body, eventManagerPayload\(event\.id, managerAuth\)\)/);
  assert.match(client, /\.\.\.eventManagerPayload\(event\.id, managerAuth\), status/);
  assert.match(client, /JSON\.stringify\(eventManagerPayload\(event\.id, managerAuth\)\)/);
  assert.match(client, /永久刪除/);
  assert.match(client, /活動已取消/);
});

test("only the attendee's saved token can update or cancel an existing RSVP", async () => {
  const [rsvp, homepageClient, eventClient, guide] = await Promise.all([
    readFile(new URL("../app/api/rsvps/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
    readFile(new URL("../docs/e/app.js", import.meta.url), "utf8"),
    readFile(new URL("../docs/line-bot-guide.html", import.meta.url), "utf8"),
  ]);
  assert.match(rsvp, /suppliedAttendeeToken/);
  assert.match(rsvp, /viewerTokenHash/);
  assert.match(rsvp, /為保護您的回覆/);
  assert.match(homepageClient, /body\.attendeeToken = localStorage\.getItem/);
  assert.match(eventClient, /attendeeToken = data\.attendeeToken/);
  assert.match(guide, /更新或取消自己的回覆/);
  assert.match(guide, /取消整場活動/);
  assert.match(guide, /管理我的活動/);
  assert.match(guide, /管理者名稱/);
  assert.match(guide, /\?activities=1/);
  assert.doesNotMatch(guide, /回好日子首頁/);
  assert.match(homepageClient, /params\.get\("activities"\) === "1"/);
});

test("creators can add several relatives from the recovered management dashboard without sharing a browser token", async () => {
  const [adminRoute, rsvpRoute, homepageClient, eventClient] = await Promise.all([
    readFile(new URL("../app/api/admin/event/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/rsvps/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
    readFile(new URL("../docs/e/app.js", import.meta.url), "utf8"),
  ]);
  assert.match(adminRoute, /action === "create_rsvp"/);
  assert.match(adminRoute, /viewerTokenHash: await hashCode\(crypto\.randomUUID\(\)\)/);
  assert.match(adminRoute, /rateLimit\(request, "admin-event", 60/);
  assert.match(homepageClient, /id="create-rsvp"/);
  assert.match(homepageClient, /openManagedRsvpEditor\(null, event, managerAuth, returnToAdmin\)/);
  assert.match(homepageClient, /action: isNew \? "create_rsvp" : "update_rsvp"/);
  assert.match(homepageClient, /function rsvpStorageKey\(shareToken, name\)/);
  assert.match(eventClient, /function attendeeTokenFor\(name\)/);
  assert.match(eventClient, /body\.attendeeToken = attendeeTokenFor\(name\)/);
  assert.match(eventClient, /good-days-rsvp:\$\{shareToken\}:active/);
  assert.match(rsvpRoute, /name: existingByToken\?\.name \|\| name/);
});

test("home action buttons use the shared primary style while recovery remains available", async () => {
  const [page, client] = await Promise.all([
    readFile(new URL("../docs/index.html", import.meta.url), "utf8"),
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
  ]);
  assert.match(page, /<nav class="project-links" aria-label="其他作品">/);
  assert.match(page, /class="project-card" aria-hidden="true">/);
  assert.match(page, /class="project-card-thumb project-card-thumb-social"/);
  assert.match(page, /class="project-card-thumb project-card-thumb-portfolio"/);
  assert.match(page, /個人作品集/);
  assert.match(page, /互動小測驗/);
  assert.match(page, /找回剛剛好的社交節奏/);
  assert.match(page, /Nelson Hsieh 的數位作品/);
  assert.match(page, /class="header-actions"><button class="primary small" data-manage-activities>管理我的活動<\/button><button class="primary small" data-create>＋ 建立活動/);
  assert.match(page, /<a class="primary" href="#activities">看看近期公開活動<\/a>/);
  assert.doesNotMatch(page, /建立第一個活動/);
  assert.doesNotMatch(page, /＋ 新活動/);
  assert.equal((page.match(/data-manage-activities/g) || []).length, 1);
  assert.match(client, /params\.get\("activities"\) === "1"/);
});

test("mobile visitors can open the other projects from compact cards", async () => {
  const [page, styles] = await Promise.all([
    readFile(new URL("../docs/index.html", import.meta.url), "utf8"),
    readFile(new URL("../docs/styles.css", import.meta.url), "utf8"),
  ]);
  assert.match(page, /class="mobile-project-links" aria-label="其他作品"/);
  assert.match(page, /https:\/\/nelson-portfolio\.pages\.dev\//);
  assert.match(page, /https:\/\/social-battery-bureau\.vercel\.app\/#top/);
  assert.match(page, /個人作品集[\s\S]*?Nelson Portfolio/);
  assert.match(page, /互動小測驗[\s\S]*?社交電量局/);
  assert.match(page, /target="_blank" rel="noopener"/);
  assert.match(styles, /@media \(max-width:900px\) \{ \.mobile-project-links/);
  assert.match(styles, /\.mobile-project-card/);
});

test("verified creators can cancel or permanently delete a single RSVP", async () => {
  const [adminRoute, client] = await Promise.all([
    readFile(new URL("../app/api/admin/event/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
  ]);
  assert.match(adminRoute, /requireEventManager\(body\.eventId, body\.editCode, body\.managerToken\)/);
  assert.match(adminRoute, /action === "cancel_rsvp"/);
  assert.match(adminRoute, /action === "delete_rsvp"/);
  assert.match(adminRoute, /action === "update_rsvp"/);
  assert.match(adminRoute, /eq\(rsvps\.name, name\)/);
  assert.match(adminRoute, /name,/);
  assert.match(adminRoute, /seatingChanged/);
  assert.match(adminRoute, /db\.delete\(mealAssignments\)/);
  assert.match(adminRoute, /eq\(rsvps\.eventId, access\.event\.id\)/);
  assert.match(client, /data-rsvp-edit/);
  assert.match(client, /function openManagedRsvpEditor/);
  assert.match(client, /field\("姓名", "name", initial\.name/);
  assert.match(client, /action: isNew \? "create_rsvp" : "update_rsvp"/);
  assert.match(client, /修改回覆/);
  assert.match(client, /data-rsvp-cancel/);
  assert.match(client, /data-rsvp-delete/);
  assert.match(client, /取消參加/);
  assert.match(client, /永久刪除/);
});

test("attendee tokens keep working after a creator corrects the displayed name", async () => {
  const rsvp = await readFile(new URL("../app/api/rsvps/route.ts", import.meta.url), "utf8");
  assert.match(rsvp, /existingByToken/);
  assert.match(rsvp, /eq\(rsvps\.viewerTokenHash, attendeeTokenHash\)/);
  assert.match(rsvp, /name: existingByToken\?\.name \|\| name/);
});

test("同行卡 stays event-bound, opt-in, and never opens a direct-message channel", async () => {
  const [route, schema, schemaInit, rsvp, eventClient, styles] = await Promise.all([
    readFile(new URL("../app/api/companions/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../db/schema.ts", import.meta.url), "utf8"),
    readFile(new URL("../db/init.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/rsvps/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../docs/e/app.js", import.meta.url), "utf8"),
    readFile(new URL("../docs/styles.css", import.meta.url), "utf8"),
  ]);
  assert.match(schema, /export const companionCards/);
  assert.match(schema, /export const companionRequests/);
  assert.match(schemaInit, /CREATE TABLE IF NOT EXISTS companion_cards/);
  assert.match(schemaInit, /CREATE TABLE IF NOT EXISTS companion_requests/);
  assert.match(route, /eq\(rsvps\.response, "attending"\)/);
  assert.match(route, /event\.status !== "active"/);
  assert.match(route, /rateLimit\(request, "companions", 10/);
  assert.match(route, /每場活動最多送出 5 個同行邀請/);
  assert.match(route, /team: "想同隊"/);
  assert.doesNotMatch(route, /\/messages|direct_message/i);
  assert.match(route, /containsContactDetail/);
  assert.match(rsvp, /db\.delete\(companionCards\)/);
  assert.match(rsvp, /db\.delete\(companionRequests\)/);
  assert.match(eventClient, /同行卡/);
  assert.match(eventClient, /沒有私訊、電話或 LINE ID/);
  assert.match(eventClient, /action: "send_request"/);
  assert.match(eventClient, /action: "respond_request"/);
  assert.match(styles, /\.companions-section/);
});

test("a creator management code automatically reuses its regular LINE groups unless deliberately changed", async () => {
  const [schema, schemaInit, migration, adminLine, eventsRoute, webhook, client, guide] = await Promise.all([
    readFile(new URL("../db/schema.ts", import.meta.url), "utf8"),
    readFile(new URL("../db/init.ts", import.meta.url), "utf8"),
    readFile(new URL("../drizzle/0013_loud_shotgun.sql", import.meta.url), "utf8"),
    readFile(new URL("../app/api/admin/line/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/events/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/line/webhook/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
    readFile(new URL("../docs/line-bot-guide.html", import.meta.url), "utf8"),
  ]);
  assert.match(schema, /export const lineGroups/);
  assert.match(schema, /ownerCredentialHash/);
  assert.match(schema, /line_bindings_group_event/);
  assert.doesNotMatch(schema, /line_bindings_group_unique/);
  assert.match(schemaInit, /CREATE TABLE IF NOT EXISTS line_groups/);
  assert.match(schemaInit, /DROP INDEX IF EXISTS line_bindings_group_unique/);
  assert.match(migration, /DROP INDEX `line_bindings_group_unique`/);
  assert.match(migration, /owner_credential_hash/);
  assert.match(adminLine, /action === "list_groups"/);
  assert.match(adminLine, /groupsPreviouslyUsedByCreator/);
  assert.match(adminLine, /sharedEditCode/);
  assert.match(adminLine, /verifyCredential\(editCode, event\.editCodeHash\)/);
  assert.match(adminLine, /inArray\(activityLineGroups\.eventId, matchingEventIds\)/);
  assert.match(adminLine, /action === "auto_reuse_group"/);
  assert.match(adminLine, /action === "use_existing_group"/);
  assert.match(adminLine, /reuseGroupForUnboundUpcomingEvents/);
  assert.match(adminLine, /!Number\.isFinite\(startsAt\) \|\| startsAt <= now/);
  assert.match(adminLine, /action === "publish_events"/);
  assert.match(adminLine, /只能發布尚未開始的活動/);
  assert.match(webhook, /upcomingGroupEvents/);
  assert.match(webhook, /eventStartsAt\(event\) > now/);
  assert.match(webhook, /inArray\(rsvps\.eventId, upcoming\.map\(\(event\) => event\.id\)\)/);
  assert.match(webhook, /async function replyActivityImmediately/);
  assert.match(webhook, /if \(!await claimWebhookEvent\(event\)\) return/);
  assert.match(webhook, /Reply messages do not consume the LINE monthly push-message quota/);
  assert.match(webhook, /await replyUpcomingActivities\(event\.replyToken!, upcoming\)/);
  assert.match(webhook, /normalizeLineCommand\(event\.message\.text\?\.trim\(\) \|\| ""\) === "活動"/);
  assert.doesNotMatch(webhook, /pushUpcomingActivities/);
  const arrangementReply = webhook.slice(
    webhook.indexOf('if (command.startsWith("安排"))'),
    webhook.indexOf("const match = text.match"),
  );
  assert.doesNotMatch(arrangementReply, /正在整理|pushText\(/);
  assert.match(webhook, /totalPages > 5/);
  assert.match(webhook, /安排 20260930/);
  assert.match(eventsRoute, /async function inheritedNotificationGroups/);
  assert.match(eventsRoute, /verifyCredential\(editCode, candidate\.editCodeHash\)/);
  assert.match(eventsRoute, /lineGroups\.isTest/);
  assert.match(eventsRoute, /await inheritNotificationGroups\(id, inheritedGroups\)/);
  assert.match(eventsRoute, /notificationGroups: inheritedGroups/);
  assert.match(client, /已自動沿用通知群組/);
  assert.match(client, /同一組建立者名稱與管理碼的新活動會自動使用這些群組/);
  assert.match(client, /另選通知群組/);
  assert.match(client, /發布到已綁定群組/);
  assert.match(client, /groupIds: notificationGroups\.map/);
  assert.match(client, /合併發布近期活動/);
  assert.match(guide, /群組庫/);
  assert.match(guide, /安排 20260930/);
  assert.match(guide, /活動數量不設上限/);
  assert.match(guide, /剩餘名額/);
  assert.match(guide, /參加連結只提供報名/);
});

test("events can deliberately publish to several saved LINE groups while keeping test groups guarded", async () => {
  const [schema, schemaInit, migration, adminLine, webhook, reminders, client, lineLib] = await Promise.all([
    readFile(new URL("../db/schema.ts", import.meta.url), "utf8"),
    readFile(new URL("../db/init.ts", import.meta.url), "utf8"),
    readFile(new URL("../drizzle/0015_parched_toro.sql", import.meta.url), "utf8"),
    readFile(new URL("../app/api/admin/line/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/line/webhook/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/line/run-reminders/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
    readFile(new URL("../app/api/line/lib.ts", import.meta.url), "utf8"),
  ]);
  assert.match(schema, /export const activityLineGroups/);
  assert.match(schema, /isTest: integer\("is_test"/);
  assert.doesNotMatch(schemaInit, /CREATE TABLE IF NOT EXISTS activity_line_groups/);
  assert.match(migration, /activity_line_groups/);
  assert.match(migration, /is_test/);
  assert.match(adminLine, /action === "set_event_groups"/);
  assert.match(adminLine, /allowTestGroups/);
  assert.match(adminLine, /action === "save_group_profile"/);
  assert.match(adminLine, /saveEventGroups/);
  assert.match(adminLine, /const savedGroups = await eventNotificationGroups\(access\.event\.id\)/);
  assert.match(adminLine, /context\.waitUntil\(sendInvitations\.catch/);
  assert.match(webhook, /activityLineGroups/);
  assert.match(reminders, /eventNotificationGroups/);
  assert.match(client, /publish-created-event/);
  assert.match(client, /const returnToCreatorNextSteps = \(\) => openCreatorNextSteps\(event, managerAuth, privateManagerUrl\)/);
  assert.match(client, /openLineGroupPicker\(event, managerAuth, returnToCreatorNextSteps, \{ publishNow: true/);
  assert.match(client, /測試群組/);
  assert.match(client, /set_event_groups/);
  assert.match(client, /<button type="submit" class="primary">儲存群組設定<\/button>/);
  assert.match(client, /button\.textContent = "儲存中…"/);
  assert.match(client, /通知群組尚未完整儲存，請再試一次/);
  assert.match(lineLib, /目前 \$\{event\.attendingPeople\} 人參加/);
  assert.match(lineLib, /在 Google 地圖開啟/);
});

test("managers can send a targeted announcement and reuse the pretrip information card", async () => {
  const [adminLine, client, eventClient, lineLib, reminders] = await Promise.all([
    readFile(new URL("../app/api/admin/line/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
    readFile(new URL("../docs/e/app.js", import.meta.url), "utf8"),
    readFile(new URL("../app/api/line/lib.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/line/run-reminders/route.ts", import.meta.url), "utf8"),
  ]);
  assert.match(adminLine, /action === "send_announcement"/);
  assert.match(adminLine, /includePretripInfo/);
  assert.match(adminLine, /eventNotificationGroups/);
  assert.match(adminLine, /activityAnnouncementCard\(access\.event, message, pretripInfo\)/);
  assert.match(adminLine, /activityAnnouncementText\(access\.event, message, pretripInfo\)/);
  assert.match(adminLine, /Unable to send LINE announcement card; using text fallback/);
  assert.match(client, /發送群組公告/);
  assert.match(client, /function openLineAnnouncement/);
  assert.match(client, /行前資訊卡/);
  assert.match(eventClient, /class="pretrip-card"/);
  assert.match(lineLib, /行前資訊｜/);
  assert.match(lineLib, /export function activityAnnouncementCard/);
  assert.match(lineLib, /主辦公告 · 活動資訊更新/);
  assert.match(lineLib, /backgroundColor: "#EAF4FF"/);
  assert.match(lineLib, /action: \{ type: "uri", label: "查看活動與最新安排"/);
  assert.match(lineLib, /footer:[\s\S]*paddingAll: "12px"[\s\S]*type: "button", style: "primary"/);
  assert.match(lineLib, /export function activityAnnouncementText/);
  assert.match(lineLib, /announcementText\(message, 1_000\)/);
  assert.match(reminders, /description: events\.description/);
});

test("waitlists preserve capacity while giving managers a deliberate promotion path", async () => {
  const [rsvpRoute, adminRoute, homeClient, eventClient, styles] = await Promise.all([
    readFile(new URL("../app/api/rsvps/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/admin/event/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
    readFile(new URL("../docs/e/app.js", import.meta.url), "utf8"),
    readFile(new URL("../docs/styles.css", import.meta.url), "utf8"),
  ]);
  assert.match(rsvpRoute, /body\.response === "waitlisted"/);
  assert.match(rsvpRoute, /候補遞補為參加/);
  assert.match(adminRoute, /response === "waitlisted"/);
  assert.match(adminRoute, /waitlistPeople/);
  assert.match(homeClient, /data-rsvp-promote/);
  assert.match(homeClient, /加入候補名單/);
  assert.match(eventClient, /加入候補名單/);
  assert.match(eventClient, /候補不會計入名額或活動費用/);
  assert.match(styles, /\.response-pill\.waitlisted/);
});

test("activity change notices use the notification center and keep action buttons aligned", async () => {
  const [eventsRoute, client, styles] = await Promise.all([
    readFile(new URL("../app/api/events/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
    readFile(new URL("../docs/styles.css", import.meta.url), "utf8"),
  ]);
  assert.match(eventsRoute, /notificationChanges/);
  assert.match(eventsRoute, /notificationGroupCount/);
  assert.match(client, /function openLineEventChangeNotification/);
  assert.match(client, /發送活動異動/);
  assert.match(client, /暫不通知/);
  assert.match(styles, /\.notification-action-row \{ display:grid; grid-template-columns:repeat\(2,minmax\(0,1fr\)\); width:100%; gap:12px; margin-top:20px; \}/);
  assert.match(styles, /\.notification-action-row>button \{ display:inline-flex; align-items:center; justify-content:center; width:100%; min-height:52px; text-align:center; \}/);
  assert.match(styles, /\.creator-next-actions,.creator-manager-actions,.creator-existing-group-actions,.notification-action-row \{ grid-template-columns:1fr; \}/);
});

test("completed activities keep their history while repeat activities start clean", async () => {
  const [eventsRoute, rsvpRoute, adminRoute, client, eventClient, reminders] = await Promise.all([
    readFile(new URL("../app/api/events/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/rsvps/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/admin/event/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
    readFile(new URL("../docs/e/app.js", import.meta.url), "utf8"),
    readFile(new URL("../app/api/line/run-reminders/route.ts", import.meta.url), "utf8"),
  ]);
  assert.match(eventsRoute, /body\.status === "completed"/);
  assert.match(rsvpRoute, /event\.status !== "active"/);
  assert.match(rsvpRoute, /這個活動已結束/);
  assert.match(adminRoute, /action === "clone_event"/);
  assert.match(adminRoute, /activityLineGroups/);
  assert.match(adminRoute, /sourceTables/);
  assert.match(adminRoute, /活動已結束，不能再新增報名/);
  assert.match(client, /複製為新活動/);
  assert.match(client, /timePicker\(event\.startTime, "新開始時間"\)/);
  assert.match(client, /timePicker\(event\.endTime \|\| defaultEndTime\(event\.startTime\), "預計結束時間", "endTime"/);
  assert.match(client, /data-time-target="\$\{wheelPrefix\}"/);
  assert.match(client, /name="eventDate" type="date" data-date-wheel/);
  assert.match(client, /enableTimeWheels\(form\);[\s\S]*enableDateWheels\(form\);/);
  assert.match(client, /結束活動/);
  assert.match(client, /LINE 通知中心/);
  assert.match(client, /已結束並移入歷史紀錄/);
  assert.match(eventClient, /此活動已結束/);
  assert.doesNotMatch(eventClient, /id="companions-root"/);
  assert.match(reminders, /eq\(events\.status, "active"\)/);
});

test("manager alert binding replies with its final result without an interim status message", async () => {
  const [webhook, recovery, client] = await Promise.all([
    readFile(new URL("../app/api/line/webhook/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/creator-recovery/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
  ]);
  assert.match(webhook, /pairManagerAlert\(event, match!\[1\], event\.replyToken\)\.catch/);
  assert.match(webhook, /await replyMessages\(replyToken, \[managerBindingCard\(activeEvents\)\]\)/);
  assert.doesNotMatch(webhook, /已收到管理提醒綁定指令，正在確認活動/);
  assert.doesNotMatch(webhook, /pushMessages\(lineUserId, \[managerBindingCard\(activeEvents\)\]\)/);
  assert.match(webhook, /managerBindingCard/);
  assert.match(webhook, /管理提醒綁定碼無效或已超過 10 分鐘/);
  assert.match(recovery, /body\.action === "refresh"/);
  assert.match(recovery, /creator-recovery-\$\{action\}/);
  assert.match(client, /function waitForManagerBindingRefresh/);
  assert.match(client, /action: "refresh", creatorName, editCode/);
  assert.match(client, /data-recovery-status=/);
  assert.match(client, /綁定完成，活動卡已更新/);
});

test("admin child panels return to the active dashboard and past reminders are skipped", async () => {
  const [client, reminders] = await Promise.all([
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
    readFile(new URL("../app/api/line/run-reminders/route.ts", import.meta.url), "utf8"),
  ]);
  assert.match(client, /function refreshAdminDashboard/);
  assert.match(client, /openEventForm\(event, managerAuth, returnToAdmin\)/);
  assert.match(client, /openCloneEvent\(event, managerAuth, returnToAdmin\)/);
  assert.match(client, /function openCloneEvent\(event, managerAuth, returnToAdmin = null\) \{\s*activeModalClose = returnToAdmin/);
  assert.match(client, /openSharePanel\(event, returnToAdmin\)/);
  assert.match(client, /openManagedRsvpEditor\(null, event, managerAuth, returnToAdmin\)/);
  assert.match(client, /openLineGroupPicker\(event, managerAuth, returnToAdmin\)/);
  assert.match(client, /openLinePublish\(event, managerAuth, returnToAdmin\)/);
  assert.match(client, /activeModalClose = returnTo \|\| closeModal/);
  assert.match(reminders, /!Number\.isFinite\(eventTime\) \|\| eventTime <= now/);
});

test("recovered activity cards refresh their titles after returning from management", async () => {
  const client = await readFile(new URL("../docs/app.js", import.meta.url), "utf8");
  assert.match(client, /let isRefreshingRecovery = false/);
  assert.match(client, /if \(isRefreshingRecovery\) return/);
  assert.match(client, /const progress = document\.querySelector\("#recovery-return-status"\)/);
  assert.match(client, /progress\.textContent = "正在重新整理我的活動…"/);
  assert.match(client, /requestJson\("\/creator-recovery", \{ action: "refresh", creatorName, editCode \}\)/);
  assert.match(client, /openRecoveredActivities\(data\.activities \|\| \[\], editCode, creatorName, "我的活動已更新"\)/);
  assert.match(client, /id="recovery-return-status" role="status" aria-live="polite" hidden/);
  assert.match(client, /id="recovery-refresh-status" role="status" aria-live="polite"/);
  assert.match(client, /openSharePanel\(event, refreshRecoveredActivities\)/);
  assert.match(client, /openAdminFromCredential\(event\.id, \{ type: "code", value: editCode \}, null, refreshRecoveredActivities\)/);
  assert.match(client, /never return to the stale recovery snapshot after a saved edit/);
});

test("management UX keeps advanced choices and operational shortcuts easy to reach", async () => {
  const [client, styles, webhook, guide] = await Promise.all([
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
    readFile(new URL("../docs/styles.css", import.meta.url), "utf8"),
    readFile(new URL("../app/api/line/webhook/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../docs/line-bot-guide.html", import.meta.url), "utf8"),
  ]);
  assert.match(client, /class="advanced-settings"/);
  assert.match(client, /<form id="event-form" autocomplete="off">/);
  assert.match(client, /活動名稱[\s\S]*"eventTitle"[\s\S]*type="text"[\s\S]*data-form-type="other"/);
  assert.match(client, /body\.title = String\(body\.eventTitle \|\| ""\)/);
  assert.match(client, /地址[\s\S]*"eventAddress"[\s\S]*type="text"[\s\S]*data-form-type="other"/);
  assert.match(client, /body\.address = String\(body\.eventAddress \|\| ""\)/);
  assert.match(client, /公開方式、名單、名額與費用/);
  assert.match(client, /class="admin-quick-nav"/);
  assert.match(client, /data-dashboard-jump="participant-list"/);
  assert.match(client, /id="payment-management"/);
  assert.match(client, /id="line-notifications"/);
  assert.match(client, /class="line-command-card"/);
  assert.match(client, /已結束／已取消活動/);
  assert.match(styles, /\.advanced-settings/);
  assert.match(styles, /\.admin-quick-nav/);
  assert.match(styles, /\.line-command-card/);
  assert.match(webhook, /activityListCard/);
  assert.match(webhook, /原神啟動 20260930/);
  assert.match(guide, /進階設定/);
  assert.match(guide, /儲存在這台裝置/);
});

test("the guide uses scan-friendly cards and separates group notices from manager alerts", async () => {
  const [guide, styles] = await Promise.all([
    readFile(new URL("../docs/line-bot-guide.html", import.meta.url), "utf8"),
    readFile(new URL("../docs/styles.css", import.meta.url), "utf8"),
  ]);
  assert.match(guide, /class="guide-flow"/);
  assert.match(guide, /class="guide-purpose-grid"/);
  assert.match(guide, /class="guide-purpose group"/);
  assert.match(guide, /class="guide-purpose manager"/);
  assert.match(guide, /群組通知 ≠ 私訊提醒/);
  assert.match(guide, /class="guide-task-grid"/);
  assert.match(guide, /class="guide-choice-grid"/);
  assert.match(styles, /\.guide-flow/);
  assert.match(styles, /\.guide-purpose-grid/);
  assert.match(styles, /\.guide-choice-grid/);
  assert.match(styles, /\.guide-page > \.eyebrow,\.guide-section > \.eyebrow \{ font-size:18px; \}/);
  assert.match(styles, /\.guide-commands \{ display:grid; grid-template-columns:repeat\(3,1fr\)/);
  assert.match(styles, /\.guide-step\.guide-compact > \.primary \{ flex:0 0 auto; margin-top:0/);
  assert.match(styles, /\.guide-section#manage > \.secondary \{ display:flex; width:max-content; margin:20px auto 0/);
  assert.match(styles, /\.guide-compact \{ align-items:stretch; flex-direction:column; \}\.guide-compact \.primary \{ width:100%/);
});

test("creator next-step actions stay aligned across desktop and mobile layouts", async () => {
  const styles = await readFile(new URL("../docs/styles.css", import.meta.url), "utf8");
  assert.match(styles, /\.creator-next-actions \{ display:grid; grid-template-columns:repeat\(4,minmax\(0,1fr\)\); align-items:stretch; width:100%; gap:12px; margin-top:20px; \}/);
  assert.match(styles, /\.creator-next-actions>button,\.creator-next-actions>\.line-share-button \{ display:inline-flex; align-items:center; justify-content:center; width:100%; min-height:58px/);
  assert.match(styles, /\.creator-manager-actions \{ display:grid; grid-template-columns:repeat\(2,minmax\(0,1fr\)\); width:100%; margin-top:12px; \}/);
  assert.match(styles, /\.creator-existing-group-actions \{ display:grid; grid-template-columns:repeat\(2,minmax\(0,1fr\)\); gap:12px; \}/);
  assert.match(styles, /\.creator-next-actions,\.creator-manager-actions,\.creator-existing-group-actions,.notification-action-row \{ grid-template-columns:1fr; \}/);
  assert.match(styles, /\.creator-next-actions>button,\.creator-next-actions>\.line-share-button,\.creator-manager-actions>button,\.creator-existing-group-actions>button,.notification-action-row>button \{ min-height:58px; \}/);
});

test("contact details keep matching field heights and preserve the international-phone guidance", async () => {
  const styles = await readFile(new URL("../docs/styles.css", import.meta.url), "utf8");
  assert.match(styles, /\.contact-fields \{ align-items:start; \}/);
  assert.match(styles, /\.contact-field \{ grid-template-rows:auto 54px minmax\(2\.8em,auto\); align-content:start; min-width:0; \}/);
  assert.match(styles, /\.contact-field input \{ min-height:54px; height:54px; \}/);
  assert.match(styles, /\.contact-field-hint \{ display:block; min-height:2\.8em;[\s\S]*?overflow-wrap:anywhere; \}/);
});

test("site operator overview is separately protected and activity creation has server-side anti-abuse guards", async () => {
  const [operatorRoute, eventsRoute, client, page, styles, schema, init, lifecycle, accessRoute, rsvpRoute, reminderRunner, reminderWorkflow, eventClient] = await Promise.all([
    readFile(new URL("../app/api/site-admin/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/events/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
    readFile(new URL("../docs/index.html", import.meta.url), "utf8"),
    readFile(new URL("../docs/styles.css", import.meta.url), "utf8"),
    readFile(new URL("../db/schema.ts", import.meta.url), "utf8"),
    readFile(new URL("../db/init.ts", import.meta.url), "utf8"),
    readFile(new URL("../lib/event-lifecycle.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/events/access/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/rsvps/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/line/run-reminders/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../.github/workflows/line-reminders.yml", import.meta.url), "utf8"),
    readFile(new URL("../docs/e/app.js", import.meta.url), "utf8"),
  ]);
  assert.match(operatorRoute, /SITE_OPERATOR_CODE/);
  assert.match(operatorRoute, /constantTimeEqual/);
  assert.match(operatorRoute, /siteOperatorCredentials/);
  assert.match(operatorRoute, /hashCredential\(nextCode\)/);
  assert.match(operatorRoute, /verifyOperatorCode/);
  assert.match(operatorRoute, /action === "change_code"/);
  assert.match(operatorRoute, /rateLimit\(request, "site-operator", 5, 15 \* 60 \* 1000\)/);
  assert.match(operatorRoute, /rateLimit\(request, "site-operator-code-change", 2, 24 \* 60 \* 60 \* 1000\)/);
  assert.match(operatorRoute, /const OPERATOR_AUDIT_RETENTION_MS = 30 \* 24 \* 60 \* 60 \* 1000/);
  assert.match(operatorRoute, /function recordOperatorAudit/);
  assert.match(operatorRoute, /recordOperatorAudit\(db, "dashboard_opened"\)/);
  assert.match(operatorRoute, /recordOperatorAudit\(db, "code_changed"\)/);
  assert.match(operatorRoute, /in_progress/);
  assert.match(operatorRoute, /function operatorActivitySort/);
  assert.match(operatorRoute, /schedulerHealthSummary/);
  assert.match(operatorRoute, /SCHEDULER_STALE_AFTER_MS = 20 \* 60 \* 1000/);
  assert.match(operatorRoute, /from\(schedulerHealth\)\.where\(eq\(schedulerHealth\.key, "line-reminders"\)\)/);
  assert.match(operatorRoute, /schedulerRuns\.key, "line-reminders"/);
  assert.match(operatorRoute, /schedulerRuns: recentSchedulerRuns/);
  assert.match(operatorRoute, /history: \{ total: 0, completed: 0, cancelled: 0, attendingPeople: 0 \}/);
  assert.match(operatorRoute, /const historicalActivities = activities\.filter/);
  assert.match(operatorRoute, /history, health, schedulerRuns: recentSchedulerRuns, operatorAudits: recentOperatorAudits, activities/);
  assert.match(operatorRoute, /in_progress: 0, upcoming: 1, completed: 2, cancelled: 3/);
  assert.match(operatorRoute, /left\.operationalStatus === "upcoming" \? leftTime - rightTime : rightTime - leftTime/);
  assert.match(operatorRoute, /lineGroupNames/);
  assert.doesNotMatch(operatorRoute, /editCodeHash|managerTokenHash|participantCodeHash/);
  assert.match(eventsRoute, /rateLimit\(request, "event-create", 3, 10 \* 60 \* 1000\)/);
  assert.match(eventsRoute, /rateLimit\(request, "event-create-daily", 10, 24 \* 60 \* 60 \* 1000\)/);
  assert.match(eventsRoute, /clean\(body\.website, 200\)/);
  assert.match(page, /data-site-operator/);
  assert.match(client, /function openSiteOperator/);
  assert.match(client, /name="website"/);
  assert.match(client, /function renderOperatorDashboard/);
  assert.match(client, /function sortOperatorActivities/);
  assert.match(client, /operatorSortState = \{ key: "operational", direction: "asc" \}/);
  assert.match(client, /data-operator-sort-direction="asc"/);
  assert.match(client, /活動開始時間/);
  assert.match(client, /預計結束時間/);
  assert.match(client, /建立時間/);
  assert.match(client, /operator-sort-key/);
  assert.match(styles, /\.operator-sort-direction button \{ display:inline-flex; align-items:center; justify-content:center;/);
  assert.match(styles, /\.operator-sort \{ align-items:stretch; flex-direction:column; \}/);
  assert.match(styles, /\.operator-sort-direction \{ display:grid; grid-template-columns:repeat\(2,minmax\(0,1fr\)\); \}/);
  assert.match(client, /function changeSiteOperatorCode/);
  assert.match(client, /function openSiteOperatorCodeChange/);
  assert.match(client, /變更管理碼/);
  assert.match(client, /活動到預計結束時間會自動成為已結束/);
  assert.match(client, /function selectedTime\(form, wheelPrefix = "time"\)/);
  assert.match(client, /function hasValidEndTime/);
  assert.match(client, /預計結束時間必須晚於同日的開始時間/);
  assert.match(client, /timePicker\(event\.startTime, "新開始時間"\)[\s\S]*?timePicker\(event\.endTime \|\| defaultEndTime\(event\.startTime\), "預計結束時間", "endTime"/);
  assert.match(client, /in_progress: "進行中"/);
  assert.match(schema, /endTime: text\("end_time"\)/);
  assert.match(init, /ALTER TABLE events ADD COLUMN end_time/);
  assert.match(init, /UPDATE events SET end_time/);
  assert.match(lifecycle, /closeElapsedEvents/);
  assert.match(lifecycle, /status: "completed"/);
  assert.match(lifecycle, /eventDate\.replaceAll\("\/", "-"\)/);
  assert.match(eventsRoute, /validEventSchedule\(eventDate, startTime, endTime\)/);
  assert.match(accessRoute, /closeElapsedEvents/);
  assert.match(rsvpRoute, /closeElapsedEvents/);
  assert.match(reminderRunner, /import \{ closeElapsedEvents \} from "\.\.\/\.\.\/\.\.\/\.\.\/lib\/event-lifecycle"/);
  assert.match(reminderRunner, /const closed = await closeElapsedEvents\(\)/);
  assert.match(reminderRunner, /closedEvents = closed\.size/);
  assert.match(reminderRunner, /db\.insert\(schedulerHealth\)\.values/);
  assert.match(reminderRunner, /db\.insert\(schedulerRuns\)\.values/);
  assert.match(reminderRunner, /status: "failed", stage: runStage/);
  assert.match(reminderRunner, /runStage = "sending_reminders"/);
  assert.match(reminderRunner, /run_at < \$\{auditExpiry\}/);
  assert.match(reminderRunner, /sentReminders = sent\.length/);
  assert.match(reminderRunner, /onConflictDoUpdate/);
  assert.match(reminderWorkflow, /cron: "\*\/5 \* \* \* \*"/);
  assert.match(schema, /export const schedulerHealth = sqliteTable\("scheduler_health"/);
  assert.match(init, /CREATE TABLE IF NOT EXISTS scheduler_health/);
  assert.match(schema, /export const schedulerRuns = sqliteTable\("scheduler_runs"/);
  assert.match(init, /CREATE TABLE IF NOT EXISTS scheduler_runs/);
  assert.match(init, /scheduler_runs_key_run_at/);
  assert.match(schema, /export const siteOperatorAuditLogs = sqliteTable\("site_operator_audit_logs"/);
  assert.match(init, /CREATE TABLE IF NOT EXISTS site_operator_audit_logs/);
  assert.match(init, /site_operator_audit_logs_occurred_at/);
  assert.match(client, /name="nextCode" type="text"[\s\S]*?autocomplete="off" data-secret/);
  assert.match(client, /function schedulerHealthLabel/);
  assert.match(client, /function formatOperatorTimestamp/);
  assert.match(client, /operator-health \$\{healthStatus\}/);
  assert.match(client, /function filterOperatorActivities/);
  assert.match(client, /operatorFilterState = \{ status: "all", query: "", from: "", to: "" \}/);
  assert.match(client, /data-operator-status/);
  assert.match(client, /活動／建立者搜尋/);
  assert.match(client, /operator-date-from/);
  assert.match(client, /operator-date-to/);
  assert.match(client, /operator-history/);
  assert.match(client, /排程與通知稽核/);
  assert.match(client, /function operatorAuditLabel/);
  assert.match(client, /營運安全/);
  assert.match(client, /不保存管理碼、IP 位址、裝置資訊或個資/);
  assert.match(client, /function schedulerStageLabel/);
  assert.match(client, /不保存外部錯誤原文或活動個資/);
  assert.match(client, /超過 20 分鐘未收到成功回報/);
  assert.match(styles, /\.operator-stats/);
  assert.match(styles, /\.operator-health \{ display:grid; grid-template-columns:minmax\(0,1fr\) minmax\(420px,1\.4fr\)/);
  assert.match(styles, /\.operator-health \{ grid-template-columns:1fr; \}/);
  assert.match(styles, /\.operator-filter-status button,\.operator-filter-reset \{ display:inline-flex; align-items:center; justify-content:center;/);
  assert.match(styles, /\.operator-filter-status \{ display:grid; grid-template-columns:repeat\(2,minmax\(0,1fr\)\); \}/);
  assert.match(styles, /\.operator-audit-row \{ grid-template-columns:1fr; \}/);
  assert.match(styles, /\.operator-security li \{ align-items:flex-start; flex-direction:column; \}/);
  assert.match(eventClient, /function downloadCalendar/);
  assert.match(eventClient, /TZID=Asia\/Taipei/);
  assert.match(eventClient, /加入行事曆/);
  assert.match(eventClient, /function showRsvpSaved/);
  assert.match(styles, /\.event-actions \{ display:flex; flex-wrap:wrap; justify-content:center;/);
  assert.match(styles, /\.event-actions \{ display:grid; grid-template-columns:1fr; \}/);
  assert.match(styles, /\.rsvp-success-actions \.primary,\.rsvp-success-actions \.secondary \{ display:inline-flex; align-items:center; justify-content:center;/);
  assert.match(client, /function lineShareUrl/);
  assert.match(client, /function lineShareText/);
  assert.match(client, /function isMobileLineShareDevice/);
  assert.match(client, /function bindLineShareControls/);
  assert.match(client, /https:\/\/line\.me\/R\/share\?text=/);
  assert.doesNotMatch(client, /social-plugins\.line\.me\/lineit\/share/);
  assert.match(client, /複製 LINE 分享內容/);
  assert.match(client, /LINE 分享內容已複製，請貼到 LINE 電腦版聊天/);
  assert.match(client, /分享到 LINE/);
  assert.match(styles, /\.share-actions \{ display:grid; grid-template-columns:repeat\(4,minmax\(0,1fr\)\);/);
  assert.match(styles, /\.share-actions \{ grid-template-columns:1fr; \}/);
  assert.match(styles, /\.share-actions \.primary,\.share-actions \.secondary,\.line-share-button \{ display:inline-flex; align-items:center; justify-content:center;/);
  assert.match(styles, /\.bot-trap/);
});

test("activity creation and cloning preserve the frontend-to-API time contract", async () => {
  const [eventsRoute, adminEventRoute, client] = await Promise.all([
    readFile(new URL("../app/api/events/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/admin/event/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../docs/app.js", import.meta.url), "utf8"),
  ]);

  // These are the fields that make a new activity usable. Keep this explicit
  // contract beside the code so a source sync cannot silently restore an old
  // form while the API still rejects its request.
  const requiredCreateFields = ["title", "creatorName", "eventDate", "startTime", "endTime", "location"];
  const requiredClause = eventsRoute.match(/if \(!title \|\| !creatorName \|\| !eventDate \|\| !startTime \|\| !endTime \|\| !location\)/)?.[0] || "";
  assert.deepEqual([...requiredClause.matchAll(/!(\w+)/g)].map((match) => match[1]), requiredCreateFields);
  assert.match(eventsRoute, /const editCode = clean\(body\.editCode, 80\)/);
  assert.match(eventsRoute, /if \(editCode\.length < 6\)/);

  assert.match(client, /field\('活動名稱 <span>必填<\/span>', "eventTitle",[\s\S]*?'required type="text"/);
  assert.match(client, /body\.title = String\(body\.eventTitle \|\| ""\)/);
  assert.match(client, /"creatorName", event\?\.creatorName, 'required type="text"/);
  assert.match(client, /"eventDate", event\?\.eventDate \|\| localToday\(\), 'required type="date"/);
  assert.match(client, /\$\{timePicker\(event\?\.startTime\)\}/);
  assert.match(client, /timePicker\(event\?\.endTime \|\| defaultEndTime\(event\?\.startTime \|\| "12:00"\), "預計結束時間", "endTime"/);
  assert.match(client, /name="location"[\s\S]*?required type="text"/);
  assert.match(client, /name="editCode" data-secret required minlength="6"/);
  assert.match(client, /body\.startTime = selectedStartTime\(form\)/);
  assert.match(client, /if \(!hasValidEndTime\(body\.startTime, body\.endTime\)\)/);
  assert.match(eventsRoute, /validEventSchedule\(eventDate, startTime, endTime\)/);

  assert.match(client, /<form id="clone-event-form">[\s\S]*?name="eventDate" type="date"[\s\S]*?timePicker\(event\.startTime, "新開始時間"\)[\s\S]*?timePicker\(event\.endTime \|\| defaultEndTime\(event\.startTime\), "預計結束時間", "endTime"/);
  assert.match(client, /values\.startTime = selectedStartTime\(form\)/);
  assert.match(client, /hasValidEndTime\(values\.startTime, values\.endTime\)/);
  assert.match(adminEventRoute, /action === "clone_event"[\s\S]*?validEventSchedule\(eventDate, startTime, endTime\)/);
});
