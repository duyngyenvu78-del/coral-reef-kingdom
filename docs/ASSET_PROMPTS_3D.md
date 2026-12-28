# Bộ prompt ảnh 3D – Coral Reef Kingdom

Thay hình Canvas 2D bằng sprite WebP render 3D. **Không cần sửa code game**: chép ảnh vào `public/assets/sprites/`, khai báo trong `manifest.json`. Thiếu ảnh nào thì ảnh đó tự quay về hình vẽ bằng code, nên có thể làm dần.

## 1. Prompt chung

Ghép vào **mọi** prompt bên dưới (phần "Global style" đứng trước phần riêng).

**Global style**

```
chibi stylized ocean kingdom game asset, 3D render, clay-toy material with glossy pearl PBR highlights, rounded chunky shapes, key light from top-left at 40 degrees, teal rim light on the opposite edge, soft contact ambient occlusion only under the object, orthographic-like 3/4 view tilted down about 20 degrees, centered, full object inside frame, transparent background
```

**Negative prompt**

```
dark brown ink outline, #492818 stroke, any outline or cel shading, flat vector clipart, photorealism, horror, gore, background scenery, floor plane, hard drop shadow, text, letters, numbers, logo, watermark, signature, frame, cropped parts, extra limbs
```

Quy tắc xuất file:
- WebP có alpha, chất lượng 80–85, sRGB. Công cụ không tạo được nền trong suốt thì render nền xám phẳng rồi tách nền, kiểm tra không còn viền bẩn.
- Đúng tỷ lệ khung ghi ở từng mục (game kéo ảnh vừa khít khung, sai tỷ lệ là bị méo).
- Vật đứng trên đất: đáy chân chạm **mép dưới** ảnh, căn giữa theo chiều ngang.
- Bóng tiếp xúc chỉ được mờ và nhỏ; game đã tự vẽ bóng dưới quân.
- Giữ cùng một nhân vật giữa các cấp: tạo cấp 1 trước, dùng làm ảnh tham chiếu cho cấp 2–5.

## 2. Chiến binh (20 ảnh tiến hoá)

Mỗi ảnh 384×384 px, ≤ 45 KB. File và key: `<quân>_c<cấp>`, ví dụ `turtle_c3`.
Có ảnh `_cN` thì game không đắp thêm giáp/cánh vẽ bằng code (bệ đỡ theo cấp vẫn còn).


### Rùa Khiên Hổ Phách (`turtle`)

Làm thêm một ảnh gốc `turtle.webp` (dáng cấp 1): dùng ở màn hình chính, và thay cho cấp nào chưa có ảnh riêng.


**C1 – Con non** → `turtle_c1.webp`

```
a cute sea turtle guardian, mint-to-emerald green skin, big round amber-gold shell shield, determined friendly eyes, facing the viewer, tiny baby form, no armor, very round proportions
```


**C2 – Thủ vệ** → `turtle_c2.webp`

```
a cute sea turtle guardian, mint-to-emerald green skin, big round amber-gold shell shield, determined friendly eyes, facing the viewer, slightly bigger, small jade-teal shoulder guards and a jade gem on the chest, two small teal fins behind
```


**C3 – Chiến binh** → `turtle_c3.webp`

```
a cute sea turtle guardian, mint-to-emerald green skin, big round amber-gold shell shield, determined friendly eyes, facing the viewer, warrior form, sapphire-blue pauldrons and chest plate with a pearl, two blue crystal clusters rising behind the shoulders
```


**C4 – Tinh anh** → `turtle_c4.webp`

```
a cute sea turtle guardian, mint-to-emerald green skin, big round amber-gold shell shield, determined friendly eyes, facing the viewer, elite form, spiked amethyst-violet armor, violet-pink energy veins, three tall violet crystals behind
```


**C5 – Thần thoại** → `turtle_c5.webp`

```
a cute sea turtle guardian, mint-to-emerald green skin, big round amber-gold shell shield, determined friendly eyes, facing the viewer, mythic form, golden armor, glowing golden aura and two wings made of coral behind, majestic
```


### Tôm Hùm Càng Búa (`lobster`)

Làm thêm một ảnh gốc `lobster.webp` (dáng cấp 1): dùng ở màn hình chính, và thay cho cấp nào chưa có ảnh riêng.


**C1 – Con non** → `lobster_c1.webp`

```
a cute coral-red lobster warrior with two oversized hammer-shaped claws, long antennae, confident grin, facing the viewer, tiny baby form, no armor, very round proportions
```


**C2 – Thủ vệ** → `lobster_c2.webp`

```
a cute coral-red lobster warrior with two oversized hammer-shaped claws, long antennae, confident grin, facing the viewer, slightly bigger, small jade-teal shoulder guards and a jade gem on the chest, two small teal fins behind
```


**C3 – Chiến binh** → `lobster_c3.webp`

```
a cute coral-red lobster warrior with two oversized hammer-shaped claws, long antennae, confident grin, facing the viewer, warrior form, sapphire-blue pauldrons and chest plate with a pearl, two blue crystal clusters rising behind the shoulders
```


