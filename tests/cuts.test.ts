import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ideas } from '../lib/cuts.ts';

const names = (...s: string[]) => ideas(s).map(i => i.name);
test('cada serviço sugere os nomes certos', () => {
  assert.ok(names('Corte').includes('Taper fade')); assert.ok(!names('Corte').includes('Cavanhaque'));
  assert.ok(names('Barba').includes('Cavanhaque')); assert.ok(names('Platinado').includes('Luzes'));
});
test('dois serviços juntam as sugestões, sem repetir', () => { const l = names('Corte', 'Barba'); assert.ok(l.includes('Mullet') && l.includes('Bigode')); assert.equal(new Set(l).size, l.length); });
test('acento e nome dado pelo dono não atrapalham', () => { assert.ok(names('CORTE + COLORAÇÃO').includes('Luzes')); assert.ok(names('Pezinho').includes('Só a nuca')); assert.deepEqual(names('Hidratação'), []); });
