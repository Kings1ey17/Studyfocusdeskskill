export type DeskItem = 'lamp' | 'phone' | 'speaker' | 'mouse' | 'keyboard' | 'cup';
const rear: DeskItem[] = ['lamp', 'phone', 'speaker'];
const front: DeskItem[] = ['phone', 'mouse', 'speaker', 'cup'];
export const slots = {
  rearLeft: { name: '左后', choices: rear },
  rearRight: { name: '右后', choices: rear },
  frontLeft: { name: '左前', choices: front },
  frontRight: { name: '右前', choices: front },
  center: { name: '键盘位', choices: ['keyboard'] as DeskItem[] },
};
export type Slot = keyof typeof slots;
export type Placement = Partial<Record<Slot, DeskItem>>;
export const slotOrder = Object.keys(slots) as Slot[];

// A tall front speaker would hide the rear clock and make it hard to tap.
export function placementBlocker(current: Placement, slot: Slot, item: DeskItem) {
  const left = slot.endsWith('Left');
  if (
    item === 'phone' &&
    slot.startsWith('rear') &&
    current[left ? 'frontLeft' : 'frontRight'] === 'speaker'
  )
    return '前排音箱会挡住手机';
  if (
    item === 'speaker' &&
    slot.startsWith('front') &&
    current[left ? 'rearLeft' : 'rearRight'] === 'phone'
  )
    return '会挡住后排手机';
  if (
    item === 'speaker' &&
    current[slot] !== 'speaker' &&
    Object.values(current).filter((v) => v === 'speaker').length >= 2
  )
    return '已有一对音箱';
}

// The two speakers can form a pair. Other objects move when placed again.
export function placeItem(current: Placement, slot: Slot, item?: DeskItem) {
  if (item && (!slots[slot].choices.includes(item) || placementBlocker(current, slot, item)))
    return current;
  const next = { ...current };
  delete next[slot];
  if (!item) return next;
  const same = slotOrder.filter((key) => next[key] === item);
  if (item !== 'speaker') same.forEach((key) => delete next[key]);
  next[slot] = item;
  return next;
}

// Backups may have been written by an older version or hand edited.
export function validPlacement(input: unknown) {
  let result: Placement = {};
  if (input && typeof input === 'object') {
    for (const slot of slotOrder) {
      const item = (input as Placement)[slot];
      if (item) result = placeItem(result, slot, item);
    }
  }
  return result;
}