**C4 – Tinh anh** → `lobster_c4.webp`

```
a cute coral-red lobster warrior with two oversized hammer-shaped claws, long antennae, confident grin, facing the viewer, elite form, spiked amethyst-violet armor, violet-pink energy veins, three tall violet crystals behind
```


**C5 – Thần thoại** → `lobster_c5.webp`

```
a cute coral-red lobster warrior with two oversized hammer-shaped claws, long antennae, confident grin, facing the viewer, mythic form, golden armor, glowing golden aura and two wings made of coral behind, majestic
```


### Bạch Tuộc Mực Tím (`octopus`)

Làm thêm một ảnh gốc `octopus.webp` (dáng cấp 1): dùng ở màn hình chính, và thay cho cấp nào chưa có ảnh riêng.


**C1 – Con non** → `octopus_c1.webp`

```
a cute violet octopus mage with big glossy eyes and curled tentacles, a small bead of purple ink, facing the viewer, tiny baby form, no armor, very round proportions
```


**C2 – Thủ vệ** → `octopus_c2.webp`

```
a cute violet octopus mage with big glossy eyes and curled tentacles, a small bead of purple ink, facing the viewer, slightly bigger, small jade-teal shoulder guards and a jade gem on the chest, two small teal fins behind
```


**C3 – Chiến binh** → `octopus_c3.webp`

```
a cute violet octopus mage with big glossy eyes and curled tentacles, a small bead of purple ink, facing the viewer, warrior form, sapphire-blue pauldrons and chest plate with a pearl, two blue crystal clusters rising behind the shoulders
```


**C4 – Tinh anh** → `octopus_c4.webp`

```
a cute violet octopus mage with big glossy eyes and curled tentacles, a small bead of purple ink, facing the viewer, elite form, spiked amethyst-violet armor, violet-pink energy veins, three tall violet crystals behind
```


**C5 – Thần thoại** → `octopus_c5.webp`

```
a cute violet octopus mage with big glossy eyes and curled tentacles, a small bead of purple ink, facing the viewer, mythic form, golden armor, glowing golden aura and two wings made of coral behind, majestic
```


### Cá Ngựa Tia Sáng (`seahorse`)

Làm thêm một ảnh gốc `seahorse.webp` (dáng cấp 1): dùng ở màn hình chính, và thay cho cấp nào chưa có ảnh riêng.


**C1 – Con non** → `seahorse_c1.webp`

```
a cute golden-yellow seahorse archer, curled tail, translucent fin, a small beam of light at the snout, facing the viewer, tiny baby form, no armor, very round proportions
```


**C2 – Thủ vệ** → `seahorse_c2.webp`

```
a cute golden-yellow seahorse archer, curled tail, translucent fin, a small beam of light at the snout, facing the viewer, slightly bigger, small jade-teal shoulder guards and a jade gem on the chest, two small teal fins behind
```


**C3 – Chiến binh** → `seahorse_c3.webp`

```
a cute golden-yellow seahorse archer, curled tail, translucent fin, a small beam of light at the snout, facing the viewer, warrior form, sapphire-blue pauldrons and chest plate with a pearl, two blue crystal clusters rising behind the shoulders
```


**C4 – Tinh anh** → `seahorse_c4.webp`

```
a cute golden-yellow seahorse archer, curled tail, translucent fin, a small beam of light at the snout, facing the viewer, elite form, spiked amethyst-violet armor, violet-pink energy veins, three tall violet crystals behind
```


**C5 – Thần thoại** → `seahorse_c5.webp`

```
a cute golden-yellow seahorse archer, curled tail, translucent fin, a small beam of light at the snout, facing the viewer, mythic form, golden armor, glowing golden aura and two wings made of coral behind, majestic
```


### Sáu quân mở theo chương

Cùng quy tắc như trên: ánh sáng 40° từ trên-trái, rim light, bóng tiếp xúc mềm, **không** viền nâu `#492818`. Bệ tròn theo cấp do code vẽ, không vẽ vào ảnh.


#### Hải Quỳ Ngọc Hồng (`anemone`)

Ảnh gốc `anemone.webp` dùng dáng C1.


**C1 – Con non** → `anemone_c1.webp`

```
a cute pastel pink sea anemone healer with a cup-shaped body, short chunky tentacles tipped with pearl beads, a pearl bud on top, gentle friendly eyes, facing the viewer, tiny baby form, no armor, very round proportions
```


**C2 – Thủ vệ** → `anemone_c2.webp`

```
a cute pastel pink sea anemone healer with a cup-shaped body, short chunky tentacles tipped with pearl beads, a pearl bud on top, gentle friendly eyes, facing the viewer, slightly bigger, small jade-teal shoulder guards and a jade gem on the chest, two small teal fins behind
```


**C3 – Chiến binh** → `anemone_c3.webp`

```
a cute pastel pink sea anemone healer with a cup-shaped body, short chunky tentacles tipped with pearl beads, a pearl bud on top, gentle friendly eyes, facing the viewer, warrior form, sapphire-blue pauldrons and chest plate with a pearl, two blue crystal clusters rising behind
```


