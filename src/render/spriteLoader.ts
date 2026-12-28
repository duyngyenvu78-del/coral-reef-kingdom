/**
 * Cổng nạp ảnh WebP: chỉ tải đúng file được khai trong manifest.json,
 * nên manifest rỗng = không có request ảnh nào = không 404.
 */
export type Category = 'units' | 'buildings' | 'props';

const BASE = `${import.meta.env.BASE_URL}assets/sprites/`;
const images = new Map<string, HTMLImageElement>();
let loading: Promise<void> | null = null;

async function load(): Promise<void> {
  try {
    const res = await fetch(`${BASE}manifest.json`);
    if (!res.ok) return;
    const manifest = (await res.json()) as Partial<Record<Category, Record<string, unknown>>>;
    const jobs: Promise<void>[] = [];
    for (const category of ['units', 'buildings', 'props'] as const) {
      for (const [id, file] of Object.entries(manifest[category] ?? {})) {
        if (typeof file !== 'string') continue;
        const img = new Image();
        img.src = BASE + file;
        // Ảnh hỏng thì bỏ qua, dùng bản vẽ bằng code.
        jobs.push(img.decode().then(() => void images.set(`${category}/${id}`, img), () => {}));
      }
    }
    await Promise.all(jobs);
  } catch {
    // Không đọc được manifest: toàn bộ đồ hoạ vẫn vẽ bằng code.
  }
}

export const loadSprites = () => (loading ??= load());
export const getSprite = (category: Category, id: string) => images.get(`${category}/${id}`);

/**
 * Ảnh của một chiến binh, ưu tiên bản sát nhất:
 * `turtle_amber_c3` → `turtle_c3` → `turtle_amber` → `turtle`.
 * `ownTier` / `ownSkin`: ảnh đã vẽ sẵn cấp / skin, code không đắp thêm phụ kiện.
 */
export function unitArt(id: string, tier: number, skin: string) {
  const tinted = skin === 'ocean' ? null : skin;
  const tries: [string | null, boolean, boolean][] = [
    [tinted && `${id}_${tinted}_c${tier}`, true, true],
    [tier ? `${id}_c${tier}` : null, true, false],
    [tinted && `${id}_${tinted}`, false, true],
    [id, false, false],
  ];
  for (const [key, ownTier, ownSkin] of tries) {
    const img = key ? images.get(`units/${key}`) : undefined;
    if (img) return { img, ownTier, ownSkin };
  }
  return null;
}
