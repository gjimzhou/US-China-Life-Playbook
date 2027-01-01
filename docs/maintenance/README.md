# 日常维护

[仓库地图](../README.md) · [贡献指南](../../CONTRIBUTING.md) · [开发环境](development.md) · [当前待办](backlog.md) · [维护者入口](../../AGENTS.md)

## 先确定修改范围

| 任务 | 应修改或核对的文件 | 提交前确认 |
| --- | --- | --- |
| 修订规则、金额、地址或期限 | `book/`、`checklists/`、[关联主题](topic-maintenance.md)与[证据记录](../../maintenance/reviews/README.md) | 说明适用地区、人群、日期、原文位置和例外，逐处检查复用。部分核验保留完整基线 |
| 补写案例或改措辞 | [写作要点](writing-style.md)、[来源原则](../../references/source-policy.md)、[引用规则](../../references/citation-guide.md) | 用虚构信息。纯语言修改不推进事实日期 |
| 新增或改名 | [目录](../../CONTENTS.md)、[永久标识](../../site/content-ids.json)、[旧标题映射](../../site/anchor-aliases.json)、[勾选标识](../../site/task-ids.json) | 保留原有段落、任务与读者状态。按[链接兼容](anchor-compatibility.md)复测旧入口 |
| 调整搜索或场景路线 | [检索映射](../../site/app.js)、[检索用例](../../scripts/search-cases.json)、[阅读路线](../../site/reading-paths.json) | 测正确目标、不同问法、无结果、筛选、键盘和手机布局 |
| 修改构建、导出或离线 | [站点维护](site-maintenance.md)、[构建站点](../../scripts/build_site.py)、[构建导出](../../scripts/build_exports.py) | 对照网页、静态页、离线目录和下载。真实设备检查另记设备与结论 |
| 调整读者服务 | [服务配置](../../site/services.json)、[读者说明](../reader/reader-services.md)、[统计口径](analytics.md) | 核对本地数据、网络请求和服务不可用时的阅读。密钥不得入库 |

## 从分支到上线

1. 同步最新 main 并保留完整历史。将相关改动放在独立分支，避免混入未发布草稿或生成文件。按[环境说明](development.md)配置工具链。
2. 在仓库根目录执行下列命令。第一项运行快速检查并重建本地站点，第二项检查差异格式。需要查看下一轮复核任务时，打开生成的 `_maintenance/report.md`。

   ```sh
   export TZ=UTC
   python scripts/validate.py --quick
   git diff --check
   ```

3. 运行 [完整验证](../../scripts/validate.py)（`python scripts/validate.py`）。在 [PR](https://github.com/gjimzhou/US-China-Life-Playbook/pulls) 中标明本地与 CI 各自覆盖的范围。[PR 检查](../../.github/workflows/validate.yml)会调用[共享构建](../../.github/workflows/build.yml)，随后重新下载并核对产物。只认可最新提交的检查结果。
4. 判断读者是否需要改变下一步行动。重要修订写入 [updates/entries.json](../../updates/entries.json)，填实际发布时间和受影响内容 ID。普通校字、内部文档或构建整理无需推送。
5. 合并后查看 [Pages](https://github.com/gjimzhou/US-China-Life-Playbook/actions/workflows/pages.yml) 的构建及部署。对照 main、[线上清单](https://gjimzhou.github.io/US-China-Life-Playbook/downloads/manifest.json)的 `sourceCommit` 和更新页面。复测旧书签与勾选，再按[下载校验表](https://gjimzhou.github.io/US-China-Life-Playbook/downloads/SHA256SUMS.txt)核验六份下载。
6. 固定版本另走[正式发布流程](development.md)。部署失败时先看首个失败步骤和诊断附件，查明现网实际提交。用修复或回退 PR 重新验证，保留旧标签、发布附件和分支保护。

## 三条维护线索

| 入口 | 判断什么 | 下一步 |
| --- | --- | --- |
| [复核队列](https://github.com/gjimzhou/US-China-Life-Playbook/issues/7) | 哪些范围已到期，哪些临近复查 | 按[维护工作流](maintenance-workflow.md)核对[台账](../../maintenance/review-registry.json)和依据 |
| [来源监测](source-watch.md) | 指定页面内容变化或无法读取 | 检查具体原文，保留访问失败记录。不要用重置指纹替代审查 |
| [外链报告](https://github.com/gjimzhou/US-China-Life-Playbook/actions/workflows/link-health.yml) | 哪些网址失效、受限、暂时失败 | 下载同次运行的报告，核对原文及重定向语义，再决定保留或修订 |

## 追溯既有工作

[生活场景盘点](life-event-coverage.md) · [历史内容评审](content-quality-audit.md) · [早期改进方案](improvement-plan-2026-09-27.md) · [原交接入口](project-handoff-and-roadmap.md) · [长期项目手册](../PROJECT-HANDOFF-SERENA.md) · [历史审计](../audits/README.md)