**C4 – Tinh anh** → `anemone_c4.webp`

```
a cute pastel pink sea anemone healer with a cup-shaped body, short chunky tentacles tipped with pearl beads, a pearl bud on top, gentle friendly eyes, facing the viewer, elite form, spiked amethyst-violet armor, violet-pink energy veins, three tall violet crystals behind
```


**C5 – Thần thoại** → `anemone_c5.webp`

```
a cute pastel pink sea anemone healer with a cup-shaped body, short chunky tentacles tipped with pearl beads, a pearl bud on top, gentle friendly eyes, facing the viewer, mythic form, golden armor and crown, glowing golden aura and two wings made of coral behind, majestic
```


#### Cá Nóc Băng Gai (`puffer`)

Ảnh gốc `puffer.webp` dùng dáng C1.


**C1 – Con non** → `puffer_c1.webp`

```
a cute round ice-blue and snow-white pufferfish with translucent crystal ice spikes all around, small fins, facing the viewer, tiny baby form, no armor, very round proportions
```


**C2 – Thủ vệ** → `puffer_c2.webp`

```
a cute round ice-blue and snow-white pufferfish with translucent crystal ice spikes all around, small fins, facing the viewer, slightly bigger, small jade-teal shoulder guards and a jade gem on the chest, two small teal fins behind
```


**C3 – Chiến binh** → `puffer_c3.webp`

```
a cute round ice-blue and snow-white pufferfish with translucent crystal ice spikes all around, small fins, facing the viewer, warrior form, sapphire-blue pauldrons and chest plate with a pearl, two blue crystal clusters rising behind
```


**C4 – Tinh anh** → `puffer_c4.webp`

```
a cute round ice-blue and snow-white pufferfish with translucent crystal ice spikes all around, small fins, facing the viewer, elite form, spiked amethyst-violet armor, violet-pink energy veins, three tall violet crystals behind
```


**C5 – Thần thoại** → `puffer_c5.webp`

```
a cute round ice-blue and snow-white pufferfish with translucent crystal ice spikes all around, small fins, facing the viewer, mythic form, golden armor and crown, glowing golden aura and two wings made of coral behind, majestic
```


#### Sao Biển Tinh Hỏa (`starfish`)

Ảnh gốc `starfish.webp` dùng dáng C1.


**C1 – Con non** → `starfish_c1.webp`

```
a cute coral-orange five-armed starfish with rounded arms, pearl dots and two tiny flames floating beside it, facing the viewer, tiny baby form, no armor, very round proportions
```


**C2 – Thủ vệ** → `starfish_c2.webp`

```
a cute coral-orange five-armed starfish with rounded arms, pearl dots and two tiny flames floating beside it, facing the viewer, slightly bigger, small jade-teal shoulder guards and a jade gem on the chest, two small teal fins behind
```


**C3 – Chiến binh** → `starfish_c3.webp`

```
a cute coral-orange five-armed starfish with rounded arms, pearl dots and two tiny flames floating beside it, facing the viewer, warrior form, sapphire-blue pauldrons and chest plate with a pearl, two blue crystal clusters rising behind
```


**C4 – Tinh anh** → `starfish_c4.webp`

```
a cute coral-orange five-armed starfish with rounded arms, pearl dots and two tiny flames floating beside it, facing the viewer, elite form, spiked amethyst-violet armor, violet-pink energy veins, three tall violet crystals behind
```


**C5 – Thần thoại** → `starfish_c5.webp`

```
a cute coral-orange five-armed starfish with rounded arms, pearl dots and two tiny flames floating beside it, facing the viewer, mythic form, golden armor and crown, glowing golden aura and two wings made of coral behind, majestic
```


#### Tôm Tít Tia Chớp (`mantis`)

Ảnh gốc `mantis.webp` dùng dáng C1.


**C1 – Con non** → `mantis_c1.webp`

```
a cute electric-blue and silver mantis shrimp with big stalk eyes, two round club claws, segmented armor and a small yellow lightning mark, facing the viewer, tiny baby form, no armor, very round proportions
```


**C2 – Thủ vệ** → `mantis_c2.webp`

```
a cute electric-blue and silver mantis shrimp with big stalk eyes, two round club claws, segmented armor and a small yellow lightning mark, facing the viewer, slightly bigger, small jade-teal shoulder guards and a jade gem on the chest, two small teal fins behind
```


**C3 – Chiến binh** → `mantis_c3.webp`

```
a cute electric-blue and silver mantis shrimp with big stalk eyes, two round club claws, segmented armor and a small yellow lightning mark, facing the viewer, warrior form, sapphire-blue pauldrons and chest plate with a pearl, two blue crystal clusters rising behind
```


**C4 – Tinh anh** → `mantis_c4.webp`

```
a cute electric-blue and silver mantis shrimp with big stalk eyes, two round club claws, segmented armor and a small yellow lightning mark, facing the viewer, elite form, spiked amethyst-violet armor, violet-pink energy veins, three tall violet crystals behind
```


