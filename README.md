# KHUÔN — Kho Mã, QR, OCR, Quản Lý Thời Gian & Chi Tiêu

Ứng dụng tiện ích cá nhân **tốc độ cao, ưu tiên ngoại tuyến** cho **Android & Web** (React Native + Expo SDK 58), gom gọn các công cụ dùng hằng ngày vào 6 kênh tối giản.

> **Tech stack:** Expo SDK 58 · React Native 0.88 · TypeScript · Android ML Kit OCR · Tesseract.js (Web) · React Native SVG · Vitest

---

## 6 Kênh chức năng chính

### `01 // KHO MÃ`
- Lưu số tài khoản, mã code, mẫu tin nhắn, địa chỉ theo nhóm phân loại (`Ngân hàng`, `Mã / Code`, `Mẫu trả lời`, `Địa chỉ`, `Công việc`, `Khác`).
- **Đính kèm & xem ảnh phóng to toàn màn hình:** hỗ trợ zoom (`1.0×`–`4.5×`, chụm 2 ngón / double-tap / nút zoom), kéo xem chi tiết và nút `X` cố định ở góc trên phải.
- Tìm kiếm tiếng Việt có dấu hoặc không dấu, ghim mục quan trọng, ẩn dữ liệu nhạy cảm (`•••`), biến số động `{{tên}}`, `{{ngày}}`.

### `02 // QUÉT QR`
- Quét QR trực tiếp trong tab hỗ trợ zoom in / zoom out (chụm ngón hoặc preset `1.0×`–`3.0×`), đèn pin, quét từ ảnh thư viện hoặc dán chuỗi.
- **Tạo mã QR & Thẻ VietQR chuyên nghiệp:**
  - **Thẻ VietQR có logo `VietQR` + `napas 247`**, cho phép **lưu danh sách STK hay dùng**, **tải ảnh PNG về máy**, **chia sẻ ảnh**, hoặc lưu thẳng vào Kho Mã.
  - Hỗ trợ **tra cứu tên người nhận** qua VietQR Lookup API khi trực tuyến (im lặng không hiện thông báo lỗi nếu ngoại tuyến/chưa cấu hình).
  - Hỗ trợ tạo QR Văn bản / Link và Wi-Fi QR.

### `03 // QUÉT CHỮ (OCR)`
- Chọn ảnh hoặc chụp camera trực tiếp, **chuẩn hóa hướng EXIF** trước khi cắt.
- **Khung cắt vùng 8 điểm mượt mà** (kéo 4 góc, 4 cạnh, di chuyển khung hoặc vẽ mới trực tiếp bằng tay).
- **Tái tạo bố cục OCR thông minh (`ocrLayout`):** phân cụm theo vùng/cột trong ảnh để ngắt dòng khoa học, làm gọn khoảng trắng (tối đa 1 dấu cách), giữ nguyên ngôn ngữ (Việt, Anh, Nhật, Hàn, Trung) và bóc tách sẵn `SĐT`, `EMAIL`, `MÃ / STK`, `URL`.

### `04 // THỜI GIAN`
- **Pomodoro:** bộ đếm thời gian chuẩn xác (Pomodoro / Nghỉ ngắn / Nghỉ dài), thanh tiến độ, chọn nhiệm vụ đang tập trung, thống kê phiên & tùy chỉnh thời lượng.
- **To-Do List & No-Do List:** danh sách việc cần làm (có thể đẩy thẳng sang Pomodoro) song song danh sách việc tuyệt đối tránh để giữ kỷ luật.
- **Chiến thuật Môn học & Kiến thức:** lưu từng môn học kèm chiến thuật học bài, chiến thuật phòng thi, công thức/kiến thức trọng tâm và mức độ tự tin.

### `05 // CHI TIÊU`
- Theo dõi **Ngân sách còn lại tháng này**, **Hạn mức an toàn trong ngày** (tự động chia đều theo số ngày còn lại hoặc đặt cố định), và **Chi tiêu hôm nay**.
- Ghi nhanh chi tiêu theo nhóm cài sẵn (`Ăn uống`, `Di chuyển`, `Mua sắm`, `Hóa đơn`, `Học tập`, `Sức khỏe`, `Khác`), thiết lập hạn mức tháng / ngày / từng nhóm.
- **Biểu đồ tròn Donut tương tác:** xem tỷ trọng chi tiêu theo nhóm theo **Tháng** hoặc **Năm**, chạm lát cắt để xem chi tiết số tiền và phần trăm.

### `06 // CÀI ĐẶT`
- Tùy biến nền **Giấy / Than chì OLED**, 6 màu nhấn, 3 mức tương phản chữ, phông chữ (`Be Vietnam Pro`, `JetBrains Mono`, `Hệ thống`, `Serif`) và cỡ chữ.
- Cấu hình rung phản hồi (Haptics), ngôn ngữ OCR mặc định, khóa API VietQR Lookup (tùy chọn) và sao lưu/khôi phục JSON qua clipboard.

---

## Cấu trúc chính

```text
khuon-app/
├── App.tsx                             # Root shell, lazy-mounted keep-alive 6 tab
├── app.json                            # Expo SDK 58 config, permissions & native plugins
├── eas.json                            # Profiles EAS Build
├── plugins/withWindowsCmakeFix.js      # Fix đường dẫn Ninja CMake trên Windows
└── src/
    ├── types/app.ts                    # Types cho Kho Mã, QR, OCR, Time, Expense, Settings
    ├── theme/tokens.ts                 # Paper/Charcoal theme, accent & font presets
    ├── engines/
    │   ├── ocrLayout.ts                # Tái tạo bố cục OCR 2D đa vùng / đa cột
    │   ├── expenseEngine.ts            # Tính ngân sách, hạn mức ngày & tỷ trọng biểu đồ
    │   ├── qrParser.ts                 # EMVCo VietQR (CRC16), Wi-Fi, vCard, URL
    │   ├── textNormalizer.ts           # Chuẩn hóa tiếng Việt/OCR & trích xuất thực thể
    │   ├── textTools.ts                # Bỏ dấu, biến mẫu {{}}, line diff
    │   └── __tests__/engines.test.ts   # Unit tests (Vitest)
    ├── services/                       # storage (multiGet), bankLookup, ocrService, qrImageSaver, imageVault
    ├── components/                     # AppHeader, ChannelBar, ZoomableImageViewer, VietQrFramedCard, ExpenseDonutChart, ImageRegionCropper
    └── screens/                        # VaultScreen, QrScreen, OcrScreen, TimeScreen, ExpenseScreen, SettingsScreen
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
