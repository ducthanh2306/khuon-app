# KHUÔN v2.0 — Hub Bento, QR Trung Tâm, OCR, Thời Gian & Chi Tiêu

Ứng dụng tiện ích cá nhân **tốc độ cao, ưu tiên ngoại tuyến** cho **Android & Web** (React Native + Expo SDK 58), kết hợp màn hình chính **Bento Hub** cùng thanh đáy **5 vị trí với nút QR nổi bật chính giữa**.

> **Tech stack:** Expo SDK 58 · React Native 0.88 · TypeScript · MoMo Trust Sans / Inter / Plus Jakarta Sans · Android ML Kit OCR · Tesseract.js (Web) · React Native SVG · Vitest

---

## Kiến trúc điều hướng & tính năng chính

- **Thanh đáy 5 vị trí + Nút QR Trung tâm:** `Hub·Kho` — `OCR` — **`[QR / Ví]` (nút nổi chính giữa)** — `Thời gian` — `Chi tiêu`.
- **Header gọn + Live Pomodoro Pill:** Hiển thị đồng hồ đếm ngược thu gọn khi Pomodoro đang chạy ở tab khác, nút chuyển nền **Ngọc Sáng (Soft Pearl) / Đêm Đá (Midnight OLED)** và nút `⚙` mở **Cài đặt Sheet** (không chiếm slot thanh đáy).

### 1. `Hub·Kho` — Trang chủ Bento & Kho Mã
- **Bento Hub đầu trang:** Theo dõi ngay **Hạn mức an toàn hôm nay** (chạm nhảy sang Chi tiêu), thẻ **VietQR 1 chạm phóng to toàn màn hình (`1.0×`–`2.0×`)**, và thanh **Pomodoro trực tiếp** (chạm Play/Pause ngay tại trang chủ).
- **Kho Mã thông minh:** Lưu STK, mã code, mẫu tin nhắn (`{{tên}}`, `{{ngày}}`), địa chỉ; đính kèm ảnh phóng to (`ZoomableImageViewer` `1.0×`–`4.5×` kèm nút `X`), tìm kiếm tiếng Việt không dấu, ẩn dữ liệu nhạy cảm (`•••`).

### 2. `QR / Ví` — Trung tâm Quét & Tạo VietQR
- Quét QR trực tiếp hỗ trợ zoom (`1.0×`–`3.0×`), đèn pin, quét từ ảnh thư viện hoặc dán chuỗi.
- **Tạo mã QR & Thẻ VietQR (`VietQR` + `napas 247`):** Lưu danh sách STK hay dùng, tra cứu tên người nhận trực tuyến (im lặng khi ngoại tuyến), tải ảnh PNG, chia sẻ, lưu Kho Mã và nút **`+ Ghi Chi tiêu`** điền sẵn số tiền/nội dung sang tab Chi tiêu.

### 3. `OCR` — Quét chữ thông minh & Bố cục 2D
- Chuẩn hóa hướng EXIF trước khi cắt bằng khung **8 điểm mượt mà** (4 góc, 4 cạnh, kéo khung, vẽ mới).
- Tái tạo bố cục đa cột khoa học (`ocrLayout`), giữ nguyên Việt/Anh/Nhật/Hàn/Trung, tự trích xuất `SĐT`, `EMAIL`, `MÃ / STK`, `URL`, và nhận diện tổng tiền hóa đơn (`extractSuggestedExpenseAmount`) để chuyển nhanh **`+ Ghi Chi tiêu`**.

### 4. `Thời gian` — Pomodoro · To-Do / No-Do · Chiến thuật Môn học
- **Pomodoro chia sẻ toàn app (`usePomodoroTimer`):** Đếm ngược xuyên suốt các tab qua pill trên Header, giữ nguyên thời gian khi Tạm dừng, tích hợp **Lịch sử & Thống kê theo ngày** (chạm để xem chi tiết từng phiên) và chỉnh thời lượng.
- **To-Do / No-Do List & Chiến thuật Môn học:** Đẩy nhanh To-Do hoặc môn học (`25p`) thẳng vào phiên Pomodoro chỉ với 1 chạm.

