# epgs-report-none-reserved-rules

EPGStation の 1 件も予約がない予約ルールをSlackに通知するスクリプト。
有効なルールかつ，予約が 0 件のルールのうち，exclude-rules.yaml で除外していないルールを抽出し，Slackに投稿する。

## 設定

[mise](https://mise.jdx.dev/) を使い、`mise.toml` で指定した Bun をインストールする。

```bash
mise trust
mise install
```

`mise run setup` を実行し、設定ファイルのコピーと依存関係のインストールを行う。

```bash
mise run setup
```

.env ファイルの各項目を、利用する環境に合わせて書き換える。

### 通知から除外するルール

exclude-rules.yaml に、通知から除外するルールを指定する。

```yaml
rules:
  # 2027-01-08 に放送が始まるアニメを、1週間前から通知する
  - id: 1
    startDate: 2027-01-01
    endDate: 2027-03-26
  # 常に通知しない
  - id: 2
```

`startDate` と `endDate` は日本時間の実行日と比較する。どちらも `YYYY-MM-DD` 形式で指定し、省略できる。

| 項目        | 内容                                                             |
| ----------- | ---------------------------------------------------------------- |
| `id`        | EPGStation のルールID                                            |
| `startDate` | 通知を始める日。実行日がこの日より前なら通知しない               |
| `endDate`   | 放送終了日。実行日がこの日を過ぎたら「放送終了」と付けて通知する |

`startDate` と `endDate` の両方を省略したルールは、常に通知しない。除外するルールがない場合は `rules: []` と書く。

## 実行方法

mise のタスクを使って実行する。

```bash
mise run start
```
