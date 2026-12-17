---
order: 59
zhName: "首字节时间 (TTFB)"
enName: "Time to First Byte"
group: "网络质量与带宽指标"
oneLiner: "从客户端发出 HTTP 请求到接收到服务器返回的第一个响应字节所经历的总耗时。"
autoLinkKeywords: ["TTFB","首字节时间"]
relatedTerms: ["network-latency","dns","tls"]
relatedTools: ["stability-log"]
relatedArticles: ["low-latency-but-slow-loading"]
sources: ["W3C Navigation Timing / Web Vitals TTFB Specification"]
updatedAt: "2026-12-16"
---

## 概念定义与用户体感落差

**首字节时间（TTFB, Time to First Byte）**是衡量网页与 API 响应灵敏度的关键核心 Web 性能指标（Web Vitals），指浏览器或客户端发出完整 HTTP 请求开始，直至收到远端服务器传回响应报文的第 1 个有效字节所经历的累计耗时。按照 W3C Navigation Timing 规范，TTFB 覆盖了从导航起始点 `startTime` 到 `responseStart` 的全过程。

许多用户经常遇到一个困惑：“节点 ping 延迟明明只有 40ms，为什么打开某个网页或向 AI 对话框发送问题后，页面白屏或转圈等待 2 秒多才开始显示内容？”TTFB 正是拆解这段“看似网络很快、实则首屏很慢”空白等待期的标尺。如果把访问网页比作去餐厅点餐，纯[网络延迟](/dictionary/network-latency/)相当于服务员从柜台走到后厨再返回的一趟步行时间，而 TTFB 则是从你开口下单到第一道菜端上桌面的全部等待——它不仅包含路程往返，还包含了厨师接单、切菜翻炒出锅的时间。

## 五阶段耗时拆解与协议影响

一次完整的冷启动 HTTPS 请求中，TTFB 实质上由五个依次串联的子阶段累加构成：

1. **重定向与 [DNS](/dictionary/dns/) 解析耗时**：若域名存在多跳 `301/302` 重定向，或本地未命中系统与浏览器 DNS 缓存，客户端必须先完成域名解析拿到目标 IP，通常消耗数毫秒至上百毫秒。
2. **TCP 建连耗时**：在非连接复用状态下，客户端与目标主机（或代理落地出口）需经历 $1\text{ RTT}$ 完成 [TCP](/dictionary/tcp/) 三次握手。
3. **[TLS](/dictionary/tls/) 加密协商耗时**：传统 TLS 1.2 握手额外消耗 $2\text{ RTT}$，升级至 TLS 1.3 可压缩至 $1\text{ RTT}$；若采用基于 QUIC 的 [HTTP/3](/dictionary/http3/) 且具备会话票据缓存，甚至可实现 `0-RTT` 复用，显著削减首包之前的协商开销。
4. **服务端后端处理耗时**：请求抵达远端服务器后，Web 网关、后端应用逻辑、数据库复杂查询、权限校验或大语言模型的首个 Token 预填充（Prefill）推理均在此阶段发生。这部分时间完全由目标站点算力与架构决定，与本地代理线路快慢几乎无关。
5. **首响应包回传耗时**：服务端吐出 HTTP 状态行与首批响应头字节后，经过约半个 RTT（$0.5\text{ RTT}$）传回本地客户端，计时至此结束。

## 代理转发链路中的 TTFB 表现

在经过代理客户端访问境外服务的场景下，TTFB 还会叠加多段链路特征。例如代理客户端若启用了 `1-RTT` 快速建连优化或长连接多路复用，可以减少本地到[入口节点](/dictionary/network-ingress/)的重复握手等待；然而一旦跨境段落发生[丢包率](/dictionary/packet-loss/)上升，TCP 握手的 `SYN` 或 TLS `ClientHello` 报文被迫超时重传，一次重传便会瞬间为 TTFB 叠加 `200ms` 至 `1000ms` 以上的额外跳变。另一方面，像 ChatGPT 或 Claude 等流式输出平台，当用户输入超长上下文或代码文件时，远端模型需要耗费数秒完成首词计算，此时即便切换为超低延迟的[IEPL](/dictionary/iepl/) 专线，TTFB 依然会居高不下。

## 概念边界与浏览器实测方法

日常排障中务必厘清三个边界：**RTT** 只测量物理与传输层往返速度；**TTFB** 衡量“网络传输 + 服务端首响应准备”的总开销；而**完整页面加载时间（LCP / Load）**则受后续静态资源体积与下行[网络吞吐量](/dictionary/throughput/)影响。因此，不能因为某几个动态站点或 AI 接口 TTFB 超过 1 秒，就武断认定代理节点带宽或线路出现严重故障。

在本地即可通过标准工具精准定位瓶颈落在哪一阶段：打开 Chrome / Edge 开发者工具的 `Network` 面板，点击具体请求查看 `Timing` 瀑布图，其中绿色的 `Waiting for server response` 即为纯服务端与后段响应等待；若要自动化拆解各段毫秒数，可在终端执行：

```bash
curl -o /dev/null -s -w "dns:%{time_namelookup}s tcp:%{time_connect}s tls:%{time_appconnect}s ttfb:%{time_starttransfer}s total:%{time_total}s\n" https://example.com
```

通过对比 `tls`（`time_appconnect`）与 `ttfb`（`time_starttransfer`）的差值，就能一目了然地判断等待究竟卡在网络握手还是目标服务器后端，更多交叉诊断可结合[网络延迟低但网页加载慢的原因](/guides/low-latency-but-slow-loading/)及[延迟、服务器响应与加载耗时区分指南](/guides/distinguishing-latency-server-and-app-loading/)核验。
