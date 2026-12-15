# 2026-12-15 全站审查与第 6–8 组内容整改

基线 732702d。全站检查包含 114 份阅读文档的构建和旧链接、101 篇章节和清单的内容拼接、同一行重复网址、跨境交接与失败处理关键词，以及搜索用例分布。关键词仅用于筛查，不能证明流程完备。第 6–8 组共 36 页按标题和相关段落检查，未逐句审定。

- 第 6 组补交割走查、海运代收、境外退租、入职延期和失去工作医保后的并行选择。
- 第 7 组补境外参加活动、验证码、出院待出报告、退休金追踪和跨国退货。第 15 章与网络事件清单一起更新投诉路径。
- 第 8 组补接孩子、改名退件和行李改送。跨组补接机、晚到取钥匙、客服回拨、离职邮箱失效和开户问法。第 18、36、38 章合并同一行重复的来源。
- 从 109 个检索问题扩到 148 个。全部 61 份清单均有指定目的地用例。新版首页的 12 个入口同时保留静态地址。启动失败、缺少 AbortSignal.timeout、重试后保留查询词由回归脚本检查。设备实测仍见 #5。

## 链接与来源

[基线外链报告](https://github.com/gjimzhou/US-China-Life-Playbook/actions/runs/49523115552)检查 949 个网址，2 个返回 404，230 个受限，2 个临时错误。第二次独立请求未复现同样的 404，故不推断为永久撤下。改用实读的 [CFPB 开户材料清单](https://files.consumerfinance.gov/f/documents/cfpb_checklist_opening_bank_account.pdf)及[投诉前置确认页](https://www.consumerfinance.gov/complaint/credit-and-consumer-reporting-complaint-notice-3/)，保留[投诉首页](https://www.consumerfinance.gov/complaint/)。后者针对报告不准确或不完整的争议，需要先向报告机构提出，满 45 天或争议不再待处理。开户证件由具体网点确认。

10 个到期主题登记的 254 个不同来源与本地复查结果交叉比对，217 个可达，24 个受限，6 个临时错误，7 个不在该批读者链接内。下列为部分核对，均保留[上轮记录](2026-12-01-rotation-5.md)及原完整核验日期。

- [vaccines-screening](https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/colorectal-cancer-screening) — USPSTF 结直肠癌筛查建议含 45–49 岁人群。疫苗版本及其他项目待核。
- [insurance-appeals](https://www.healthcare.gov/appeal-insurance-company-decision/internal-appeals/) — 内部申诉一般从收到拒赔通知起 180 天。计划差异与外部复核待核。
- [china-health-access](https://www.nhsa.gov.cn/art/2025/2/15/art_14_15697.html) — 国家医保服务平台可线上备案异地就医。参保地细则与结算条件待核。
- [us-tax](https://www.irs.gov/publications/p505) — 2026 年通常最后一期预估税付款日为 2027 年 1 月 15 日。例外及州居民规则待核。
- [medicare](https://www.medicare.gov/coverage/travel-outside-the-u.s.) — Medicare 通常不保境外医疗，存在例外。参保窗口与权限待核。
- [employee-benefits](https://www.healthcare.gov/coverage-outside-open-enrollment/special-enrollment-period/) — 补充失去合格保障前后 60 天及 Medicaid / CHIP 既往 90 天可能适用的窗口。COBRA、年度限额待核。
- [travel-entry](https://wwwnc.cdc.gov/travel/page/travel-abroad-with-medicine) — CDC 提醒查目的地和转机地药品规则。个别药物和证件条件未核。
- [immigration](https://www.cbp.gov/about/contact/ports/deferred-inspection-sites) — CBP 更正入口未能读取，I-751 访问问题仍由 #33 跟踪，未更新版本或费用。
- [cross-border-tax](https://www.irs.gov/individuals/international-taxpayers/foreign-earned-income-exclusion-physical-presence-test) — IRS 实际居留测试看连续 12 个月内在外国满 330 个完整日，另有条件。账户报告、中国税务待核。
- [household-payroll](https://www.irs.gov/publications/p926) — 2026 年同一家庭雇员一般现金工资门槛 3,000 美元。例外、州规则与工作资格待核。
