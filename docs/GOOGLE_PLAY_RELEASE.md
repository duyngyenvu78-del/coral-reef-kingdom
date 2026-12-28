# Đưa Coral Reef Kingdom lên Google Play

Game là web tĩnh (`npm run build` → `dist/`) cộng một Edge Function `api/geo.ts` trên Vercel. Chưa có service worker: **bản web không chơi offline**.

## 1. Chọn cách đóng gói

| | TWA (Bubblewrap) | Capacitor |
|---|---|---|
| Nội dung | Mở thẳng trang Vercel trong Chrome | Đóng `dist/` vào app, chạy trong WebView |
| Cập nhật game | Deploy là xong | Phải phát hành bản mới |
| AdMob / Play Billing | Billing qua Digital Goods API; **không dùng được AdMob SDK** | Dùng plugin, được cả hai |
| Offline | Không (cần thêm service worker) | Có |

Muốn có quảng cáo AdMob thì chọn **Capacitor**. Chỉ muốn lên store nhanh, chưa kiếm tiền thì TWA.

### TWA
1. Deploy lên Vercel, kiểm tra `https://<domain>/manifest.webmanifest`.
2. `npx @bubblewrap/cli init --manifest https://<domain>/manifest.webmanifest`
3. `npx @bubblewrap/cli build` → `app-release-bundle.aab`.
4. Đặt `public/.well-known/assetlinks.json` (Bubblewrap tạo ra; dùng SHA-256 của khoá **Play App Signing**), deploy lại. Thiếu bước này app hiện thanh địa chỉ.

### Capacitor (đã cấu hình)
Dự án Android nằm trong `android/`, mã gói `com.coralreefkingdom.game`.
```bash
npm run cap:sync      # build bản store (.env.android) rồi cap sync
npx cap open android  # Build → Generate Signed Bundle → .aab
```
- Luôn dùng `cap:sync`. `npm run build && cap sync` sẽ đóng gói **bản web còn quảng cáo giả và mở ProMax miễn phí**.
- `.env.android` đặt `VITE_GEO_ENDPOINT` và `VITE_HIDE_MOCK_MONETIZATION=true`. Gỡ cờ sau khi gắn AdMob (mục 3) và Play Billing (mục 4).
- Đổi `public/icons/` thì chạy `npm run build:android && node scripts/make-android-icons.mjs`.
- `@capacitor/cli` giữ ở 8.x vì CLI 9 cần Node 24.

## 2. VITE_GEO_ENDPOINT

WebView không có `/api/geo` cục bộ. Đặt biến **lúc build** (lệnh trên, hoặc file `.env.production.local`, đã bị git bỏ qua). API đã cho phép gọi chéo origin và không cache. Gọi lỗi hoặc quá 1,5 giây thì game dùng ngôn ngữ máy, rồi tiếng Anh. TWA không cần biến này.

## 3. Nối AdMob (Capacitor)

Game chỉ gọi `rewarded()` / `maybeInterstitial()` trong `src/ads/ads.ts`. Cài `@capacitor-community/admob`, viết adapter rồi gọi `setAdAdapter()` trong `src/main.tsx`:

```ts
export interface AdAdapter {
  showRewarded(placement: Placement): Promise<boolean>; // true = xem đủ để nhận thưởng
  showInterstitial(): Promise<void>;
}
```
- Giữ nguyên placement: `whale`, `reroll`, `double`, `shopPearls`, `shopShells`, `shopSkin`.
- `dailyCaps`, `interstitialMinStage`, `interstitialCooldownSec` ở `src/ads/adConfig.ts` vẫn do game kiểm soát; adapter không tự đếm.
- `showRewarded` chỉ trả `true` khi SDK báo đã trao thưởng; tải lỗi hay đóng sớm trả `false`.
- Bỏ `<AdOverlay />` (video giả) khỏi bản Android.
- Thêm hộp thoại đồng ý (UMP) cho EEA/UK; khai báo Advertising ID.

## 4. Thay mua giả bằng Google Play Billing

Hiện tab 5 (ProMax) **mở khoá miễn phí sau một hộp xác nhận** (`src/ui/ShopModal.tsx` → `src/game/economy.ts`). **Không được phát hành công khai như vậy** nếu định bán.

| Sản phẩm trong game | Loại trên Play |
|---|---|
| `noAds` | Mua một lần |
| `pearlSack` (Túi Sò Ngọc) | Mua một lần |
| `quickStaff` (Trượng Sạc Nhanh) | Mua một lần |
| `abyssStarter` (Gói Khởi Đầu) | Mua một lần (không consume) |
| `artBundle` (`goldCity`, `solar`, `aurora`) | Mua một lần |

Luồng: bấm mua → Billing (`cordova-plugin-purchase` hoặc RevenueCat) → xác thực giao dịch → mới gọi hàm cấp quyền → **acknowledge trong 3 ngày** (không thì Google hoàn tiền). Thêm "Khôi phục giao dịch" vì quyền đang lưu trong `localStorage` (`crk.save`). Giá hiển thị lấy từ Play, đừng ghi cứng. Đổi dòng `shop.trial` ở cả 12 ngôn ngữ.

## 5. Checklist trước khi nộp

**Việc còn thiếu trong code**
- [ ] **Chính sách quyền riêng tư**: trang `public/privacy.html` và liên kết trong Cài đặt đã có; còn thiếu email liên hệ, deploy và khai URL trên Play Console.
- [x] Nút **Back** Android (`src/ui/back.ts`): đóng bảng, trong trận mở Tạm dừng, ở màn chính thu nhỏ app. Cần thử trên máy thật.
- [ ] `og:image` trong `index.html` đổi thành URL tuyệt đối `https://<domain>/…` (Zalo/Messenger không đọc đường dẫn tương đối). Nên dùng ảnh 1200×630.
- [ ] Icon và feature graphic thật (xem `ASSET_PROMPTS_3D.md`, mục 7).

**Chính sách Play**
- [x] Xoá dữ liệu: Cài đặt → Đặt lại dữ liệu (2 bước). Game không có tài khoản, không lưu gì trên máy chủ.
- [ ] Data safety: khai quốc gia suy từ IP (`/api/geo`, không lưu) và dữ liệu do SDK quảng cáo thu thập.
- [ ] Phân loại nội dung và đối tượng (có quảng cáo, mua trong app; nếu nhắm trẻ em phải theo Families Policy).
- [ ] Công bố tỷ lệ Rương San Hô (đã hiện trong Shop).
- [ ] `targetSdk` theo mức Play yêu cầu tại thời điểm nộp.
- [ ] Tài khoản cá nhân mới: thử nghiệm kín đủ số người, đủ ngày theo yêu cầu hiện hành.

**Ký và phiên bản**
- [ ] Tạo upload keystore, sao lưu ngoài repo, bật Play App Signing. Không commit keystore/mật khẩu.
- [ ] Tăng `versionCode` mỗi lần nộp.

**Máy Android thật**
- [ ] 60 fps ở trận đông quân + trùm; không nóng máy sau 15 phút.
- [ ] Tai thỏ, thanh điều hướng cử chỉ, safe area; xoay ngang/dọc.
- [ ] Âm thanh: khoá màn rồi mở lại, có cuộc gọi đến.
- [ ] Thoát giữa trận, mở lại, "Chơi tiếp" đúng sóng và đội hình.
