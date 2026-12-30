import { describe, expect, it } from 'vitest';
import { angleDelta, facingAngle, turnAngle } from './turning';

describe('turning', () => {
  it('takes the shortest way around the circle', () => {
    expect(angleDelta(0, Math.PI / 2)).toBeCloseTo(Math.PI / 2);
    expect(angleDelta(0, -Math.PI / 2)).toBeCloseTo(-Math.PI / 2);
    expect(angleDelta(Math.PI - 0.1, -Math.PI + 0.1)).toBeCloseTo(0.2);
    expect(angleDelta(-Math.PI + 0.1, Math.PI - 0.1)).toBeCloseTo(-0.2);
  });

  it('turns toward the target at a limited rate and then converges', () => {
    const target = Math.PI / 2;
    let angle = 0;
    for (let i = 0; i < 5; i++) {
      angle = turnAngle(angle, target, 0.2);
    }
    expect(angle).toBeCloseTo(1);
    for (let i = 0; i < 10; i++) {
      angle = turnAngle(angle, target, 0.2);
    }
    expect(angle).toBeCloseTo(target);
  });

  it('converts a facing vector to a yaw angle', () => {
    expect(facingAngle({ x: 0, z: 1 })).toBeCloseTo(0);
    expect(facingAngle({ x: 1, z: 0 })).toBeCloseTo(Math.PI / 2);
    expect(facingAngle({ x: 0, z: -1 })).toBeCloseTo(Math.PI);
  });
});
