# Playwright Zero-to-Hero: Học Automation Test thực chiến trên FinLedger (`VIB Max`) & Playbook ghi CV

> **Dành cho người mới bắt đầu từ số 0:** Thay vì học trên mấy trang TODO giả lập nhàm chán, bạn sẽ học **Playwright + TypeScript + Page Object Model (POM) + BDD (Given / When / Then) + API Mocking** ngay trên chính ứng dụng **FinLedger Web App (`apps/web/`)** của dự án `finance-manage-ag` — an toàn 100% nhờ chế độ mock (`?mock=1`), không bao giờ đụng vào Live DB.

---

## Mục lục

1. [Phần 1 — Bắt đầu từ con số 0 (10 phút chạy được bộ test đầu tiên)](#phần-1--bắt-đầu-từ-con-số-0-10-phút-chạy-được-bộ-test-đầu-tiên)
2. [Phần 2 — Tư duy Locator, Auto-Waiting & Assertion chuẩn Production](#phần-2--tư-duy-locator-auto-waiting--assertion-chuẩn-production)
3. [Phần 3 — BDD (Given / When / Then) & Page Object Model (POM) thực chiến](#phần-3--bdd-given--when--then--page-object-model-pom-thực-chiến)
4. [Phần 4 — Kết nối Playwright MCP (`@playwright/mcp`) để dùng AI sinh Test Cases hàng loạt](#phần-4--kết-nối-playwright-mcp-playwrightmcp-để-dùng-ai-sinh-test-cases-hàng-loạt)
5. [Phần 5 — Lộ trình 3 bài tập tự tay code + Mẫu ghi CV QA/Automation Engineer (VN & EN)](#phần-5--lộ-trình-3-bài-tập-tự-tay-code--mẫu-ghi-cv-qaautomation-engineer-vn--en)

---

## Phần 1 — Bắt đầu từ con số 0 (10 phút chạy được bộ test đầu tiên)

### 1.1. Playwright là gì và tại sao nên học?

**Playwright** là framework kiểm thử tự động End-to-End (E2E) mã nguồn mở do Microsoft phát triển. So với các công cụ thế hệ cũ (Selenium), Playwright đang là tiêu chuẩn hàng đầu trong JD tuyển dụng QA/SDET hiện nay vì:

- **Auto-Waiting thông minh:** Tự chờ phần tử hiển thị, ổn định, bấm được rồi mới click — giảm mạnh lỗi test chập chờn (flaky).
- **Đa thiết bị & đa trình duyệt:** Chạy cùng 1 bộ test trên Desktop (`1440×900`) và Mobile (`390×844`, cảm ứng) chỉ bằng cấu hình trong `playwright.config.ts`.
- **Debug cực sướng:** Có sẵn **UI Mode** (chạy và tua lại từng bước như xem video), **HTML Report**, và **Trace Viewer** (ghi lại DOM snapshot + Network + Console tại thời điểm lỗi).
- **Mock API gốc (`page.route()`):** Chặn và giả lập HTTP response ngay trong test mà không cần dựng mock server rời.

### 1.2. Cấu trúc thư mục `e2e/` trong dự án

```text
finance-manage-ag/
├── apps/web/                              # Ứng dụng React + Vite + Tailwind (FinLedger UI)
└── e2e/                                   # Bộ test Playwright độc lập (không làm bẩn code UI)
    ├── package.json                       # Khai báo @playwright/test, typescript & npm scripts
    ├── tsconfig.json                      # Cấu hình TypeScript cho bộ test
    ├── playwright.config.ts               # Cấu hình baseURL, webServer, viewport Desktop/Mobile, Trace
    ├── features/
    │   └── vib_max_card.feature           # Kịch bản BDD (Given / When / Then) dạng ngôn ngữ tự nhiên
    ├── pages/
    │   └── CardDetailPage.ts              # Page Object Model (POM) gói toàn bộ locator & thao tác UI
    └── tests/
        ├── 01-summary-and-kpis.spec.ts        # Desktop: Header, 4 KPI, thu gọn/mở rộng thẻ phụ
        ├── 02-transactions-and-receipt.spec.ts # Desktop: Tìm kiếm, đổi tab, panel biên lai & timeline
        ├── 03-cashback-rules.spec.ts          # Desktop: Tab Cashback & Quy tắc (Cap, 4 hạng Elite, MCC)
        ├── 04-mobile-responsive.spec.ts       # Mobile 390×844: Danh sách thẻ xếp dọc & Bottom Sheet
        └── 05-api-mocking-demo.spec.ts        # Demo chặn API bằng page.route() với payload tùy biến
```

> **Cơ chế tự bật Web Server:** Trong `e2e/playwright.config.ts`, thuộc tính `webServer` đã được cấu hình để tự động chạy `npm --prefix ../apps/web run dev -- --host 127.0.0.1 --port 4173`. Bạn **không cần** mở terminal phụ để khởi động `apps/web` thủ công trước khi chạy test.

### 1.3. Cài đặt (làm 1 lần duy nhất)

Yêu cầu máy đã có **Node.js ≥ 18**. Mở terminal tại thư mục gốc của repo `finance-manage-ag`:

```bash
# 1. Cài dependencies cho Web App (nếu chưa cài)
cd apps/web && npm install && cd ../..

# 2. Cài dependencies cho bộ test Playwright và tải trình duyệt Chromium
cd e2e && npm install && npx playwright install chromium
```

### 1.4. Các lệnh chạy test bạn sẽ dùng mỗi ngày

Chạy các lệnh sau từ bên trong thư mục `e2e/`:

| Lệnh | Tác dụng | Khi nào nên dùng? |
|---|---|---|
| `npm test` | Chạy toàn bộ 5 file test ở chế độ ẩn (headless) trên cả Desktop & Mobile | Kiểm tra nhanh trước khi commit hoặc chạy trên CI |
| `npm run test:ui` | Mở **Playwright UI Mode** (giao diện trực quan, click chạy từng test, soi từng bước) | **Khuyên dùng khi mới học & lúc viết test mới!** |
| `npm run test:headed` | Chạy test có mở cửa sổ Chromium thật để xem robot tự click | Muốn nhìn trực tiếp trình duyệt thao tác |
| `npm run test:desktop` | Chỉ chạy project `desktop-chromium` (`1440×900`) | Debug riêng các màn hình Desktop |
| `npm run test:mobile` | Chỉ chạy project `mobile-chromium` (`390×844`, touch) | Debug riêng giao diện Mobile & Bottom Sheet |
| `npm run report` | Mở **HTML Report** của lần chạy gần nhất (kèm screenshot & Trace khi fail) | Xem báo cáo chi tiết sau khi chạy `npm test` |

**Mẹo công cụ Codegen (ghi thao tác thành code):** Khi muốn xem Playwright gợi ý locator cho một nút bấm mới, chạy web ở chế độ mock rồi mở Codegen:

```bash
# Trong thư mục e2e/ (khi apps/web đang chạy ở cổng 4173)
npx playwright codegen http://127.0.0.1:4173/?mock=1
```

---

## Phần 2 — Tư duy Locator, Auto-Waiting & Assertion chuẩn Production

### 2.1. Tại sao ưu tiên `getByTestId` / `getByRole` / `getByText` thay vì CSS/XPath?

Người mới thường hay copy CSS Selector hoặc XPath từ DevTools kiểu:
```ts
// ❌ RẤT DỄ VỠ: chỉ cần Dev đổi class Tailwind hoặc bọc thêm 1 thẻ <div> là test gãy!
await page.locator('div.flex.gap-4 > div:nth-child(2) > button.text-sm').click();
```

Trong dự án thực tế (Production), QA và Dev thống nhất thứ tự ưu tiên Locator như sau:

1. **`page.getByTestId('...')` (Ưu tiên số 1 cho App có contract rõ ràng):** Dựa trên thuộc tính `data-testid="..."` được gắn cố định vào HTML. Dev đổi màu sắc, đổi layout Tailwind, hay đổi chữ từ tiếng Việt sang tiếng Anh thì test **vẫn xanh 100%**.
2. **`page.getByRole('button', { name: '...' })`:** Tìm theo vai trò ngữ nghĩa (button, tab, textbox, heading) giống cách người dùng thật & trình đọc màn hình nhìn thấy.
3. **`page.getByLabel('...')` / `page.getByPlaceholder('...')`:** Rất gọn cho ô nhập liệu form.
4. **`page.getByText('...')`:** Dùng khi muốn xác nhận nội dung văn bản hiển thị cụ thể.

### 2.2. Auto-Waiting & Web-First Assertions (Nói KHÔNG với `waitForTimeout`)

```ts
// ❌ SAI: Ngủ cứng 3 giây — vừa làm bộ test chậm, vừa hay fail ngẫu nhiên nếu máy lag
await page.waitForTimeout(3000);
expect(await page.getByTestId('kpi-available').isVisible()).toBe(true);

// ✅ CHUẨN: Web-First Assertion — Playwright tự động retry liên tục cho đến khi đạt hoặc hết timeout
await expect(page.getByTestId('kpi-available')).toBeVisible();
await expect(page.getByTestId('receipt-final-price')).toContainText('₫');
```

**Nguyên tắc vàng:** Mọi assertion kiểm tra UI đều phải đặt `await` trước `expect(locator)` (`toBeVisible`, `toBeHidden`, `toHaveText`, `toContainText`, `toHaveCount`, `toHaveAttribute`).

### 2.3. Bảng Map `data-testid` Contract trên trang `VIB Max`

Đây là "bản đồ kho báu" dùng chung giữa `apps/web/` và `e2e/pages/CardDetailPage.ts` (được chốt trong `plans/sprint-14-web-ui-playwright/SPEC.md`):

| Khu vực UI | `data-testid` | Ý nghĩa & Phần tử tương ứng |
|---|---|---|
| **Header & Hành động** | `card-header-title` | Tiêu đề trang thẻ (`VIB Max`) |
| | `cycle-selector` | Bộ chọn kỳ sao kê (ví dụ `2026-12`) |
| | `btn-sync-live` | Nút mở modal cấu hình kết nối Cloudflare Worker Bridge Live |
| | `btn-batch-export` | Nút xuất file chuyển khoản lô (Batch Export) |
| **4 Chỉ số KPI chính** | `kpi-available` | Hạn mức khả dụng (`Available`) |
| | `kpi-debt` | Dư nợ hiện tại (`Utilized Debt`) |
| | `kpi-cashback` | Tiền hoàn tích lũy trong kỳ (`Cashback`) |
| | `kpi-lent` | Tổng số tiền đã quẹt hộ (`Lent`) |
| **Thẻ phụ liên kết** | `linked-cards-toggle` | Nút bấm thu gọn / mở rộng thanh thẻ gia đình liên kết |
| | `linked-cards-list` | Danh sách chip các thẻ phụ khi đang mở |
| **Thanh Tab nghiệp vụ** | `tab-all` | Tab `Tất cả` giao dịch |
| | `tab-expense` | Tab `Chi tiêu` cá nhân |
| | `tab-lent` | Tab `Quẹt hộ` (`lent`) |
| | `tab-refund` | Tab `Chờ hoàn` (`waiting_refund`) |
| | `tab-batch` | Tab `Chờ trả Batch` (`pending_batch`) |
| | `tab-cashback` | Tab `Cashback & Quy tắc` |
| **Tìm kiếm & Lọc** | `txn-search-input` | Ô nhập từ khóa tìm giao dịch (tên shop, ghi chú, người mượn) |
| | `txn-status-filter` | Dropdown lọc trạng thái (`Hoàn tất`, `Đã đối soát`, `Chờ hoàn`...) |
| **Danh sách giao dịch** | `txn-list` | Vùng chứa danh sách giao dịch |
| | `txn-row-<id>` | Từng dòng giao dịch cụ thể theo ID (ví dụ `txn-row-tx-001`) |
| | `txn-empty-state` | Trạng thái hiển thị khi tìm kiếm/lọc không có kết quả nào |
| **Chi tiết Biên lai** | `receipt-panel` | Panel chi tiết bên phải (Desktop `1440×900`) |
| | `receipt-sheet` | Bottom Sheet trượt từ dưới lên (Mobile `390×844`) |
| | `receipt-uuid` | Mã định danh UUID của giao dịch đang chọn |
| | `receipt-copy-uuid` | Nút copy nhanh UUID |
| | `receipt-timeline` | Dòng thời gian trạng thái giao dịch (Transaction Flow Timeline) |
| | `receipt-final-price` | Giá cuối cùng sau hoàn tiền / chia cashback (`Final Price`) |
| **Tab Cashback & Quy tắc** | `cashback-cap-progress` | Thanh tiến độ trần hoàn tiền theo kỳ (`Cap Progress`) |
| | `cashback-tiers-table` | Bảng so sánh 4 hạng Elite của thẻ VIB Max |
| | `cashback-mcc-list` | Danh sách mã ngành hàng (MCC) được tính / loại trừ hoàn tiền |

---

## Phần 3 — BDD (Given / When / Then) & Page Object Model (POM) thực chiến

Nếu viết toàn bộ locator và câu lệnh click trực tiếp vào từng file test, chỉ sau 10 test case code sẽ rối như tơ vò. Dự án này áp dụng **kiến trúc 3 lớp chuẩn doanh nghiệp**:

```text
[1. Feature Spec (Gherkin)]          [2. Page Object Model]              [3. Playwright Test Spec]
e2e/features/vib_max_card.feature ─▶ e2e/pages/CardDetailPage.ts ──────▶ e2e/tests/01..05-*.spec.ts
 (Mô tả hành vi nghiệp vụ)            (Đóng gói Locator & Actions)        (Thực thi Given/When/Then)
```

### 3.1. Lớp 1 — Đọc kịch bản BDD tại `e2e/features/vib_max_card.feature`

BDD (**Behavior-Driven Development**) mô tả phần mềm hoạt động ra sao bằng 3 từ khóa bất hủ:
- **Given** (Giả sử): Trạng thái ban đầu trước khi làm gì (ví dụ: người dùng đang mở trang thẻ `VIB Max` ở chế độ `?mock=1`).
- **When** (Khi): Hành động người dùng thực hiện (ví dụ: bấm tab `Quẹt hộ`, gõ từ khóa vào ô tìm kiếm, chọn dòng giao dịch đầu tiên).
- **Then** (Thì): Kết quả mong đợi hiển thị trên màn hình (ví dụ: panel biên lai hiện đúng UUID, Timeline và Final Price).

Đọc `e2e/features/vib_max_card.feature` trước giúp bạn hiểu **toàn bộ phạm vi kiểm thử** chỉ trong 1 phút mà không cần đọc code.

### 3.2. Lớp 2 — Đọc Page Object Model tại `e2e/pages/CardDetailPage.ts`

Thay vì lặp lại `page.getByTestId('txn-search-input').fill(...)` ở 10 nơi, `CardDetailPage` gom tất cả vào một class TypeScript sạch sẽ:

- **Locators:** Khai báo 1 lần duy nhất (`headerTitle`, `kpiAvailable`, `linkedCardsToggle`, `txnSearchInput`, `receiptPanel`, `receiptSheet`, ...).
- **High-level Actions:** Cung cấp các hàm mang tên nghiệp vụ dễ đọc:
  - `gotoMock()`: Mở `/?mock=1` và chờ trang sẵn sàng.
  - `toggleLinkedCards()`: Bấm `linked-cards-toggle` để đóng/mở danh sách thẻ phụ.
  - `selectTab(tab)`: Chuyển giữa `all`, `expense`, `lent`, `refund`, `batch`, `cashback`.
  - `searchTransactions(keyword)`: Gõ từ khóa vào `txn-search-input`.
  - `openTransactionByIndex(index)`: Click giao dịch thứ `index` trong danh sách để mở biên lai.

Lợi ích lớn nhất: nếu sau này đổi `data-testid` của 1 nút, bạn chỉ cần sửa **đúng 1 dòng** trong `CardDetailPage.ts`, toàn bộ các file test tự cập nhật theo!

### 3.3. Lớp 3 — Kết nối vào Test Spec với `test.step()`

Trong `e2e/tests/*.spec.ts`, mỗi bước BDD được bọc trong `test.step(...)` để khi mở **HTML Report** hoặc **UI Mode**, từng bước `Given / When / Then` hiện lên cực kỳ rõ ràng (rất ăn điểm khi demo cho nhà tuyển dụng):

```ts
test('Người dùng lọc tab Quẹt hộ và xem chi tiết biên lai', async ({ page }) => {
  const cardPage = new CardDetailPage(page);

  await test.step('Given tôi mở trang thẻ VIB Max ở chế độ dữ liệu mẫu (?mock=1)', async () => {
    await cardPage.gotoMock();
  });

  await test.step('When tôi chuyển sang tab Quẹt hộ và chọn giao dịch đầu tiên', async () => {
    await cardPage.selectTab('lent');
    await cardPage.openTransactionByIndex(0);
  });

  await test.step('Then panel biên lai bên phải hiển thị UUID, Timeline và Final Price', async () => {
    await expect(cardPage.receiptPanel).toBeVisible();
    await expect(cardPage.receiptUuid).not.toBeEmpty();
    await expect(cardPage.receiptTimeline).toBeVisible();
    await expect(cardPage.receiptFinalPrice).toContainText('₫');
  });
});
```

**Tóm tắt 5 bộ test mẫu có sẵn trong `e2e/tests/`:**

| File Test | Viewport | Nội dung kiểm thử chính |
|---|---|---|
| `01-summary-and-kpis.spec.ts` | Desktop (`1440×900`) | Header `VIB Max`, 4 KPI hiển thị & định dạng tiền tệ, đóng/mở `linked-cards-list` |
| `02-transactions-and-receipt.spec.ts` | Desktop (`1440×900`) | Search filter, đổi tab `Quẹt hộ`/`Chờ hoàn`, click giao dịch cập nhật `receipt-panel` (UUID, Timeline, Final Price, Copy UUID) |
| `03-cashback-rules.spec.ts` | Desktop (`1440×900`) | Chuyển sang `tab-cashback`, kiểm tra `cashback-cap-progress`, bảng 4 hạng Elite (`cashback-tiers-table`) và `cashback-mcc-list` |
| `04-mobile-responsive.spec.ts` | Mobile (`390×844`) | Layout thẻ xếp dọc trên mobile, chạm giao dịch mở trượt `receipt-sheet` kèm Timeline & Final Price |
| `05-api-mocking-demo.spec.ts` | Desktop | Dùng `page.route()` chặn request API và trả về JSON tùy biến để test độc lập với backend |

### 3.4. Kỹ thuật `page.route()` Mock API — Tuyệt đối không đụng Live DB

Một quy tắc bất biến của `finance-manage-ag` là **không bao giờ để automated test ghi/xóa lên Live DB**. Để kiểm thử cả những tình huống khó tái tạo trên dữ liệu thật (ví dụ: thẻ bị chạm trần cashback 100%, API trả lỗi `500`, hoặc danh sách giao dịch rỗng), ta dùng `page.route()`:

```ts
// Chặn mọi request đi tới API Bridge trước khi mở trang
await page.route('**/api/**', async (route) => {
  await route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      account: { name: 'VIB Max', available_balance: 50_000_000, utilized_debt: 150_000_000 },
      transactions: [],
    }),
  });
});
```

**Tại sao kỹ thuật này cực quan trọng khi đi phỏng vấn QA?**
1. **An toàn (Data Isolation):** Chạy 1.000 lần test vẫn không tạo rác vào database thật.
2. **Nhanh & ổn định (Deterministic):** Không phụ thuộc mạng hay tốc độ backend; kết quả luôn giống nhau 100%.
3. **Test được Negative Cases:** Dễ dàng giả lập `status: 500`, `status: 401`, hoặc độ trễ mạng để kiểm tra UI xử lý lỗi có mượt không.

---

## Phần 4 — Kết nối Playwright MCP (`@playwright/mcp`) để dùng AI sinh Test Cases hàng loạt

Khi bạn đã nắm chắc tư duy Locator, POM và BDD ở Phần 1–3, bạn có thể gắn **Playwright MCP** để AI Agent (Antigravity, Cursor, Claude Code) **tự mở trình duyệt thật, đọc cấu trúc DOM + `data-testid` của `apps/web/` và viết test case mới thay bạn**.

### 4.1. Cấu hình copy-paste `@playwright/mcp`

#### Cách A — Cho Antigravity hoặc Cursor (`.cursor/mcp.json` hoặc cấu hình MCP JSON)

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["@playwright/mcp@latest"]
    }
  }
}
```

#### Cách B — Cho Claude Code (chạy 1 lệnh trong terminal)

```bash
claude mcp add playwright -- npx @playwright/mcp@latest
```

> **Lưu ý bảo mật:** Luôn trỏ Playwright MCP vào `http://127.0.0.1:4173/?mock=1` khi khám phá UI và sinh test. **Không bao giờ** dán `<BRIDGE_API_TOKEN>` thật vào prompt hay file cấu hình MCP.

### 4.2. 3 Mẫu Prompt chuẩn để AI sinh Test Cases chất lượng cao

#### Mẫu 1 — Sinh thêm bộ Test Case mới bám sát POM & BDD
```text
Hãy dùng Playwright MCP mở http://127.0.0.1:4173/?mock=1, kiểm tra trang VIB Max và đối chiếu với e2e/pages/CardDetailPage.ts.
Sau đó viết thêm 3 kịch bản test mới (Positive, Negative, Edge Case) cho tính năng lọc trạng thái (`txn-status-filter`) và tìm kiếm (`txn-search-input`):
1. Bắt buộc dùng lại method từ CardDetailPage (bổ sung method mới nếu cần, chỉ dùng getByTestId theo SPEC.md).
2. Tổ chức theo cấu trúc BDD với test.step('Given ...'), test.step('When ...'), test.step('Then ...').
3. Không dùng waitForTimeout; chỉ dùng Web-First Assertions.
4. Chạy `cd e2e && npm run test:desktop` để xác nhận toàn bộ test pass trước khi báo xong.
```

#### Mẫu 2 — Debug & sửa test bị fail tự động
```text
Test trong file e2e/tests/02-transactions-and-receipt.spec.ts đang fail khi chạy `npm test`.
Hãy dùng Playwright MCP mở http://127.0.0.1:4173/?mock=1, tái hiện đúng các bước Given/When/Then trong file test, kiểm tra thực tế DOM và `data-testid`, giải thích ngắn nguyên nhân gốc rễ (UI đổi hay Locator sai) và sửa lại cho pass 100%.
```

#### Mẫu 3 — Sinh bộ test Mobile Responsive (`390×844`)
```text
Dùng Playwright MCP chuyển viewport sang Mobile 390×844 tại http://127.0.0.1:4173/?mock=1.
Khảo sát luồng: mở tab `Chờ hoàn` (`tab-refund`) -> chạm vào một giao dịch -> kiểm tra Bottom Sheet (`receipt-sheet`) mở ra đúng `receipt-timeline` và `receipt-final-price` -> đóng Bottom Sheet.
Viết thành 1 scenario mới trong `e2e/features/vib_max_card.feature` và implement trong `e2e/tests/04-mobile-responsive.spec.ts` dùng POM `CardDetailPage`.
```

---

## Phần 5 — Lộ trình 3 bài tập tự tay code + Mẫu ghi CV QA/Automation Engineer (VN & EN)

### 5.1. Lộ trình 3 bài tập tự tay code (từ dễ đến khó)

Hãy tạo một branch riêng (ví dụ `git checkout -b practice/playwright-exercises`) rồi tự tay làm lần lượt 3 bài sau:

#### Bài 1 (Dễ — 20 phút): Kiểm thử Tìm kiếm không có kết quả (Empty State)
- **Mục tiêu:** Tự viết 1 test case mới trong `e2e/tests/02-transactions-and-receipt.spec.ts`.
- **Kịch bản BDD:**
  - **Given** tôi mở `VIB Max` ở chế độ `?mock=1`.
  - **When** tôi nhập chuỗi không tồn tại (ví dụ `"KHONG_TON_TAI_999"`) vào `txn-search-input`.
  - **Then** danh sách giao dịch không còn dòng nào và phần tử `txn-empty-state` hiển thị rõ ràng.
- **Tiêu chí đạt:** Chạy `npm run test:ui` thấy test xanh, không dùng `waitForTimeout`, có đủ 3 bước `test.step`.

#### Bài 2 (Trung bình — 40 phút): Kiểm thử Copy UUID & dòng tiền `Chờ hoàn` đa thiết bị
- **Mục tiêu:** Thêm method `copyReceiptUuid()` vào `e2e/pages/CardDetailPage.ts` và viết test xác minh:
  1. Chuyển sang `tab-refund` (`Chờ hoàn`).
  2. Mở giao dịch đầu tiên, kiểm tra `receipt-uuid` đúng định dạng, `receipt-timeline` có ít nhất 2 bước và `receipt-final-price` hiển thị số tiền.
  3. Click `receipt-copy-uuid` và xác nhận UI hiện phản hồi đã sao chép (ví dụ đổi text/trạng thái nút hoặc toast).
- **Tiêu chí đạt:** Chạy pass trên cả `npm run test:desktop` (kiểm tra `receipt-panel`) lẫn `npm run test:mobile` (kiểm tra `receipt-sheet`).

#### Bài 3 (Khó — 60 phút): Mô phỏng Edge Cases bằng `page.route()` & Đọc Trace Viewer
- **Mục tiêu:** Mở rộng `e2e/tests/05-api-mocking-demo.spec.ts` để kiểm thử 2 kịch bản khó:
  1. **Trần Cashback 100%:** Mock dữ liệu có số tiền hoàn đạt tối đa hạn mức kỳ → chuyển sang `tab-cashback` và xác nhận `cashback-cap-progress` hiển thị trạng thái đạt trần.
  2. **Lỗi kết nối Live API (`500`):** Dùng `page.route()` trả về HTTP `500` → xác nhận UI hiển thị thông báo lỗi thân thiện hoặc fallback mượt mà, không bị trắng trang (crash).
- **Tiêu chí đạt:** Cố tình làm fail 1 assertion một lần để luyện mở `npm run report` và xem **Trace Viewer**, sau đó sửa lại cho pass 100%.

---

### 5.2. Mẫu ghi CV QA / Automation Engineer (Chuẩn ATS — Tiếng Việt & Tiếng Anh)

Khi đưa dự án này vào CV, hãy nhấn mạnh **kiến trúc kỹ thuật, khả năng chống flaky, và bảo vệ dữ liệu thật** thay vì chỉ ghi "biết dùng Playwright".

#### A. Khối Kỹ năng (Technical Skills — Copy-paste cho cả CV Việt & Anh)

```text
Automation & Testing: Playwright, TypeScript, Page Object Model (POM), BDD (Gherkin Given/When/Then), API Mocking (page.route), Cross-Viewport Testing (Desktop & Mobile), HTML Reporter & Trace Viewer, Playwright MCP
Tools & Workflow: Git Branching Workflow, Vite / React, REST API & Cloudflare Workers, CI-ready E2E Pipelines
```

#### B. Mẫu mục Dự án — Tiếng Việt (dành cho vị trí QA Automation / Manual-to-Automation Engineer)

> **FinLedger — Nền tảng Quản lý Tài chính Cá nhân & Cashback Thẻ Tín Dụng (`finance-manage-ag`)**
> *Vai trò: QA Automation Engineer / Builder | Công nghệ: Playwright, TypeScript, POM, BDD, Vite/React*
> - Thiết kế và xây dựng bộ kiểm thử tự động E2E từ đầu bằng **Playwright + TypeScript**, áp dụng mô hình **Page Object Model (POM)** kết hợp **BDD (Gherkin `Given / When / Then`)** với 5 bộ spec bao phủ toàn bộ luồng nghiệp vụ thẻ tín dụng (`VIB Max`: KPIs, thẻ phụ, bộ lọc 5 trạng thái giao dịch, bảng biên lai & Timeline, quy tắc 4 hạng Cashback/MCC).
> - Chuẩn hóa hợp đồng `data-testid` (30 test IDs) giữa Frontend và bộ test, kết hợp **Web-First Assertions** giúp loại bỏ hoàn toàn hard-wait (`waitForTimeout`) và giảm thiểu flaky test.
> - Triển khai kiểm thử đa thiết bị tự động trên 2 viewport **Desktop (`1440×900`)** và **Mobile (`390×844`, touch)**, xác minh cả Master-Detail Panel lẫn Mobile Bottom Sheet trong cùng một lần chạy.
> - Áp dụng kỹ thuật **API Interception (`page.route()`)** và chế độ deterministic mock (`?mock=1`) đảm bảo 100% test chạy độc lập, tái lập kết quả ổn định và không bao giờ làm thay đổi Live Database.
> - Tích hợp **HTML Report, Trace Viewer (`on-first-retry`)** và **Playwright MCP (`@playwright/mcp`)** để tăng tốc sinh test case và truy vết lỗi giao diện/mạng trong vài phút.

#### C. Mẫu mục Dự án — Tiếng Anh (ATS-Friendly Resume Bullets)

> **FinLedger — Personal Finance & Credit Card Cashback Platform (`finance-manage-ag`)**
> *QA Automation Engineer / Creator | Playwright, TypeScript, Page Object Model (POM), BDD (Gherkin), API Mocking*
> - Architected a scalable **Playwright + TypeScript** E2E automation framework using **Page Object Model (POM)** and **BDD (`Given / When / Then`)** across 5 test suites covering financial KPIs, multi-state transaction filtering, master-detail receipt timelines, and tiered cashback/MCC rules.
> - Established a shared `data-testid` locator contract (30 test IDs) with Web-First assertions, eliminating flaky CSS/XPath selectors and arbitrary sleeps.
> - Configured cross-viewport execution covering **Desktop (`1440×900`)** and **Mobile (`390×844`, touch-enabled)** projects to validate responsive layouts and mobile bottom-sheet interactions automatically.
> - Implemented deterministic test data isolation via **Playwright `page.route()` API mocking** and fixture mode (`?mock=1`), enabling negative/edge-case verification with zero mutations to the live database.
> - Leveraged **Playwright Trace Viewer**, HTML reporting, and **Playwright MCP (`@playwright/mcp`)** for rapid root-cause debugging and AI-assisted test scenario expansion.

#### D. 3 Câu hỏi phỏng vấn QA Automation hay gặp (trả lời ngay bằng chính dự án này)

1. **"Làm sao bạn xử lý Flaky Test trong Playwright?"**
   - *Trả lời thực chiến:* Tôi thống nhất dùng `data-testid` contract (`SPEC.md`) thay cho CSS/XPath, tuyệt đối không dùng `waitForTimeout`, chỉ dùng Web-First Assertions (`await expect(...).toBeVisible()`), cô lập dữ liệu bằng `?mock=1` / `page.route()`, và bật `trace: 'on-first-retry'` để soi lại DOM + Network ngay khi có lỗi.
2. **"Tại sao lại kết hợp cả POM và BDD (`Given / When / Then`)?"**
   - *Trả lời thực chiến:* File `.feature` và `test.step('Given/When/Then')` giúp báo cáo dễ đọc với cả người không biết code (PM/BA), còn `CardDetailPage.ts` (POM) giúp đóng gói locator để dễ bảo trì khi UI thay đổi — sửa 1 chỗ là cả 5 file spec tự cập nhật.
3. **"Bạn làm thế nào để test E2E không làm hỏng dữ liệu Production?"**
   - *Trả lời thực chiến:* Trong `FinLedger`, toàn bộ test chạy trên chế độ deterministic mock (`?mock=1`) hoặc chặn HTTP request bằng `page.route()` để trả về JSON kiểm soát được, nên bộ test chạy nhanh, kết quả nhất quán và tuyệt đối không chạm vào Live DB.