### 5. `Chi tiêu` — Ngân sách, Hạn mức ngày & Biểu đồ Donut
- Hero card hiển thị **Ngân sách còn lại tháng**, **Hạn mức an toàn / ngày** và **Chi tiêu hôm nay** ngay phía trên form ghi nhanh.
- Biểu đồ tròn Donut tương tác theo **Tháng** hoặc **Năm**, tự nhận bản nháp `QuickExpenseDraft` từ quét QR và hóa đơn OCR.

### 6. `Cài đặt` (Header `⚙`) & Hệ thống Phông chữ Fintech
- Hỗ trợ các bộ font chuyên biệt của ví điện tử & ngân hàng số: **MoMo Trust Sans** (mặc định, kết hợp **MoMo Trust Display**), **Inter**, **Plus Jakarta Sans**, **Be Vietnam Pro**, **JetBrains Mono**, **Hệ thống (SF Pro / Roboto)**, **Serif**.
- Đổi 6 màu nhấn (**Indigo Fintech**, **Royal Bento**, **Emerald**...), 3 mức tương phản, 4 cỡ chữ, Haptics, API VietQR Lookup (tùy chọn) và sao lưu/khôi phục JSON.

---

## Cấu trúc chính

```text
khuon-app/
├── App.tsx                             # Root shell, 5-tab Dock, Settings Modal, Smart Handoffs
├── app.json                            # Expo SDK 58 config, permissions & native plugins
├── eas.json                            # Profiles EAS Build
├── plugins/withWindowsCmakeFix.js      # Fix đường dẫn Ninja CMake trên Windows
└── src/
    ├── types/app.ts                    # Types cho Kho Mã, QR, OCR, Time, Expense, QuickExpenseDraft
    ├── hooks/usePomodoroTimer.ts       # Bộ đếm Pomodoro chia sẻ toàn app
    ├── theme/tokens.ts                 # Soft Pearl / Midnight OLED theme, Indigo/Royal/Emerald & Fintech fonts
    ├── engines/
    │   ├── ocrLayout.ts                # Tái tạo bố cục OCR 2D đa vùng / đa cột
    │   ├── expenseEngine.ts            # Ngân sách, hạn mức ngày, tỷ trọng Donut & tách tiền hóa đơn OCR
    │   ├── qrParser.ts                 # EMVCo VietQR (CRC16), Wi-Fi, vCard, URL
    │   ├── textNormalizer.ts           # Chuẩn hóa tiếng Việt/OCR & trích xuất thực thể
    │   ├── textTools.ts                # Bỏ dấu, biến mẫu {{}}, line diff
    │   └── __tests__/engines.test.ts   # Unit tests (Vitest)
    ├── services/                       # storage (multiGet), bankLookup, ocrService, qrImageSaver, imageVault
    ├── components/                     # AppHeader, ChannelBar (Center QR), ZoomableImageViewer, VietQrFramedCard, ExpenseDonutChart, ImageRegionCropper
    └── screens/                        # VaultScreen (Bento Hub), QrScreen, OcrScreen, TimeScreen, ExpenseScreen, SettingsScreen
```

---

## Cài đặt, Chạy thử & Build file `.apk`

### Cài file `.apk` trực tiếp ở phần Releases
<img width="419" height="191" alt="image" src="https://github.com/user-attachments/assets/df8082a6-af3b-4162-a965-c0ade11fd92f" />

### Chạy & tự build từ mã nguồn

```powershell
cd khuon-app
npm install

# Chạy Web preview
npm run web

# Chạy trên máy ảo / điện thoại Android (Development Build)
npx expo run:android

# Build file APK cài độc lập trên Windows
cd android
.\gradlew.bat :app:assembleRelease
```

File APK release xuất tại `android\app\build\outputs\apk\release\app-release.apk`.  
*(Muốn build riêng cho điện thoại Android ARM 64-bit cho nhẹ và nhanh hơn: thêm `-PreactNativeArchitectures=arm64-v8a` vào sau lệnh trên).*

> Trên Windows, [withWindowsCmakeFix.js](plugins/withWindowsCmakeFix.js) tự cấu hình đường dẫn CMake ngắn (`D:/kcxx` hoặc `C:/kcxx`) và `-DCMAKE_OBJECT_PATH_MAX=225` để tránh lỗi Ninja `Filename longer than 260 characters`.

### Build trên Cloud (EAS Build)

```powershell
npx eas-cli login
npx eas-cli build --platform android --profile preview
```

---

## Kiểm tra mã nguồn & Unit Test

```powershell
npm run typecheck
npm test
```