**C5 – Thần thoại** → `mantis_c5.webp`

```
a cute electric-blue and silver mantis shrimp with big stalk eyes, two round club claws, segmented armor and a small yellow lightning mark, facing the viewer, mythic form, golden armor and crown, glowing golden aura and two wings made of coral behind, majestic
```


#### Cá Mao Tiên Từ Trường (`lionfish`)

Ảnh gốc `lionfish.webp` dùng dáng C1.


**C1 – Con non** → `lionfish_c1.webp`

```
a cute indigo lionfish with a fan of soft glowing fin rays tipped with teal light, cyan stripes, facing the viewer, tiny baby form, no armor, very round proportions
```


**C2 – Thủ vệ** → `lionfish_c2.webp`

```
a cute indigo lionfish with a fan of soft glowing fin rays tipped with teal light, cyan stripes, facing the viewer, slightly bigger, small jade-teal shoulder guards and a jade gem on the chest, two small teal fins behind
```


**C3 – Chiến binh** → `lionfish_c3.webp`

```
a cute indigo lionfish with a fan of soft glowing fin rays tipped with teal light, cyan stripes, facing the viewer, warrior form, sapphire-blue pauldrons and chest plate with a pearl, two blue crystal clusters rising behind
```


**C4 – Tinh anh** → `lionfish_c4.webp`

```
a cute indigo lionfish with a fan of soft glowing fin rays tipped with teal light, cyan stripes, facing the viewer, elite form, spiked amethyst-violet armor, violet-pink energy veins, three tall violet crystals behind
```


**C5 – Thần thoại** → `lionfish_c5.webp`

```
a cute indigo lionfish with a fan of soft glowing fin rays tipped with teal light, cyan stripes, facing the viewer, mythic form, golden armor and crown, glowing golden aura and two wings made of coral behind, majestic
```


#### Ốc Anh Vũ Pháo Ngọc (`nautilus`)

Ảnh gốc `nautilus.webp` dùng dáng C1.


**C1 – Con non** → `nautilus_c1.webp`

```
a cute creamy-white nautilus with gold-striped spiral shell and a small gold-rimmed pearl cannon on its back, facing the viewer, tiny baby form, no armor, very round proportions
```


**C2 – Thủ vệ** → `nautilus_c2.webp`

```
a cute creamy-white nautilus with gold-striped spiral shell and a small gold-rimmed pearl cannon on its back, facing the viewer, slightly bigger, small jade-teal shoulder guards and a jade gem on the chest, two small teal fins behind
```


**C3 – Chiến binh** → `nautilus_c3.webp`

```
a cute creamy-white nautilus with gold-striped spiral shell and a small gold-rimmed pearl cannon on its back, facing the viewer, warrior form, sapphire-blue pauldrons and chest plate with a pearl, two blue crystal clusters rising behind
```


**C4 – Tinh anh** → `nautilus_c4.webp`

```
a cute creamy-white nautilus with gold-striped spiral shell and a small gold-rimmed pearl cannon on its back, facing the viewer, elite form, spiked amethyst-violet armor, violet-pink energy veins, three tall violet crystals behind
```


**C5 – Thần thoại** → `nautilus_c5.webp`

```
a cute creamy-white nautilus with gold-striped spiral shell and a small gold-rimmed pearl cannon on its back, facing the viewer, mythic form, golden armor and crown, glowing golden aura and two wings made of coral behind, majestic
```


## 3. Skin chiến binh (4 bộ)

384×384 px, ≤ 45 KB. Ghép mô tả quân (mục 2) với mô tả skin. Key: `<quân>_<skin>` (16 ảnh), ví dụ `lobster_solar`.
Không có ảnh skin thì game tự phủ màu + phụ kiện lên ảnh quân gốc. Muốn vẽ riêng từng cấp: `<quân>_<skin>_c<cấp>`.

Thứ tự ưu tiên game dùng: `turtle_amber_c3` → `turtle_c3` → `turtle_amber` → `turtle` → hình vẽ bằng code.

**Lưu ý:** nếu đã có `turtle_c3` thì người mặc skin Hổ Phách ở cấp 3 sẽ thấy `turtle_c3` được phủ màu skin (amber/quartz/solar có phủ màu; festival chỉ thêm phụ kiện).


**Hổ Phách Cổ Đại** (`amber`): `turtle_amber.webp`, `lobster_amber.webp`, `octopus_amber.webp`, `seahorse_amber.webp`

```
<mô tả quân>, ancient amber skin: warm honey-orange translucent amber tint, amber gems embedded in the body
```


**Thạch Anh Phát Quang** (`quartz`): `turtle_quartz.webp`, `lobster_quartz.webp`, `octopus_quartz.webp`, `seahorse_quartz.webp`

```
<mô tả quân>, glowing quartz skin: violet-to-teal crystalline tint, luminous quartz shards on the shoulders
```


**San Hô Lễ Hội** (`festival`): `turtle_festival.webp`, `lobster_festival.webp`, `octopus_festival.webp`, `seahorse_festival.webp`

