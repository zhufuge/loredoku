import { beforeEach, describe, expect, it } from 'vitest';
import { rankAssetUsage, readAssetUsage, recordAssetUsage } from './assetUsage';

/** 最近常用：先用次数排，次数一样用最后使用时间；按地图分开记；坏了就当没记录。 */
describe('assetUsage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('第一次用记 1 次，再用一次累加并刷新时间', () => {
    recordAssetUsage(1, 7);
    recordAssetUsage(1, 7);
    recordAssetUsage(1, 9);

    const usage = readAssetUsage(1);
    expect(usage).toHaveLength(2);
    expect(usage.find((entry) => entry.id === 7)?.count).toBe(2);
    expect(usage.find((entry) => entry.id === 9)?.count).toBe(1);
  });

  it('每张地图记自己的一份，互不串味', () => {
    recordAssetUsage(1, 7);
    recordAssetUsage(2, 9);

    expect(readAssetUsage(1).map((entry) => entry.id)).toEqual([7]);
    expect(readAssetUsage(2).map((entry) => entry.id)).toEqual([9]);
    expect(readAssetUsage(3)).toEqual([]);
  });

  it('次数多的先排，次数相同看谁刚用过', () => {
    recordAssetUsage(1, 1);
    recordAssetUsage(1, 2);
    recordAssetUsage(1, 3);
    recordAssetUsage(1, 2);

    const ranked = rankAssetUsage(readAssetUsage(1), 10);
    expect(ranked[0]?.id).toBe(2);

    expect(
      rankAssetUsage(
        [
          { id: 1, count: 2, last: 100 },
          { id: 3, count: 2, last: 200 },
          { id: 5, count: 1, last: 999 },
        ],
        10,
      ).map((entry) => entry.id),
    ).toEqual([3, 1, 5]);
  });

  it('最多留 40 条，存坏了就返回空', () => {
    for (let assetId = 1; assetId <= 45; assetId += 1) recordAssetUsage(1, assetId);
    expect(readAssetUsage(1)).toHaveLength(40);

    localStorage.setItem('loredoku.asset-usage.1', '{not json');
    expect(readAssetUsage(1)).toEqual([]);
  });
});
