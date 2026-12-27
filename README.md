# 风子的书屋 · 原站前端接入包（rc52 V4）

`new.elyumeden.cv` 预警（New API `v1.0.0-rc.52`）的书屋前端接入包：应用内置「返回首页」与三花书标主题，沿用原站后端、数据库与全部业务配置。

## 入口

- [00-先读我.txt](00-先读我.txt) —— 包边界、三件核对事项
- [01-接入和回退.md](01-接入和回退.md) —— 补丁选择、测试环境合入、发布与回退
- [02-核对清单.md](02-核对清单.md) —— 可重复检查与业务项比对

## 目录

| 路径 | 内容 |
|---|---|
| `patches/bookhouse.patch` | 官方 rc.52 → V4（61 个前端文件，含登录页微风翻页昼夜切换） |
| `patches/upgrade-v2-to-v4.patch` | 书屋月夜 V2 → V4（15 个文件） |
| `patches/upgrade-v3-to-v4.patch` | 书屋三花 V3 → V4（11 个文件） |
| `web/` | V4 前端源码 + 已构建 `web/dist/` |
| `验收/` | 站点专项测试文件 |
| `check-public.mjs` | 只读公开字段对照工具（Node.js 20+） |

本包不含服务端程序、数据库、后台配置导入脚本或凭据。上游项目为 [QuantumNous/new-api](https://github.com/QuantumNous/new-api)，保留原有署名与许可证。