```
<mô tả quân>, festival coral skin: pink and yellow flower-like coral garland, confetti pearls, party colors
```


**Chiến Thần Thái Dương** (`solar`): `turtle_solar.webp`, `lobster_solar.webp`, `octopus_solar.webp`, `seahorse_solar.webp`

```
<mô tả quân>, sun warlord skin: radiant gold plating and a sunburst halo of orange-gold rays behind the head
```


## 4. Quái và trùm

Ảnh vuông, quay mặt về người chơi, chân ở mép dưới. Game tự phóng to trùm, tự phủ màu cho trạng thái giáp/biến dị, nên **không** vẽ hiệu ứng trạng thái vào ảnh. Key nằm trong nhóm `units`.


**Cua Gai** → `crab.webp` · 256×256 px · ≤ 30 KB

```
a small mischievous magenta-pink crab with amber crystal spikes on its shell, raised pincers
```


**Cua con (boss gọi ra)** → `crablet.webp` · 192×192 px · ≤ 20 KB

```
a tiny baby version of the spiky magenta crab, oversized eyes
```


**Cua Đá Giáp** → `stoneCrab.webp` · 256×256 px · ≤ 35 KB

```
a sturdy crab wearing a grey-teal rock armor shell with patches of green moss
```


**Cá Kiếm** → `swordfish.webp` · 256×256 px · ≤ 30 KB

```
a swift blue swordfish seen head-first swimming toward the viewer, sword pointing down-forward
```


**Sứa Điện** → `jelly.webp` · 256×256 px · ≤ 30 KB

```
an electric jellyfish with a yellow and violet translucent bell, small lightning sparks
```


**Ốc Mượn Hồn Giáp Đá** → `hermit.webp` · 256×256 px · ≤ 35 KB

```
an orange hermit crab inside a heavy grey stone spiral shell
```


**Cá Mập Búa** → `hammerShark.webp` · 256×256 px · ≤ 35 KB

```
a chubby slate-blue hammerhead shark facing the viewer, cheeky toothy grin
```


**Mảnh đá (boss gọi ra)** → `shard.webp` · 192×192 px · ≤ 20 KB

```
a small living rock shard creature, brown-grey with tiny eyes
```


**Cua Hoàng Đế (boss 2-5)** → `emperor.webp` · 512×512 px · ≤ 80 KB

```
a huge regal red-orange king crab with a golden crest and barnacle armor, imposing but cute
```


**Đại Ốc Nham Thạch (boss 3-5)** → `volcano.webp` · 512×512 px · ≤ 80 KB

```
a giant volcanic conch creature, dark basalt spiral shell with glowing orange cracks and fire crystals
```


**Trùm Bạch Tuộc Khổng Lồ (boss 4-5)** → `octoLord.webp` · 512×512 px · ≤ 90 KB

```
a giant deep-purple octopus overlord with a crown of amber crystals and pink spots
```


**Thủy Quái Cổ Đại – phase 1 (boss 5-5)** → `ancient.webp` · 512×512 px · ≤ 100 KB

```
an ancient sea leviathan in dark teal stone plate armor with cyan glowing runes, calm menacing eyes
```


**Thủy Quái Cổ Đại – phase 2** → `ancient2.webp` · 512×512 px · ≤ 100 KB

```
the same ancient leviathan with armor broken off, exposed magenta-violet glowing core, enraged; keep identical silhouette and scale as phase 1
```


### Quái và trùm Chương 6–10

**Cua Dung Nham (mini-boss ch.6)** → `magmaCrab.webp` · 384×384 px · ≤ 40 KB

```
a stocky basalt crab with glowing amber lava cracks and three crystal-like flame shards on its back, grumpy eyes
```

**Cự Ốc Lò Nhiệt (boss 6-5)** → `furnace.webp` · 512×512 px · ≤ 90 KB

```
a giant conch whose shell is a blue-grey basalt furnace with three stubby chimneys and a glowing amber core
```

**Nhím Băng (mini-boss ch.7)** → `iceUrchin.webp` · 384×384 px · ≤ 40 KB

```
a round teal sea urchin with thick translucent ice-crystal spines
```

**Bạo Chúa Băng Hải (boss 7-5)** → `glacier.webp` · 512×512 px · ≤ 90 KB

```
a huge crab emperor made of pale turquoise glacier ice with a crown of ice spikes
```

**Lươn Mỏ Neo (mini-boss ch.8)** → `anchorEel.webp` · 384×384 px · ≤ 40 KB

```
a coiled verdigris-green eel with brass portholes-like spots dragging a small rusty anchor
```

**Vua Giáp Xác Tàu (boss 8-5)** → `wreckKing.webp` · 512×512 px · ≤ 100 KB

```
a huge teal crab carrying the broken stern of a wooden shipwreck on its back, two anchors as trophies, a warm yellow lantern
```

**Đuối Bão (mini-boss ch.9)** → `stormRay.webp` · 384×384 px · ≤ 40 KB

