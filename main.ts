import assert from 'node:assert';
import { WebClient } from '@slack/web-api';
import * as dotenv from 'dotenv';

interface EPGStationRulesResponse {
    rules: EPGStationRuleResponse[];
    total: number;
}

interface EPGStationRuleResponse {
    reserveOption: ReserveOption;
    searchOption: SearchOption;
    id: number;
    reservesCnt: number;
}

interface ReserveOption {
    enable: boolean;
}

interface SearchOption {
    keyword: string;
    ignoreKeyword: string;
}

interface Rule {
    id: number;
    reservesCount: number;
    enable: boolean;
    keyword: string;
    ignoreKeyword: string;
}

// 設定を読み込み
dotenv.config();
const BASE_URL = Bun.env.EPGSTATION_URL;
const SLACK_TOKEN = Bun.env.SLACK_TOKEN;
const SLACK_CHANNEL_ID = Bun.env.SLACK_CHANNEL_ID;
const SLACK_BOT_NAME = Bun.env.SLACK_BOT_NAME;
const REPORT_TITLE = Bun.env.REPORT_TITLE;
const DEFAULT_EMPTY_VALUE = Bun.env.DEFAULT_EMPTY_VALUE;
const ATTACHMENT_COLOR = Bun.env.ATTACHMENT_COLOR;
const EXCLUDE_RULE_IDS = Bun.env.EXCLUDE_RULE_IDS;

// undefined の場合はエラーにする
assert(
    typeof BASE_URL === 'string' &&
        typeof SLACK_TOKEN === 'string' &&
        typeof SLACK_CHANNEL_ID === 'string' &&
        typeof SLACK_BOT_NAME === 'string' &&
        typeof REPORT_TITLE === 'string' &&
        typeof DEFAULT_EMPTY_VALUE === 'string' &&
        typeof ATTACHMENT_COLOR === 'string' &&
        typeof EXCLUDE_RULE_IDS === 'string',
);

/**
 * カンマ区切りのルールIDを解析する
 * 例: "1, 2,3" は Set {1, 2, 3} を返す。空文字列は空の Set を返す
 */
const parseRuleIds = (value: string) => {
    const ids = value
        .split(',')
        .map(id => id.trim())
        .filter(id => id !== '');

    for (const id of ids) {
        assert(/^\d+$/.test(id), `EXCLUDE_RULE_IDS に数値でないルールIDが含まれています: ${id}`);
    }

    return new Set(ids.map(Number));
};

const excludeRuleIds = parseRuleIds(EXCLUDE_RULE_IDS);

/**
 * 予約ルールを全件取得する
 */
const fetchAllRules = async () => {
    // 合計件数を取得する
    const fetchURL = new URL(`${BASE_URL}/api/rules`);
    fetchURL.searchParams.set('limit', '1');
    fetchURL.searchParams.set('type', 'normal');
    fetchURL.searchParams.set('isHalfWidth', 'false');
    const preFetchResponse = await fetch(fetchURL).then(res => res.json() as Promise<EPGStationRulesResponse>);

    // 全件取得する
    fetchURL.searchParams.set('limit', String(preFetchResponse.total));
    const rawRules = await fetch(fetchURL).then(res => res.json() as Promise<EPGStationRulesResponse>);

    // 扱いやすい形に変換する
    return rawRules.rules.map<Rule>(rawRule => ({
        id: rawRule.id,
        reservesCount: rawRule.reservesCnt,
        enable: rawRule.reserveOption.enable,
        keyword: rawRule.searchOption.keyword ?? DEFAULT_EMPTY_VALUE,
        ignoreKeyword: rawRule.searchOption.ignoreKeyword ?? DEFAULT_EMPTY_VALUE,
    }));
};

try {
    // ルールを全件取得する
    const rules = await fetchAllRules();

    // 有効なルールかつ，予約が 0 件のルールのうち，除外対象でないルールを抽出する
    const noneReservedRules = rules.filter(rule => rule.enable && rule.reservesCount === 0 && !excludeRuleIds.has(rule.id));

    // 全てのルールに予約がある場合は終了する
    if (noneReservedRules.length === 0) {
        console.info('全ての録画ルールに予約があります。');
        process.exit(0);
    }

    // 予約が 0 件のルールがある場合は Slack に通知する
    console.info(`予約のないルール件数: ${noneReservedRules.length}件`);
    const rulesText = noneReservedRules.map(rule => `ルールID: ${rule.id}, キーワード: ${rule.keyword}, 除外キーワード: ${rule.ignoreKeyword}`).join('\n');

    const slackClient = new WebClient(SLACK_TOKEN);
    await slackClient.chat.postMessage({
        text: REPORT_TITLE,
        blocks: [
            {
                type: 'header',
                text: {
                    type: 'plain_text',
                    text: REPORT_TITLE,
                },
            },
            {
                type: 'section',
                text: {
                    type: 'plain_text',
                    text: rulesText,
                },
            },
        ],
        channel: SLACK_CHANNEL_ID,
        username: SLACK_BOT_NAME,
    });
} catch (error) {
    console.error(error);
}
