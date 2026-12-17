---
order: 14
zhName: "Hysteria 2 协议"
enName: "Hysteria 2 (QUIC-based)"
group: "协议与客户端"
oneLiner: "基于 QUIC (UDP) 与自定义拥塞控制的高吞吐代理协议，针对高丢包弱网环境优化。"
autoLinkKeywords: ["Hysteria 2","Hysteria2"]
relatedTerms: []
relatedTools: ["download-time"]
relatedArticles: ["/wiki/packet-loss-and-stability/"]
sources: ["IETF / IEEE 公开网络技术标准","机场神器参数整理与数学模型"]
updatedAt: "2026-12-16"
---

## 面向高丢包弱网的协议设计初衷

**Hysteria 2 协议**是构建在标准 [QUIC](/dictionary/quic/)（[UDP](/dictionary/udp/)）之上、专用于高延迟与存在明显丢包跨境链路的高吞吐代理协议。在传统基于 [TCP](/dictionary/tcp/) 的代理中，只要国际出口出现 2%–5% 的拥塞丢包，CUBIC 等丢包敏感型拥塞控制算法便会频繁腰斩发送窗口，导致线路明明拥有百兆物理带宽，单线程实际下载却只有几 Mbps。Hysteria 2 通过完全重写的发包节奏控制与标准 [HTTP/3](/dictionary/http3/) 伪装机制，力图在劣化链路中维持高[网络吞吐量](/dictionary/throughput/)。

## Brutal 拥塞控制与伪装特性

### Brutal 速率控制逻辑

Hysteria 2 最具辨识度的技术核心是 **Brutal 拥塞控制算法**。不同于 CUBIC 见到丢包就退让、BBR 依赖估算瓶颈带宽的自适应模型，Brutal 要求用户在客户端明确声明自身本地物理链路的可用上限（`up` 与 `down` 带宽参数），随后根据服务端和客户端周期性反馈的实际 ack/丢包比例直接计算发送速率：

`目标发包速率 = 设定带宽上限 / (1 - 当前观测丢包率)`

例如用户上行设定为 50 Mbps、当前链路存在 10% 随机丢包时，Brutal 会以约 55.5 Mbps 的均匀 Pacing 速率持续发包，主动用冗余带宽覆盖丢包损耗（同时设定补偿倍数上限，防止丢包率极高时引发指数级雪崩）。如果某方向未声明带宽限制，客户端则会退回标准 BBR 模型。

### HTTP/3 伪装、Salamander 与端口跳跃

为应对主动探测与 UDP 单端口限速，Hysteria 2 在传输外观上做了三层工程适配：

1. **标准 HTTP/3 认证与回落**：客户端与服务端首先完成常规 [TLS](/dictionary/tls/) 1.3 + QUIC 握手，随后通过一条 HTTP/3 请求向 `/auth` 路径提交认证密钥。如果探测方发出普通网页请求或未携带正确密钥，服务端可返回标准 HTTP 404 或将请求反向代理至正常后端站点，外在表现与一台普通的 HTTP/3 Web 服务器无异。
2. **Salamander 载荷混淆（可选）**：当中间设备试图通过识别 QUIC Initial 明文特征直接拦截 UDP 443 时，开启 Salamander 可利用预共享密钥与哈希盐对所有 UDP 载荷执行轻量异或混淆，彻底抹除 QUIC 头部指纹（代价是无法再对外伪装成标准 HTTP/3 服务）。
3. **端口跳跃（Port Hopping）**：针对部分运营商在探测到单个 UDP 端口持续高带宽后下发 QoS 断流策略的情况，Hysteria 2 允许客户端按照预设时间间隔在指定端口区间（如 `20000-50000`）之间动态轮换目标端口，借助 QUIC Connection ID 保持内部代理会话不断开。

## 真实局限性、参数风险与核验手段

| 适用环境判断 | 传统 TCP/TLS 代理 | Hysteria 2 | 参数配置与使用提示 |
| :--- | :--- | :--- | :--- |
| 丢包 1%–8% 的普通直连跨境链路 | 吞吐严重衰减 | 可持续压满设定的可用带宽 | 需如实填写本地上下行带宽 |
| 运营商硬性封锁或严限 UDP 出站 | 连通性稳定 | 易出现断流或速率跌至极低 | 开启端口跳跃或换用 TCP 协议 |
| 多人共享低配小带宽落地服务器 | 带宽竞争相对温和 | Brutal 过度激进易挤占他人缓冲 | 服务端通常限制最高客户端声明速率 |

在日常配置中，最容易引发反效果的操作是**盲目填高 `up`/`down` 带宽参数**。假设家庭宽带真实上行只有 30 Mbps，用户却在配置中填写 `100 Mbps`，多余的 70 Mbps 数据包会在本地光猫或运营商接入路由器队列中直接被丢弃，Brutal 检测到大面积丢包后会误以为公网随机丢包而继续加倍补发，形成恶性自激丢包并彻底拖垮同网络下其他设备的延迟。为此，服务端通常支持配置全局单连接上限以及 `ignore_client_bandwidth` 开关，强制客户端在共享节点环境下退回标准 BBR 公平竞争模式；用户侧填写带宽参数时，也应按测得稳定速率的 80%–90% 设定，并结合[下载耗时计算器](/tools/download-time/)与本地对照日志核验实际加速收益。排查异常卡顿时，可在支持的内核（如 [Mihomo](/dictionary/mihomo/) 或 sing-box）日志中检查 QUIC 握手耗时与是否存在 `bandwidth` 协商失败记录，并结合[丢包率与网络稳定性的关系](/wiki/packet-loss-and-stability/)评估是线路丢包还是本地 UDP QoS 截断。