```
a violet manta ray with yellow lightning markings on both wings and a thin curled tail
```

**Sứa Đại Đế (boss 9-5)** → `jellyEmperor.webp` · 512×512 px · ≤ 100 KB

```
a majestic magenta glowing jellyfish wearing a golden crown, small yellow spark crystals on its bell
```

**Cận Vệ Vực Sâu (mini-boss ch.10)** → `abyssGuard.webp` · 384×384 px · ≤ 40 KB

```
an indigo hermit-crab temple guard with a golden shield and a crystal-tipped spear
```

**Chúa Tể Đại Dương (boss 10-5)** → `primordial.webp` · 512×512 px · ≤ 110 KB

```
an ancient ocean sovereign in violet-blue stone armor with gold inlays, a golden crown and two fans of purple crystals behind it
```

## 5. Công trình Living Kingdom (nhóm `buildings`)

Đáy công trình ở mép dưới. Đèn, đèn lồng, cá và cực quang chuyển động vẫn do code vẽ đè lên theo vị trí của hình cũ: giữ bố cục gần giống hình hiện tại (đỉnh đèn hải đăng ở trên cùng, cổng vòm rỗng ở giữa) và soát lại sau khi thả ảnh.


**Tháp Hải Đăng Pha Lê** → `lighthouse.webp` · 288×752 px · ≤ 70 KB

```
a slender coral lighthouse with a glowing crystal lantern on top
```


**Vườn Hải Quỳ Phát Quang** → `anemoneGarden.webp` · 400×224 px · ≤ 45 KB

```
a cluster of three bioluminescent sea anemones in pink, teal and violet
```


**Tượng Đài Vỏ Ốc Hổ Phách** → `conchMonument.webp` · 320×672 px · ≤ 70 KB

```
a tall monument of a giant amber conch shell on a pearl pedestal
```


**Cổng Khải Hoàn Thành Cổ** → `triumphArch.webp` · 750×588 px · ≤ 90 KB

```
an ancient sunken-city triumphal arch with coral growth and teal gems, open in the middle
```


**Cung Điện Ngọc Trai** → `palace.webp` · 660×486 px · ≤ 90 KB

```
a fairytale pearl palace with shell domes and soft aqua windows
```


Năm đài Chương 6–10 đứng thành hàng nhỏ ở tiền cảnh màn chính. Ánh sáng 40° từ trên-trái, rim light, bóng tiếp xúc mềm, không viền nâu `#492818` (đã có trong prompt chung và negative prompt ở mục 1).


**Lò Thủy Nhiệt (Chương 6)** → `ventForge.webp` · 264×336 px · ≤ 45 KB

```
three warm basalt hydrothermal chimneys with glowing orange vents and rising bubbles on a round pearl-stone plinth with a gold ring
```


**Tháp Băng Pha Lê (Chương 7)** → `iceSpire.webp` · 264×336 px · ≤ 45 KB

```
a cluster of translucent cyan ice crystal shards, one tall central spire, on a frosted round plinth with a gold ring
```


**Đài Tưởng Niệm Tàu Đắm (Chương 8)** → `wreckMemorial.webp` · 264×336 px · ≤ 45 KB

```
a bronze-gold ship steering wheel with pearl handles on a short wooden post, mossy teal round plinth
```


**Đèn Sứa Bão Từ (Chương 9)** → `stormBeacon.webp` · 264×336 px · ≤ 45 KB

```
a glowing purple jellyfish lantern with soft tentacles and two tiny golden lightning bolts, on a violet round plinth
```


**Bảo Tháp Điện Ngọc (Chương 10)** → `jadeShrine.webp` · 264×336 px · ≤ 45 KB

```
a small two-tier jade pagoda with golden roofs, lit windows and a pearl finial on a round plinth
```


## 6. Cổng, vật trên bàn, Cá Voi, đạo cụ (nhóm `props`)

Hai cổng là ảnh cả cụm, thay toàn bộ phần thân vẽ bằng code.


**Cổng Ngọc Trai (TitleScreen)** → `pearlGate.webp` · 880×440 px · ≤ 120 KB

```
a grand open scallop-shell gate holding one giant glowing pearl, coral pillars on both sides; base sits on the bottom edge
```


**Cổng Ngọc Trai (trong trận)** → `battleGate.webp` · 1040×260 px · ≤ 70 KB

```
a very wide low gate: central pink scallop shell, teal pearl-studded energy rails to both sides ending in two short posts; base at the bottom edge
```


**Vỏ Sò Ngọc** → `shellPearl.webp` · 256×256 px · ≤ 25 KB

```
an open golden-orange clam shell holding a glowing pearl
```


**Đá Ngầm** → `reefRock.webp` · 256×256 px · ≤ 25 KB

```
a blue-grey reef boulder with small coral and seaweed tufts; base at the bottom edge
```


**Cá Voi Xanh** → `blueWhale.webp` · 1024×512 px · ≤ 120 KB

```
a friendly giant blue whale in side view, head pointing RIGHT, light belly, big gentle eye
```


