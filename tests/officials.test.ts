import { describe, expect, it } from "vitest";
import { buildTree, buildVisibleTree, chainSteps, chartLayout, depthOf, descendantIds, exceedsDepth, splitRoots, wouldCreateCycle } from "@/lib/officials";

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
  it("bagan ke bawah: Sekdes jadi cabang, Kasi lalu Kadus jadi baris", () => {
    const list = [
      n("kades", null, "Kepala Desa"),
      n("kadus1", "kades", "Kepala Dusun Cikupa"),
      n("kasi1", "kades", "Kasi Pemerintahan"),
      n("sekdes", "kades", "Sekretaris Desa"),
      n("kaur1", "sekdes", "Kaur Keuangan"),
      n("kasi2", "kades", "Kasi Pelayanan"),
      n("kadus2", "kades", "Kadus Sukamaju"),
    ];
    const [root] = buildTree(list);
    const steps = chainSteps(root.children);
    expect(steps.map((s) => (s.kind === "branch" ? s.node.id : s.label))).toEqual(["sekdes", "Kepala Seksi", "Kepala Dusun"]);
    const kadus = steps[2];
    expect(kadus.kind === "row" && kadus.nodes.map((x) => x.id)).toEqual(["kadus1", "kadus2"]);
  });
  describe("chartLayout: papan struktur resmi", () => {
    const ids = (list: { id: string }[]) => list.map((x) => x.id);
    const board = () =>
      buildTree([
        n("kades", null, "Kepala Desa"),
        n("kasi-kesos", "kades", "Kasi Kesejahteraan Sosial"),
        n("sekdes", "kades", "Sekretaris Desa"),
        n("kaur-keu", "sekdes", "Kaur Keuangan"),
        n("kaur-tu", "sekdes", "Kaur Tata Usaha dan Umum"),
        n("staf-tu", "kaur-tu", "Staf Kaur TU dan Umum"),
        n("kasi-pem", "kades", "Kasi Pemerintahan"),
        n("kadus1", "kades", "Kepala Dusun Batulawang"),
        n("kasi-pel", "kades", "Kasi Pelayanan"),
        n("kadus2", "kades", "Kepala Dusun Cigadoan"),
      ])[0];

    it("Sekretaris di kanan (beserta Kaur dan staf), Kasi di kiri, Kepala Dusun di kurung bawah", () => {
      const { left, right, bottom } = chartLayout(board().children);
      expect(ids(right)).toEqual(["sekdes"]);
      expect(ids(right[0].children)).toEqual(["kaur-keu", "kaur-tu"]);
      expect(ids(right[0].children[1].children)).toEqual(["staf-tu"]);
      expect(ids(left)).toEqual(["kasi-kesos", "kasi-pem", "kasi-pel"]);
      expect(bottom).toHaveLength(1);
      expect(bottom[0].label).toBe("Kepala Dusun");
      expect(ids(bottom[0].nodes)).toEqual(["kadus1", "kadus2"]);
    });

    it("Sekretaris dikenali dari jabatan, juga tanpa Kaur; cabang lain tetap di kiri", () => {
      const [root] = buildTree([
        n("kades", null, "Kepala Desa"),
        n("sekdes", "kades", "Sekdes"),
        n("kasi", "kades", "Kasi Pelayanan"),
        n("staf", "kasi", "Staf Pelayanan"),
      ]);
      const { left, right, bottom } = chartLayout(root.children);
      expect(ids(right)).toEqual(["sekdes"]);
      expect(ids(left)).toEqual(["kasi"]);
      expect(ids(left[0].children)).toEqual(["staf"]);
      expect(bottom).toEqual([]);
    });

    it("tanpa Sekretaris atau tanpa Kasi: sisi yang kosong tidak tampil", () => {
      const noSek = chartLayout(buildTree([n("kades", null, "Kepala Desa"), n("kasi", "kades", "Kasi Pemerintahan"), n("kadus", "kades", "Kadus Sukamaju")])[0].children);
      expect(ids(noSek.left)).toEqual(["kasi"]);
      expect(noSek.right).toEqual([]);
      expect(ids(noSek.bottom[0].nodes)).toEqual(["kadus"]);
      const onlySek = chartLayout(buildTree([n("kades", null, "Kepala Desa"), n("sekdes", "kades", "Sekretaris Desa")])[0].children);
      expect(onlySek.left).toEqual([]);
      expect(ids(onlySek.right)).toEqual(["sekdes"]);
      expect(chartLayout([])).toEqual({ left: [], right: [], bottom: [] });
    });
  });
});
