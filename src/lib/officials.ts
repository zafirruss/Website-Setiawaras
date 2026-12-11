// Utilitas pohon struktur pemerintahan (fungsi murni, diuji di tests/officials.test.ts).

export const MAX_DEPTH = 6;

export type TreeNode = { id: string; parentId: string | null; displayOrder: number };
export type Tree<T> = T & { children: Tree<T>[] };

/** true bila menjadikan `parentId` sebagai atasan `id` membentuk siklus (atasan adalah diri sendiri atau keturunannya). */
export function wouldCreateCycle(nodes: TreeNode[], id: string, parentId: string | null): boolean {
  if (!parentId) return false;
  if (parentId === id) return true;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  let cur: string | null = parentId;
  const seen = new Set<string>();
  while (cur) {
    if (cur === id) return true;
    if (seen.has(cur)) return true; // data lama yang sudah bersiklus
    seen.add(cur);
    cur = byId.get(cur)?.parentId ?? null;
  }
  return false;
}

/** Kedalaman simpul (akar = 1). */
export function depthOf(nodes: TreeNode[], id: string | null): number {
  if (!id) return 0;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  let depth = 0;
  let cur: string | null = id;
  const seen = new Set<string>();
  while (cur && !seen.has(cur)) {
    seen.add(cur);
    depth++;
    cur = byId.get(cur)?.parentId ?? null;
  }
  return depth;
}

/** Tinggi subpohon dari simpul `id` (simpul tunggal = 1). */
export function subtreeHeight(nodes: TreeNode[], id: string): number {
  const children = nodes.filter((n) => n.parentId === id);
  if (children.length === 0) return 1;
  return 1 + Math.max(...children.map((c) => subtreeHeight(nodes, c.id)));
}

/** Apakah memindahkan `id` (atau simpul baru bila id null) ke bawah `parentId` melampaui kedalaman maksimal? */
export function exceedsDepth(nodes: TreeNode[], id: string | null, parentId: string | null, max = MAX_DEPTH): boolean {
  const height = id ? subtreeHeight(nodes, id) : 1;
  return depthOf(nodes, parentId) + height > max;
}

/** Semua id keturunan simpul (untuk menyaring pilihan atasan di form). */
export function descendantIds(nodes: TreeNode[], id: string): Set<string> {
  const out = new Set<string>();
  const stack = [id];
  while (stack.length) {
    const cur = stack.pop()!;
    for (const n of nodes) {
      if (n.parentId === cur && !out.has(n.id)) {
        out.add(n.id);
        stack.push(n.id);
      }
    }
  }
  return out;
}

/** Menyusun daftar datar menjadi pohon, terurut displayOrder. Atasan yang tidak ada dianggap akar. */
export function buildTree<T extends TreeNode>(nodes: T[]): Tree<T>[] {
  const map = new Map<string, Tree<T>>(nodes.map((n) => [n.id, { ...n, children: [] }]));
  const roots: Tree<T>[] = [];
  for (const n of map.values()) {
    const parent = n.parentId ? map.get(n.parentId) : undefined;
    if (parent && parent !== n) parent.children.push(n);
    else roots.push(n);
  }
  const sort = (list: Tree<T>[]) => {
    list.sort((a, b) => a.displayOrder - b.displayOrder);
    list.forEach((c) => sort(c.children));
  };
  sort(roots);
  return roots;
}

/**
 * Pohon publik: hanya simpul yang ditampilkan. Bawahan dari atasan yang tidak ditampilkan
 * naik ke leluhur terdekat yang ditampilkan (agar bagan tidak terputus).
 */
export function buildVisibleTree<T extends TreeNode>(nodes: T[], visible: (n: T) => boolean): Tree<T>[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const shown = nodes.filter(visible);
  const shownIds = new Set(shown.map((n) => n.id));
  const remapped = shown.map((n) => {
    let p = n.parentId;
    const seen = new Set<string>();
    while (p && !shownIds.has(p) && !seen.has(p)) {
      seen.add(p);
      p = byId.get(p)?.parentId ?? null;
    }
    return { ...n, parentId: p && shownIds.has(p) ? p : null };
  });
  return buildTree(remapped);
}

/** Akar utama = jabatan Kepala Desa; akar lain (mis. BPD) ditampilkan sebagai "Lembaga lain". */
export function splitRoots<T extends TreeNode & { position: string }>(roots: Tree<T>[]): { main: Tree<T>[]; others: Tree<T>[] } {
  const isHead = (r: Tree<T>) => /kepala\s+desa|kuwu|lurah/i.test(r.position);
  const main = roots.filter(isHead);
  if (main.length === 0) return { main: roots.slice(0, 1), others: roots.slice(1) };
  return { main, others: roots.filter((r) => !isHead(r)) };
}

export function initials(name: string): string {
  return (
    name
      .replace(/\(.*?\)/g, "")
      .split(/\s+/)
      .filter(Boolean)
      .map((s) => s[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "?"
  );
}

export const POSITION_SUGGESTIONS = [
  "Kepala Desa",
  "Sekretaris Desa",
  "Kaur Tata Usaha dan Umum",
  "Kaur Keuangan",
  "Kaur Perencanaan",
  "Kasi Pemerintahan",
  "Kasi Kesejahteraan",
  "Kasi Pelayanan",
  "Kepala Dusun",
  "Ketua BPD",
  "Staf Desa",
];
