import type { ChatPostMessageArguments } from '@slack/web-api';
import type { Rule } from './epgstation';
import { type ExcludeRule, isEnded, isExcluded } from './exclude-rules';

/**
 * 有効なルールかつ，予約が 0 件のルールのうち，除外対象でないルールを抽出する
 */
export const findNoneReservedRules = (rules: Rule[], excludeRules: Map<number, ExcludeRule>, today: string) =>
    rules.filter(rule => {
        const excludeRule = excludeRules.get(rule.id);
        return rule.enable && rule.reservesCount === 0 && !(excludeRule && isExcluded(excludeRule, today));
    });

/**
 * 通知するルールを 1 行ずつ並べた本文を作る
 * 例: 【放送終了】ルールID: 1, キーワード: アニメ, 除外キーワード: (なし)
 */
export const buildRulesText = (rules: Rule[], excludeRules: Map<number, ExcludeRule>, today: string, defaultEmptyValue: string) =>
    rules
        .map(rule => {
            const excludeRule = excludeRules.get(rule.id);
            const endedLabel = excludeRule && isEnded(excludeRule, today) ? '【放送終了】' : '';
            return `${endedLabel}ルールID: ${rule.id}, キーワード: ${rule.keyword ?? defaultEmptyValue}, 除外キーワード: ${rule.ignoreKeyword ?? defaultEmptyValue}`;
        })
        .join('\n');

interface ReportMessageOptions {
    title: string;
    rulesText: string;
    channel: string;
    username: string;
}

/**
 * Slack に投稿するメッセージを作る
 */
export const buildReportMessage = ({ title, rulesText, channel, username }: ReportMessageOptions): ChatPostMessageArguments => ({
    text: title,
    blocks: [
        {
            type: 'header',
            text: {
                type: 'plain_text',
                text: title,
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
    channel,
    username,
});
