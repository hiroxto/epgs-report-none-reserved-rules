import assert from 'node:assert';

export interface Config {
    epgstationUrl: string;
    slackToken: string;
    slackChannelId: string;
    slackBotName: string;
    slackApiUrl?: string;
    reportTitle: string;
    defaultEmptyValue: string;
    attachmentColor: string;
}

const getRequiredValue = (env: Record<string, string | undefined>, key: string) => {
    const value = env[key];
    assert(typeof value === 'string', `環境変数 ${key} を設定してください`);
    return value;
};

/**
 * 環境変数から設定を読み込む。必須の項目がなければエラーにする
 */
export const loadConfig = (env: Record<string, string | undefined>): Config => ({
    epgstationUrl: getRequiredValue(env, 'EPGSTATION_URL'),
    slackToken: getRequiredValue(env, 'SLACK_TOKEN'),
    slackChannelId: getRequiredValue(env, 'SLACK_CHANNEL_ID'),
    slackBotName: getRequiredValue(env, 'SLACK_BOT_NAME'),
    slackApiUrl: env.SLACK_API_URL,
    reportTitle: getRequiredValue(env, 'REPORT_TITLE'),
    defaultEmptyValue: getRequiredValue(env, 'DEFAULT_EMPTY_VALUE'),
    attachmentColor: getRequiredValue(env, 'ATTACHMENT_COLOR'),
});
