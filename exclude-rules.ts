import assert from 'node:assert';

export interface ExcludeRule {
    id: number;
    startDate?: string;
    endDate?: string;
}

const ALLOWED_KEYS = ['id', 'startDate', 'endDate'];

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * 実在する日付を YYYY-MM-DD 形式で表した文字列かを判定する
 */
const isDateString = (value: unknown): value is string => {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    // 2027-02-30 のような日付は、実行環境によって翌月の日付に繰り越される
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

const parseExcludeRule = (value: unknown): ExcludeRule => {
    assert(isRecord(value), `rules の要素は id を持つ形式で指定してください: ${JSON.stringify(value)}`);

    const { id, startDate, endDate } = value;
    assert(typeof id === 'number' && Number.isSafeInteger(id) && id > 0, `id は正の整数で指定してください: ${JSON.stringify(id)}`);

    // 日付のキー名を誤記したルールが、日付の指定がない常に除外するルールとして扱われるのを防ぐ
    for (const key of Object.keys(value)) {
        assert(ALLOWED_KEYS.includes(key), `ルールID ${id} に使用できない項目があります: ${key}`);
    }

    assert(startDate === undefined || isDateString(startDate), `ルールID ${id} の startDate は YYYY-MM-DD 形式の日付で指定してください: ${startDate}`);
    assert(endDate === undefined || isDateString(endDate), `ルールID ${id} の endDate は YYYY-MM-DD 形式の日付で指定してください: ${endDate}`);
    assert(startDate === undefined || endDate === undefined || startDate <= endDate, `ルールID ${id} の endDate が startDate より前の日付です`);

    return { id, startDate, endDate };
};

/**
 * 除外設定の YAML を解析し、ルールIDをキーにした Map を返す
 */
export const parseExcludeRules = (yaml: string): Map<number, ExcludeRule> => {
    const config = Bun.YAML.parse(yaml);
    assert(isRecord(config) && Array.isArray(config.rules), '除外設定には rules を配列で指定してください');

    const excludeRules = new Map<number, ExcludeRule>();
    for (const value of config.rules) {
        const excludeRule = parseExcludeRule(value);
        assert(!excludeRules.has(excludeRule.id), `ルールID ${excludeRule.id} が重複しています`);
        excludeRules.set(excludeRule.id, excludeRule);
    }

    return excludeRules;
};

/**
 * 日本時間の日付を YYYY-MM-DD 形式で返す
 */
export const toJapanDateString = (date: Date) => date.toLocaleDateString('sv-SE', { timeZone: 'Asia/Tokyo' });

/**
 * 通知から除外するかを判定する
 * startDate と endDate のどちらもなければ常に除外し、startDate があればその前日まで除外する
 */
export const isExcluded = ({ startDate, endDate }: ExcludeRule, today: string) => {
    if (startDate === undefined) {
        return endDate === undefined;
    }

    return today < startDate;
};

/**
 * endDate を過ぎているかを判定する。endDate の当日は過ぎていないものとして扱う
 */
export const isEnded = ({ endDate }: ExcludeRule, today: string) => endDate !== undefined && endDate < today;