**Búa San Hô** → `hammer.webp` · 192×192 px · ≤ 15 KB

```
a toy war hammer made of pink coral with pearl studs, tilted 30 degrees
```


**Sao Tiến Hóa** → `star.webp` · 192×192 px · ≤ 15 KB

```
a plump glossy golden starfish-star with a soft glow
```


**Ngọc Sạc Trượng** → `charge.webp` · 192×192 px · ≤ 15 KB

```
a cyan energy pearl with a small lightning swirl inside
```


**Khiên Vua Biển** → `shield.webp` · 192×192 px · ≤ 15 KB

```
a royal teal-and-gold shell-shaped shield with a pearl in the middle
```


**Rương San Hô** → `chest.webp` · 192×192 px · ≤ 18 KB

```
a small coral treasure chest with gold trim, lid slightly open, glowing inside
```


**Túi/đống Ngọc Trai** → `pearls.webp` · 192×192 px · ≤ 15 KB

```
a small pile of three glossy white-pink pearls
```


**Vỏ Sò Vàng** → `shells.webp` · 192×192 px · ≤ 15 KB

```
a single golden scallop shell coin
```


**Không có chỗ cắm ảnh:** "Vỏ Sò Thu Hồi" (nút Thu Hồi) và "Quyền Trượng San Hô" (nút kỹ năng) hiện là icon SVG trong `src/ui/icons.tsx`; nền rạn, bệ quân, hiệu ứng và bản đồ luôn vẽ bằng code. Muốn thay phải sửa code.

## 7. Ảnh cửa hàng Google Play (không nằm trong manifest)

**App icon** – 512×512 PNG 32-bit, ≤ 1024 KB, **nền đặc** (Play tự bo góc), chủ thể trong 66% giữa.

```
app icon: a cute amber-shield sea turtle hugging a giant glowing pearl inside an open pink scallop shell, deep teal ocean gradient background, bold simple silhouette, readable at 48px, no text
```

Thay `public/icons/icon-192.png`, `icon-512.png`, `apple-touch-icon.png` (180×180); bản `icon-maskable-512.png` chừa lề 20% mỗi phía.

**Feature graphic** – 1024×500 PNG/JPG, không trong suốt.

```
wide key art: the four sea friends (turtle, lobster, octopus, seahorse) standing guard in front of a glowing pearl gate on a sunlit coral reef, cheerful, depth of field, empty space in the upper third for a title added later, no text
```


## 8. `public/assets/sprites/manifest.json` mẫu đầy đủ

53 ảnh `units`, 10 `buildings`, 12 `props`. Đường dẫn tính từ `public/assets/sprites/`. **Chỉ khai báo file đã thật sự có**: mỗi dòng trỏ tới file thiếu là một lỗi 404 (game vẫn chạy).

Key được đọc ở: `src/render/spriteLoader.ts` (`unitArt`), `skins.ts`, `battleCanvas.ts`, `kingdom.ts`, `reefArt.ts`, `diorama.ts`, `oceanScene.ts`. File hiện tại trong repo để trống.

