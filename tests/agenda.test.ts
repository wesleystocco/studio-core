import assert from 'node:assert/strict';
import { test } from 'node:test';
import { free, isFree, merge, openings, shopHours, type Block, type Day } from '../lib/agenda.ts';

const h = (s: string) => { const [a, b = '0'] = s.split('h'); return +a * 60 + +(b || 0); };
/* 2026-12-29 is a Tuesday */
const TUE = '2026-12-29', week = [{ weekday: 2, start: h('9h'), end: h('12h') }, { weekday: 2, start: h('13h30'), end: h('20h') }];
const base: Day = { day: TUE, shifts: week, blocks: [], busy: [], gap: 5 };
const block = (b: Partial<Block>): Block => ({ day: TUE, kind: 'fechado', start: null, end: null, ...b });

test('respeita os turnos e o almoço', () => {
  const t = free(base, 40);
  assert.equal(t[0], h('9h')); assert.ok(t.includes(h('11h15'))); assert.ok(!t.includes(h('11h30')), 'não cabe antes do almoço');
  assert.ok(t.includes(h('13h30'))); assert.equal(t.at(-1), h('19h15'));
});
test('dia sem turno não tem horário', () => assert.deepEqual(free({ ...base, day: '2026-12-28' }, 40), []));
test('o intervalo vale antes e depois de cada cliente', () => {
  const t = free({ ...base, busy: [{ start: h('10h'), end: h('10h40') }] }, 40);
  assert.ok(!t.includes(h('9h30')), 'terminaria às 10h10'); assert.ok(!t.includes(h('9h20')));
  assert.ok(t.includes(h('9h15')), 'termina às 9h55, cinco minutos antes'); assert.ok(t.includes(h('10h45')), 'começa cinco minutos depois');
});
test('sem espaço de 5 minutos antes do próximo cliente, o horário não aparece', () => {
  assert.ok(!isFree({ ...base, busy: [{ start: h('10h'), end: h('10h40') }] }, h('9h20'), 40));
});
test('folga do dia inteiro e bloqueio de um pedaço', () => {
  assert.deepEqual(free({ ...base, blocks: [block({})] }, 30), []);
  const t = free({ ...base, blocks: [block({ start: h('15h'), end: h('17h') })] }, 30);
  assert.ok(t.includes(h('14h30'))); assert.ok(!t.includes(h('14h45'))); assert.ok(!t.includes(h('16h30'))); assert.ok(t.includes(h('17h')));
});
test('horário extra abre um dia fechado, mas feriado da casa vence', () => {
  const extra = block({ day: '2027-01-03', kind: 'extra', start: h('10h'), end: h('12h') }), sun = { ...base, day: '2027-01-03', blocks: [extra] };
  assert.equal(free(sun, 60)[0], h('10h')); assert.equal(free(sun, 60).at(-1), h('11h'));
  assert.deepEqual(free({ ...sun, blocks: [extra, block({ day: '2027-01-03' })] }, 60), []);
});
test('extra encostado no turno vira um período só', () => {
  const t = free({ ...base, blocks: [block({ kind: 'extra', start: h('12h'), end: h('13h30') })] }, 60);
  assert.ok(t.includes(h('11h30'))); assert.ok(t.includes(h('13h')));
});
test('exceção de outro dia não interfere', () => assert.equal(free({ ...base, blocks: [block({ day: '2026-12-30' })] }, 40)[0], h('9h')));
test('hoje, só horários depois de agora', () => assert.equal(free({ ...base, after: h('14h07') }, 30)[0], h('14h15')));
test('serviço maior que qualquer período livre', () => assert.deepEqual(free(base, 600), []));
test('merge junta períodos que se tocam', () => assert.deepEqual(merge([{ start: 5, end: 9 }, { start: 1, end: 5 }, { start: 20, end: 30 }]), [{ start: 1, end: 9 }, { start: 20, end: 30 }]));
test('primeiro disponível: no empate, quem tem menos clientes no dia', () => {
  const a = { who: 'ana', ...base, busy: [{ start: h('18h'), end: h('18h30') }] }, b = { who: 'bia', ...base };
  const t = openings([a, b], 30); assert.deepEqual(t[0], { t: h('9h'), who: 'bia' }); assert.equal(new Set(t.map(x => x.t)).size, t.length);
  assert.equal(openings([{ ...a, busy: [] }, { ...b, busy: [{ start: h('9h'), end: h('10h') }] }], 30)[0].who, 'ana');
});
test('aberto agora, abre mais tarde e fechado', () => {
  assert.deepEqual(shopHours([base], h('10h')), { open: true, until: h('12h'), next: null });
  assert.deepEqual(shopHours([base], h('12h30')), { open: false, until: null, next: h('13h30') });
  assert.deepEqual(shopHours([base], h('21h')), { open: false, until: null, next: null });
});
