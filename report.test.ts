import { describe, expect, test } from 'bun:test';
import type { Rule } from './epgstation';
import type { ExcludeRule } from './exclude-rules';
import { buildReportMessage, buildRulesText, findNoneReservedRules } from './report';

const rule = (id: number, overrides: Partial<Rule> = {}): Rule => ({ id, reservesCount: 0, enable: true, keyword: 'アニメ', ignoreKeyword: '再放送', ...overrides });

const toExcludeRules = (...excludeRules: ExcludeRule[]) => new Map(excludeRules.map(excludeRule => [excludeRule.id, excludeRule]));

describe('findNoneReservedRules', () => {
    test.each([
        ['有効で予約が 0 件なら通知する', rule(1), toExcludeRules(), true],
        ['無効なら予約が 0 件でも通知しない', rule(1, { enable: false }), toExcludeRules(), false],
        ['予約が 1 件あれば通知しない', rule(1, { reservesCount: 1 }), toExcludeRules(), false],
        ['日付のない除外設定があれば通知しない', rule(1), toExcludeRules({ id: 1 }), false],
        ['ほかのルールIDの除外設定は影響しない', rule(1), toExcludeRules({ id: 2 }), true],
        ['startDate の前日は通知しない', rule(1), toExcludeRules({ id: 1, startDate: '2027-01-02' }), false],
        ['startDate の当日は通知する', rule(1), toExcludeRules({ id: 1, startDate: '2027-01-01' }), true],
        ['endDate を過ぎていても予約があれば通知しない', rule(1, { reservesCount: 1 }), toExcludeRules({ id: 1, endDate: '2026-12-31' }), false],
    ])('%s', (_, target, excludeRules, expected) => {
        expect(findNoneReservedRules([target], excludeRules, '2027-01-01')).toEqual(expected ? [target] : []);
    });

    test('通知するルールを取得した順に返す', () => {
        const rules = [rule(3), rule(1, { reservesCount: 2 }), rule(2)];

        expect(findNoneReservedRules(rules, toExcludeRules(), '2027-01-01').map(({ id }) => id)).toEqual([3, 2]);
    });
});

describe('buildRulesText', () => {
    test('ルールを 1 行ずつ並べる', () => {
        const text = buildRulesText([rule(1), rule(2, { keyword: 'ドラマ', ignoreKeyword: '字幕' })], toExcludeRules(), '2027-01-01', '(なし)');

        expect(text).toBe('ルールID: 1, キーワード: アニメ, 除外キーワード: 再放送\nルールID: 2, キーワード: ドラマ, 除外キーワード: 字幕');
    });

    test('キーワードと除外キーワードがなければ代わりの表示にする', () => {
        const text = buildRulesText([rule(1, { keyword: undefined, ignoreKeyword: undefined })], toExcludeRules(), '2027-01-01', '(なし)');

        expect(text).toBe('ルールID: 1, キーワード: (なし), 除外キーワード: (なし)');
    });

    test.each([
        ['endDate の当日は放送終了を付けない', '2027-01-01', 'ルールID: 1, キーワード: アニメ, 除外キーワード: 再放送'],
        ['endDate の翌日は放送終了を付ける', '2027-01-02', '【放送終了】ルールID: 1, キーワード: アニメ, 除外キーワード: 再放送'],
    ])('%s', (_, today, expected) => {
        expect(buildRulesText([rule(1)], toExcludeRules({ id: 1, endDate: '2027-01-01' }), today, '(なし)')).toBe(expected);
    });
});

describe('buildReportMessage', () => {
    test('タイトルを見出しに、ルールの一覧を本文にしたメッセージを作る', () => {
        const message = buildReportMessage({ title: '予約のない録画ルール通知', rulesText: 'ルールID: 1', channel: 'C0123456789', username: '通知Bot' });

        expect(message).toEqual({
            text: '予約のない録画ルール通知',
            blocks: [
                { type: 'header', text: { type: 'plain_text', text: '予約のない録画ルール通知' } },
                { type: 'section', text: { type: 'plain_text', text: 'ルールID: 1' } },
            ],
            channel: 'C0123456789',
            username: '通知Bot',
        });
    });
});