```json
{
  "version": 1,
  "units": {
    "turtle": "units/turtle.webp",
    "lobster": "units/lobster.webp",
    "octopus": "units/octopus.webp",
    "seahorse": "units/seahorse.webp",
    "turtle_c1": "units/turtle_c1.webp",
    "turtle_c2": "units/turtle_c2.webp",
    "turtle_c3": "units/turtle_c3.webp",
    "turtle_c4": "units/turtle_c4.webp",
    "turtle_c5": "units/turtle_c5.webp",
    "lobster_c1": "units/lobster_c1.webp",
    "lobster_c2": "units/lobster_c2.webp",
    "lobster_c3": "units/lobster_c3.webp",
    "lobster_c4": "units/lobster_c4.webp",
    "lobster_c5": "units/lobster_c5.webp",
    "octopus_c1": "units/octopus_c1.webp",
    "octopus_c2": "units/octopus_c2.webp",
    "octopus_c3": "units/octopus_c3.webp",
    "octopus_c4": "units/octopus_c4.webp",
    "octopus_c5": "units/octopus_c5.webp",
    "seahorse_c1": "units/seahorse_c1.webp",
    "seahorse_c2": "units/seahorse_c2.webp",
    "seahorse_c3": "units/seahorse_c3.webp",
    "seahorse_c4": "units/seahorse_c4.webp",
    "seahorse_c5": "units/seahorse_c5.webp",
    "turtle_amber": "units/turtle_amber.webp",
    "lobster_amber": "units/lobster_amber.webp",
    "octopus_amber": "units/octopus_amber.webp",
    "seahorse_amber": "units/seahorse_amber.webp",
    "turtle_quartz": "units/turtle_quartz.webp",
    "lobster_quartz": "units/lobster_quartz.webp",
    "octopus_quartz": "units/octopus_quartz.webp",
    "seahorse_quartz": "units/seahorse_quartz.webp",
    "turtle_festival": "units/turtle_festival.webp",
    "lobster_festival": "units/lobster_festival.webp",
    "octopus_festival": "units/octopus_festival.webp",
    "seahorse_festival": "units/seahorse_festival.webp",
    "turtle_solar": "units/turtle_solar.webp",
    "lobster_solar": "units/lobster_solar.webp",
    "octopus_solar": "units/octopus_solar.webp",
    "seahorse_solar": "units/seahorse_solar.webp",
    "crab": "units/crab.webp",
    "crablet": "units/crablet.webp",
    "stoneCrab": "units/stoneCrab.webp",
    "swordfish": "units/swordfish.webp",
    "jelly": "units/jelly.webp",
    "hermit": "units/hermit.webp",
    "hammerShark": "units/hammerShark.webp",
    "shard": "units/shard.webp",
    "emperor": "units/emperor.webp",
    "volcano": "units/volcano.webp",
    "octoLord": "units/octoLord.webp",
    "ancient": "units/ancient.webp",
    "ancient2": "units/ancient2.webp"
  },
  "buildings": {
    "lighthouse": "buildings/lighthouse.webp",
    "anemoneGarden": "buildings/anemoneGarden.webp",
    "conchMonument": "buildings/conchMonument.webp",
    "triumphArch": "buildings/triumphArch.webp",
    "palace": "buildings/palace.webp",
    "ventForge": "buildings/ventForge.webp",
    "iceSpire": "buildings/iceSpire.webp",
    "wreckMemorial": "buildings/wreckMemorial.webp",
    "stormBeacon": "buildings/stormBeacon.webp",
    "jadeShrine": "buildings/jadeShrine.webp"
  },
  "props": {
    "pearlGate": "props/pearlGate.webp",
    "battleGate": "props/battleGate.webp",
    "shellPearl": "props/shellPearl.webp",
    "reefRock": "props/reefRock.webp",
    "blueWhale": "props/blueWhale.webp",
    "hammer": "props/hammer.webp",
    "star": "props/star.webp",
    "charge": "props/charge.webp",
    "shield": "props/shield.webp",
    "chest": "props/chest.webp",
    "pearls": "props/pearls.webp",
    "shells": "props/shells.webp"
  }
}
```

## 9. Kiểm chứng sau khi thả ảnh

1. `node scripts/check-sprites.mjs` – key lạ, file thiếu, file thừa, vượt dung lượng.
2. `npm run build && node scripts/qa-release.mjs` – 0 lỗi console, 0 404, chụp lại các màn.
3. Soát bằng mắt: chân quân chạm bệ, trùm không che thanh máu, công trình khớp đèn/cá chuyển động, Cá Voi bơi đúng hướng.
4. Dung lượng: game tải **toàn bộ** ảnh trong manifest ở màn chờ (chờ tối đa 2,5 giây). Giữ tổng ≤ 3,5 MB; đủ cả bộ đúng ngân sách trên là khoảng 3,3 MB, mạng chậm sẽ thấy hình vẽ bằng code trước.

## 10. Phông nền tham chiếu Chương 6–10

Không nằm trong manifest: cảnh và 25 biến thể theo màn đang vẽ bằng code (`src/render/scenes.ts`, `sceneDecor.ts`). Dùng các prompt này làm ảnh tham chiếu mỹ thuật (tỉ lệ dọc 9:16, chừa trống giữa khung cho bàn chơi; bỏ `background scenery, floor plane` khỏi negative prompt).

**Chương 6 · Miệng Thủy Nhiệt** (màn 6-1 … 6-5)

```
underwater diorama backdrop, blue-grey basalt columns, hydrothermal chimneys with amber vents, red tube worms, empty sandy center
```

Biến thể theo màn: one central smoker → twin smokers → basalt ridge glowing orange → cool teal ridge → deep red boss vent.

**Chương 7 · Thềm Băng Pha Lê** (màn 7-1 … 7-5)

```
underwater diorama backdrop, turquoise crystal ice, marine snow, frost fans, empty sandy center
```

Biến thể theo màn: bright ice arch → blue glacier wall → white blizzard → teal arch → deep navy throne.

**Chương 8 · Nghĩa Địa Tàu Đắm** (màn 8-1 … 8-5)

```
underwater diorama backdrop, salt-bleached grey-blue wood, jade verdigris metal, soft yellow lanterns, empty sandy center
```

Biến thể theo màn: mast with torn sail → broken hull with spilled coins → ribs and cannons → dark mast and anchors → lantern-lit flagship.

**Chương 9 · Vùng Sứa Bão Từ** (màn 9-1 … 9-5)

```
underwater diorama backdrop, deep blue water, magenta bioluminescent jellies, coils and prisms, empty sandy center
```

Biến thể theo màn: lone giant jelly → pink arcs → blue charge vortex → purple spore vortex → crimson-magenta throne.

**Chương 10 · Điện Ngọc Đáy Vực** (màn 10-1 … 10-5)

```
underwater diorama backdrop, violet-blue crystals, ancient gold temple architecture, empty sandy center
```

Biến thể theo màn: golden temple → crystal twin vortex → obelisk corridor → ringed colossus → throne colossus with golden halo.

