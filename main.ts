import { WebClient } from '@slack/web-api';
import * as dotenv from 'dotenv';
import { loadConfig } from './config';
import { fetchAllRules } from './epgstation';
import { parseExcludeRules, toJapanDateString } from './exclude-rules';
import { buildReportMessage, buildRulesText, findNoneReservedRules } from './report';

// 設定を読み込み
dotenv.config();
const config = loadConfig(Bun.env);
const excludeRules = parseExcludeRules(await Bun.file('exclude-rules.yaml').text());
const today = toJapanDateString(new Date());

try {
    const rules = await fetchAllRules(config.epgstationUrl);
    const noneReservedRules = findNoneReservedRules(rules, excludeRules, today);

    if (noneReservedRules.length === 0) {
        console.info('全ての録画ルールに予約があります。');
    } else {
        console.info(`予約のないルール件数: ${noneReservedRules.length}件`);
        const slackClient = new WebClient(config.slackToken, { slackApiUrl: config.slackApiUrl });
        await slackClient.chat.postMessage(
            buildReportMessage({
                title: config.reportTitle,
                rulesText: buildRulesText(noneReservedRules, excludeRules, today, config.defaultEmptyValue),
                channel: config.slackChannelId,
                username: config.slackBotName,
            }),
        );
    }
} catch (error) {
    console.error(error);
    process.exitCode = 1;
}
