import { describe, expect, it } from "vitest";
import { buildVisibleTree, depthOf, descendantIds, exceedsDepth, splitRoots, wouldCreateCycle } from "@/lib/officials";

const n = (id: string, parentId: string | null, position = id) => ({ id, parentId, displayOrder: 0, position });
const nodes = [n("kades", null, "Kepala Desa"), n("sekdes", "kades"), n("kaur", "sekdes"), n("staf", "kaur"), n("bpd", null, "Ketua BPD")];

describe("struktur pemerintahan", () => {
  it("T-31: siklus atasan ditolak", () => {
    expect(wouldCreateCycle(nodes, "sekdes", "staf")).toBe(true);
    expect(wouldCreateCycle(nodes, "sekdes", "sekdes")).toBe(true);
    expect(wouldCreateCycle(nodes, "staf", "kades")).toBe(false);
    expect(wouldCreateCycle(nodes, "kaur", null)).toBe(false);
  });
  it("kedalaman maksimal 6", () => {
    expect(depthOf(nodes, "staf")).toBe(4);
    expect(exceedsDepth(nodes, null, "staf")).toBe(false); // tingkat 5
    expect(exceedsDepth(nodes, "sekdes", "staf", 6)).toBe(true);
    const deep = [...nodes, n("t5", "staf"), n("t6", "t5")];
    expect(exceedsDepth(deep, null, "t6")).toBe(true);
  });
  it("keturunan & pohon publik (atasan tak terbit dilewati)", () => {
    expect([...descendantIds(nodes, "sekdes")].sort()).toEqual(["kaur", "staf"]);
    const tree = buildVisibleTree(nodes, (x) => x.id !== "sekdes");
    const { main, others } = splitRoots(tree);
    expect(main[0].id).toBe("kades");
    expect(main[0].children.map((c) => c.id)).toEqual(["kaur"]);
    expect(others.map((o) => o.id)).toEqual(["bpd"]);
  });
});
