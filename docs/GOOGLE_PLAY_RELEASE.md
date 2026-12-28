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

### Capacitor
```bash
npm i @capacitor/core && npm i -D @capacitor/cli && npm i @capacitor/android @capacitor/app
npx cap init "Coral Reef Kingdom" <mã.gói.của.bạn> --web-dir dist
VITE_GEO_ENDPOINT=https://<domain-vercel>/api/geo npm run build
npx cap add android && npx cap sync && npx cap open android
```
Trong Android Studio: Build → Generate Signed Bundle → `.aab`.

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
- [ ] Trang **Chính sách quyền riêng tư** có URL thật + liên kết trong Cài đặt và trên Play Console (hiện chưa có).
- [ ] Nút **Back cứng Android**: game chưa bắt, bấm Back sẽ thoát app. Capacitor: nghe `backButton` của `@capacitor/app` để đóng bảng/tạm dừng.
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
