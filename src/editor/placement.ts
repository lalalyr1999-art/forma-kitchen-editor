import type { AlignmentGuide, KitchenObject, Placement, RoomConfig } from './types';

export function footprint(object: KitchenObject, position = object.position) {
  const quarterTurn = Math.abs(object.rotation % 180) === 90;
  const width = (quarterTurn ? object.size[2] : object.size[0]);
  const depth = (quarterTurn ? object.size[0] : object.size[2]);
  return { width, depth, x: position[0], z: position[2] };
}

export function findCollisions(object: KitchenObject, position: [number, number, number], objects: KitchenObject[], ignoreIds: string[] = []) {
  const a = footprint(object, position);
  return objects.filter(other => {
    if (other.id === object.id || ignoreIds.includes(other.id) || other.hidden || other.autoSocket) return false;
    if (object.hostId === other.id || other.hostId === object.id) return false;
    const aBottom = position[1];
    const aTop = aBottom + object.size[1];
    const bBottom = other.position[1];
    const bTop = bBottom + other.size[1];
    if (aTop <= bBottom || bTop <= aBottom) return false;
    const b = footprint(other);
    return Math.abs(a.x - b.x) < (a.width + b.width) / 2 - 0.005
      && Math.abs(a.z - b.z) < (a.depth + b.depth) / 2 - 0.005;
  });
}

export function hasCollision(object: KitchenObject, position: [number, number, number], objects: KitchenObject[], ignoreIds: string[] = []) {
  return findCollisions(object, position, objects, ignoreIds).length > 0;
}

// Границы комнаты проверяются всегда; пересечения можно отключить только для свободного размещения.
export function validatePlacement(object: KitchenObject, position: [number, number, number], objects: KitchenObject[], room: RoomConfig, ignoreIds: string[] = [], checkCollisions = true) {
  const { width, depth } = footprint(object, position);
  const roomW = room.width / 100;
  const roomD = room.depth / 100;
  if (position[0] - width / 2 < -roomW / 2 - 0.001 || position[0] + width / 2 > roomW / 2 + 0.001
    || position[2] - depth / 2 < -roomD / 2 - 0.001 || position[2] + depth / 2 > roomD / 2 + 0.001) {
    return { valid: false, message: 'Объект выходит за границы помещения' };
  }
  if (checkCollisions) {
    const collisions = findCollisions(object, position, objects, ignoreIds);
    if (collisions.length) {
      const names = collisions.slice(0, 2).map(item => `«${item.name}»`).join(' и ');
      return { valid: false, message: `Пересечение с ${names}${collisions.length > 2 ? ` и ещё ${collisions.length - 2}` : ''}` };
    }
  }
  return { valid: true, message: 'Можно установить' };
}

export function getPlacement(object: KitchenObject, desired: [number, number, number], objects: KitchenObject[], room: RoomConfig, snap: boolean, ignoreIds: string[] = [], checkCollisions = true): Placement {
  const position: [number, number, number] = [...desired];
  if (snap) {
    position[0] = Math.round(position[0] * 20) / 20;
    position[2] = Math.round(position[2] * 20) / 20;
  }
  const { width, depth } = footprint(object, position);
  const roomW = room.width / 100;
  const roomD = room.depth / 100;
  position[0] = Math.max(-roomW / 2 + width / 2, Math.min(roomW / 2 - width / 2, position[0]));
  position[2] = Math.max(-roomD / 2 + depth / 2, Math.min(roomD / 2 - depth / 2, position[2]));

  const guides: AlignmentGuide[] = [];
  const threshold = snap ? 0.04 : 0.018;
  if (snap) {
    if (Math.abs(position[0] + roomW / 2 - width / 2) < threshold) position[0] = -roomW / 2 + width / 2;
    if (Math.abs(position[0] - roomW / 2 + width / 2) < threshold) position[0] = roomW / 2 - width / 2;
    if (Math.abs(position[2] + roomD / 2 - depth / 2) < threshold) position[2] = -roomD / 2 + depth / 2;
    if (Math.abs(position[2] - roomD / 2 + depth / 2) < threshold) position[2] = roomD / 2 - depth / 2;
  }

  for (const other of objects) {
    if (other.id === object.id || ignoreIds.includes(other.id) || other.hidden) continue;
    if (other.category !== object.category) continue;
    const b = footprint(other);
    const a = footprint(object, position);
    const verticalOverlap = Math.abs(a.z - b.z) < (a.depth + b.depth) / 2 + threshold;
    const horizontalOverlap = Math.abs(a.x - b.x) < (a.width + b.width) / 2 + threshold;
    if (verticalOverlap) {
      const left = b.x - (a.width + b.width) / 2;
      const right = b.x + (a.width + b.width) / 2;
      if (Math.abs(position[0] - left) < threshold) {
        position[0] = left;
        guides.push({ axis: 'x', value: b.x - b.width / 2 });
      }
      if (Math.abs(position[0] - right) < threshold) {
        position[0] = right;
        guides.push({ axis: 'x', value: b.x + b.width / 2 });
      }
      if (Math.abs(position[0] - b.x) < threshold) {
        position[0] = b.x;
        guides.push({ axis: 'x', value: b.x });
      }
      if (Math.abs(position[2] - b.z) < threshold) {
        position[2] = b.z;
        guides.push({ axis: 'z', value: b.z });
      }
      const bottomDelta = position[1] - other.position[1];
      const topDelta = position[1] + object.size[1] - other.position[1] - other.size[1];
      if (Math.abs(bottomDelta) < threshold) {
        position[1] = other.position[1];
        guides.push({ axis: 'y', value: other.position[1] });
      } else if (Math.abs(topDelta) < threshold) {
        position[1] = other.position[1] + other.size[1] - object.size[1];
        guides.push({ axis: 'y', value: other.position[1] + other.size[1] });
      }
    }
    if (horizontalOverlap) {
      const back = b.z - (a.depth + b.depth) / 2;
      const front = b.z + (a.depth + b.depth) / 2;
      if (Math.abs(position[2] - back) < threshold) {
        position[2] = back;
        guides.push({ axis: 'z', value: b.z - b.depth / 2 });
      }
      if (Math.abs(position[2] - front) < threshold) {
        position[2] = front;
        guides.push({ axis: 'z', value: b.z + b.depth / 2 });
      }
    }
  }
  return { position, guides, ...validatePlacement(object, position, objects, room, ignoreIds, checkCollisions) };
}
