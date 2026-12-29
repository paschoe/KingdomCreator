
export function getRandomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min) + min);
}

export function getRandomInts(count: number, max: number): Set<number> {
  const nums: Set<number> = new Set<number>();
  const adjustedCount = Math.min(count, max);
  while (nums.size < adjustedCount) {
    nums.add(getRandomInt(0, max));
  }
  return nums;
}

export function selectRandom<T>(list: T[]): T | undefined {
  return list[getRandomInt(0, list.length)];
}

export function selectRandomN<T>(list: T[], n: number): T[] {
  const results: T[] = [];
  getRandomInts(n, list.length).forEach(i => results.push(list[i] ?? ({} as T)));
  return results;
}

export function selectWeightedRandom<T>(
  list: T[],
  getWeight: (item: T) => number,
): T | undefined {
  if (!list.length) {
    return undefined;
  }
  const weights = list.map((item) => {
    const weight = getWeight(item);
    return Number.isFinite(weight) ? Math.max(0, weight) : 0;
  });
  const totalWeight = weights.reduce((total, weight) => total + weight, 0);
  if (totalWeight <= 0) {
    return selectRandom(list);
  }

  let remainingWeight = Math.random() * totalWeight;
  for (let index = 0; index < list.length; index++) {
    remainingWeight -= weights[index]!;
    if (remainingWeight < 0) {
      return list[index];
    }
  }
  for (let index = weights.length - 1; index >= 0; index--) {
    if (weights[index]! > 0) {
      return list[index];
    }
  }
  return list[list.length - 1];
}

export function selectWeightedRandomN<T>(
  list: T[],
  count: number,
  getWeight: (item: T) => number,
): T[] {
  const remaining = list.concat();
  const results: T[] = [];
  const targetCount = Math.min(Math.max(0, Math.floor(count)), remaining.length);
  while (results.length < targetCount) {
    const selected = selectWeightedRandom(remaining, getWeight)!;
    results.push(selected);
    remaining.splice(remaining.indexOf(selected), 1);
  }
  return results;
}
