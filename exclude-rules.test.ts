import { describe, expect, test } from 'bun:test';
import { isEnded, isExcluded, parseExcludeRules, toJapanDateString } from './exclude-rules';

describe('parseExcludeRules', () => {
    test('日付あり・日付なしのルールを読み込む', () => {
        const yaml = `
rules:
  - id: 20
    startDate: 2027-01-01
    endDate: "2027-03-26"
  - id: 21
`;

        expect([...parseExcludeRules(yaml).values()]).toEqual([{ id: 20, startDate: '2027-01-01', endDate: '2027-03-26' }, { id: 21 }]);
    });

    test('rules が空の配列なら除外するルールはない', () => {
        expect(parseExcludeRules('rules: []').size).toBe(0);
    });

    test('startDate と endDate に同じ日付を指定できる', () => {
        expect(parseExcludeRules('rules: [{ id: 20, startDate: 2027-01-01, endDate: 2027-01-01 }]').size).toBe(1);
    });

    test.each([
        ['ファイルが空', '', 'rules を配列で'],
        ['rules が配列でない', 'rules: 20', 'rules を配列で'],
        ['要素がIDだけ', 'rules: [20]', 'id を持つ形式'],
        ['id がない', 'rules: [{ startDate: 2027-01-01 }]', 'id は正の整数'],
        ['id が文字列', 'rules: [{ id: "20" }]', 'id は正の整数'],
        ['id が 0', 'rules: [{ id: 0 }]', 'id は正の整数'],
        ['id が重複している', 'rules: [{ id: 20 }, { id: 20 }]', '重複'],
        ['項目名に誤記がある', 'rules: [{ id: 20, startdate: 2027-01-01 }]', '使用できない項目'],
        ['startDate の形式が異なる', 'rules: [{ id: 20, startDate: 2027/01/01 }]', 'startDate は YYYY-MM-DD'],
        ['startDate の値がない', 'rules: [{ id: 20, startDate: }]', 'startDate は YYYY-MM-DD'],
        ['endDate が実在しない日付', 'rules: [{ id: 20, endDate: 2027-02-30 }]', 'endDate は YYYY-MM-DD'],
        ['endDate が startDate より前', 'rules: [{ id: 20, startDate: 2027-01-02, endDate: 2027-01-01 }]', 'startDate より前'],
    ])('%s場合はエラーにする', (_, yaml, message) => {
        expect(() => parseExcludeRules(yaml)).toThrow(message);
    });
});

describe('実行日による判定', () => {
    const period = { id: 20, startDate: '2027-01-01', endDate: '2027-03-26' };

    test.each([
        ['startDate の前日は除外する', period, '2026-12-31', true, false],
        ['startDate の当日は通知する', period, '2027-01-01', false, false],
        ['endDate の当日は通知する', period, '2027-03-26', false, false],
        ['endDate の翌日は放送終了として通知する', period, '2027-03-27', false, true],
        ['日付がなければ常に除外する', { id: 20 }, '2027-01-01', true, false],
        ['startDate だけなら前日は除外する', { id: 20, startDate: '2027-01-01' }, '2026-12-31', true, false],
        ['startDate だけなら当日以降は通知する', { id: 20, startDate: '2027-01-01' }, '2028-01-01', false, false],
        ['endDate だけなら当日以前は通知する', { id: 20, endDate: '2027-03-26' }, '2027-03-26', false, false],
        ['endDate だけなら翌日以降は放送終了として通知する', { id: 20, endDate: '2027-03-26' }, '2027-03-27', false, true],
    ])('%s', (_, rule, today, excluded, ended) => {
        expect(isExcluded(rule, today)).toBe(excluded);
        expect(isEnded(rule, today)).toBe(ended);
    });
});

test('日本時間の0時に日付が変わる', () => {
    expect(toJapanDateString(new Date('2026-12-31T14:59:59Z'))).toBe('2026-12-31');
    expect(toJapanDateString(new Date('2026-12-31T15:00:00Z'))).toBe('2027-01-01');
});
