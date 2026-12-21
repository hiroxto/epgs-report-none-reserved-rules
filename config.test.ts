import { describe, expect, test } from 'bun:test';
import { loadConfig } from './config';

const env = {
    EPGSTATION_URL: 'http://localhost:8888',
    SLACK_TOKEN: 'xoxb-token',
    SLACK_CHANNEL_ID: 'C0123456789',
    SLACK_BOT_NAME: '通知Bot',
    REPORT_TITLE: '予約のない録画ルール通知',
    DEFAULT_EMPTY_VALUE: '(なし)',
    ATTACHMENT_COLOR: '#DC143C',
};

describe('loadConfig', () => {
    test('環境変数から設定を読み込む', () => {
        expect(loadConfig(env)).toEqual({
            epgstationUrl: 'http://localhost:8888',
            slackToken: 'xoxb-token',
            slackChannelId: 'C0123456789',
            slackBotName: '通知Bot',
            slackApiUrl: undefined,
            reportTitle: '予約のない録画ルール通知',
            defaultEmptyValue: '(なし)',
            attachmentColor: '#DC143C',
        });
    });

    test('SLACK_API_URL を指定すれば読み込む', () => {
        expect(loadConfig({ ...env, SLACK_API_URL: 'http://localhost:3002/api/' }).slackApiUrl).toBe('http://localhost:3002/api/');
    });

    // .env.example では SLACK_TOKEN などを空文字列にしている
    test('空文字列は設定済みとして扱う', () => {
        expect(loadConfig({ ...env, SLACK_TOKEN: '' }).slackToken).toBe('');
    });

    test.each(['EPGSTATION_URL', 'SLACK_TOKEN', 'SLACK_CHANNEL_ID', 'SLACK_BOT_NAME', 'REPORT_TITLE', 'DEFAULT_EMPTY_VALUE', 'ATTACHMENT_COLOR'])(
        '%s がなければエラーにする',
        key => {
            expect(() => loadConfig({ ...env, [key]: undefined })).toThrow(`環境変数 ${key} を設定してください`);
        },
    );
});
