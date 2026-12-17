---
order: 37
zhName: "TCP 传输控制协议"
enName: "Transmission Control Protocol (RFC 9293)"
group: "传输层与安全协议"
oneLiner: "面向连接的可靠字节流传输层协议，通过三次握手、确认应答与拥塞控制保证数据按序到达。"
autoLinkKeywords: ["TCP"]
relatedTerms: ["udp","quic","packet-loss"]
relatedTools: ["bandwidth-converter","stability-log"]
relatedArticles: ["packet-loss-and-stability"]
sources: ["IETF RFC 9293 (Transmission Control Protocol)"]
updatedAt: "2026-12-16"
---

## 协议定位与规范演进

**TCP 传输控制协议**（Transmission Control Protocol，现行整合标准为 IETF RFC 9293）是一种面向连接的、提供可靠按序字节流服务的传输层核心协议。在 IP 网络层仅提供“尽力而为（Best-Effort）”无状态分组投递的前提下，TCP 在通信两端操作系统内核中构建起状态机，负责将应用层连续写入的字节流切分为报文段（Segment），并在存在乱序、丢包、重复和链路速率波动的公网上完成准确重组。

最初的 RFC 793 发布于 1981 年，此后四十余年间衍生出选择性确认（SACK）、窗口扩大因子（Window Scale）、时间戳（Timestamps）与多种拥塞控制扩展。2022 年发布的 RFC 9293 将这些分散的强制更新整合为单一核心规范，成为现代互联网 Web 访问、文件传输及多数加密代理隧道的底层基石。

## 连接状态机与核心机制

### 首部结构与字节流边界

标准 TCP 首部长度至少为 20 字节（含选项字段时可扩展至 60 字节），关键字段包括 16 位源/目的端口、32 位序列号（Sequence Number）、32 位确认号（Acknowledgment Number）、数据偏移、标志位（SYN、ACK、FIN、RST、PSH、URG）以及 16 位接收窗口大小。

与面向数据报的 [UDP](/dictionary/udp/) 不同，TCP 并不保留应用层单次 `send()` 调用的边界：发送端写入两次 500 字节的数据，可能被内核合并为单个 1000 字节的报文段发出，也可能因 [MTU](/dictionary/mtu/) 限制被拆分为多个分段。接收端必须依赖应用层协议（如 HTTP 长度头或 TLS 记录长度）自行划分消息边界。

### 三次握手与四次挥手

在正式交换应用载荷前，客户端与服务端需通过三次握手完成双向初始序列号（ISN）同步及关键参数协商：

1. **SYN**：客户端发送带有随机 ISN 的 SYN 报文，同时通过 TCP Options 通告自身的最大报文段长度（MSS，典型以太网环境下为 1460 字节）、SACK 支持与窗口扩大倍数。
2. **SYN-ACK**：服务端回传自身 ISN 与对客户端 ISN+1 的确认号，确立服务端到客户端方向的序列基准。
3. **ACK**：客户端确认服务端 ISN+1，连接进入 `ESTABLISHED` 状态。这意味着纯 TCP 握手至少消耗 1 个往返时间（RTT）；若叠加 [TLS](/dictionary/tls/) 1.2 或 1.3 加密握手，首包到达前的建连耗时还会进一步增加。

连接关闭则采用四次挥手（FIN/ACK 双向独立关闭）。主动关闭方在收到对方 FIN 并回传最终 ACK 后，会进入持续 `2×MSL`（通常为 60 秒）的 `TIME_WAIT` 状态，以防止网络中滞留的旧报文干扰后续复用同一四元组的连接，同时也确保对端收到最后的 ACK。在高并发短连接代理场景下，大量连接堆积在 `TIME_WAIT` 状态可能耗尽临时端口，因此系统常借助连接池或 `TCP_TW_REUSE` 等内核参数缓解端口紧张。

### 滑动窗口、流量控制与拥塞控制

TCP 借助两套并行的窗口机制调节发送节奏：

- **流量控制（Flow Control）**：由接收端通过首部 Window 字段通告当前可用接收缓冲区大小（`rwnd`），防止发送速度超过接收端应用程序读取速率而导致缓冲区溢出。开启 RFC 7323 Window Scale 选项后，最大通告窗口可从 64 KB 扩展至 1 GB，这对高延迟高带宽（高 BDP，Bandwidth-Delay Product）跨洋链路至关重要。
- **拥塞控制（Congestion Control）**：估算中间网络链路的承载能力并动态维护拥塞窗口（`cwnd`），实际允许发送的未确认数据上限取 `min(rwnd, cwnd)`。传统算法（如 Linux 默认早期使用的 Reno 及现行默认的 CUBIC）属于**基于丢包的被动反馈模型**：通过慢启动指数增长探顶，一旦检测到丢包（超时重传 RTO 或三次重复 ACK 触发快速重传）便大幅折减 `cwnd`。而 Google 提出的 **BBR** 算法转而基于测量瓶颈带宽（BtlBw）与最小往返传播时延（RTprop）构建模型，主动按计算出的速率（Pacing Rate）均匀发包，在不填满路由器队列（避免 Bufferbloat）的前提下维持高吞吐。

此外，小包交互场景常涉及 Nagle 算法与延迟确认（Delayed ACK）的耦合：前者合并未确认的小分段以减少首部开销，后者最多等待 40–200 ms 捎带回传 ACK。两者叠加会导致实时远程控制或代理内网转发出现明显的 40 ms 级阶梯卡顿，工程上常通过设置 `TCP_NODELAY` 禁用 Nagle 算法来改善响应性。

## 真实网络环境中的体验影响

| 对比维度 | 传统 CUBIC（基于丢包） | BBR（基于带宽与 RTT 模型） | 对代理与跨国访问的直接影响 |
| :--- | :--- | :--- | :--- |
| 降速触发条件 | 发生丢包即折减发送窗口 | 仅在估计带宽下降或队列积压时调整 | 跨洋链路轻微随机丢包时 BBR 更抗跌 |
| 排队延迟表现 | 倾向填满中间路由器缓存 | 控制在途字节接近 1–2 倍 BDP | 并发下载时 BBR 下的网页与语音卡顿更少 |
| 弱网吞吐稳定性 | 2% 以上丢包即可能断崖下降 | 在数个百分点丢包内仍能保持可用速率 | 晚高峰国际出口拥塞时单线程速度差距显著 |

在跨境网络环境中，TCP 的核心痛点来自**连接级队头阻塞（Head-of-Line Blocking）**与**高 BDP 下的丢包敏感性**。假设一条跨太平洋线路的往返延迟为 180 ms、客户端与服务端单连接缓冲区受限，或者存在 1.5% 的随机丢包，传统丢包型拥塞算法会反复误判链路已饱和，频繁将 `cwnd` 压回低谷，使单线程下载速率远远低于线路标称[网络带宽](/dictionary/bandwidth/)。同时，当单个 TCP 连接承载多路复用数据（如 HTTP/2 或某些代理的多路复用隧道）时，只要其中任意一个 1460 字节的分段丢失，内核缓冲区就会扣留其后已经成功到达的几十个分段，直到丢失分段重传成功才一并向上交付，从而拖慢整个会话的[首字节时间 (TTFB)](/dictionary/ttfb/)。

## 与相近概念的边界及常见误解

### TCP 与 UDP、QUIC 的技术边界

相较于无连接的 [UDP](/dictionary/udp/)，TCP 把可靠性、有序性和拥塞控制全部封装在内核协议栈中，应用开发者无需自行编写重传与窗口逻辑，代价是建连延迟与队头阻塞。而基于 UDP 构建的 [QUIC](/dictionary/quic/) 则把可靠传输与 TLS 1.3 加密合并搬入用户态，以流（Stream）为单位隔离丢包，消除了连接级队头阻塞并支持连接迁移；不过在部分严格限制 UDP 的企业防火墙或运营商 QoS 环境中，TCP 443 端口依然具备更高的连通保障。

### 代理场景中的“TCP-over-TCP 崩溃”误区

用户常把“使用 TCP 协议的代理”简单等同于“性能必然差”，或把“UDP 协议一定比 TCP 快”当成铁律。实际差异取决于**是否发生双层拥塞控制叠加**以及**线路本身质量**：

- **TCP-over-TCP 拥塞崩溃**：当一个完整的内核 TCP 连接被原封不动封装进另一条运行在 TCP 上的代理隧道（某些传统 VPN 架构）时，一旦外层链路出现短暂丢包并触发重传，内层 TCP 也会因收不到 ACK 而超时重传，两层定时器与重传队列相互放大延迟并同步收缩窗口，导致吞吐急剧恶化。现代轻量代理（如 [VLESS](/dictionary/vless/)、[Trojan](/dictionary/trojan/)）通常只代理应用层字节流而非封装完整 IP/TCP 首部，从而规避了双层内核重传叠加。
- **带宽充足低丢包场景**：在丢包率接近 0% 且延迟稳定的[专线](/dictionary/dedicated-line/)（如 [IEPL](/dictionary/iepl/)、[IPLC](/dictionary/iplc/)）上，经过 BBR 与足够接收缓冲区调优的 TCP 单连接同样能够跑满数百兆乃至千兆级别吞吐。

## 工程排查与可验证观测指标

判断 TCP 链路是否存在拥塞、丢包或参数瓶颈，可通过操作系统内核指标与抓包工具直接验证：

1. **查看单连接内核状态**：在 Linux 终端执行 `ss -ti`，可直接读取每条活跃 TCP 连接的实时参数，重点关注 `rtt`（往返时延及方差）、`cwnd`（当前拥塞窗口分段数）、`retrans`（累计重传次数）、`pacing_rate` 以及正在生效的拥塞控制算法名称（`bbr` 或 `cubic`）。
2. **统计全局重传比例**：通过 `netstat -s | grep -i retrans` 或读取 `/proc/net/snmp` 中的 `Tcp: RetransSegs` 与 `OutSegs` 比值，结合[网络稳定性记录](/tools/stability-log/)比对晚高峰与非高峰时段的重传率变化。若重传比超过 2% 且单线程速度骤降，通常说明国际出口存在真实[丢包率](/dictionary/packet-loss/)抬升或缓冲队列溢出。
3. **抓包核验握手与 MSS**：使用 `tcpdump -ni any tcp[tcpflags] & (tcp-syn|tcp-rst) != 0` 捕获建连阶段的 SYN 与异常复位 RST 报文，检查是否存在中间件伪造 RST 阻断连接，以及协商后的 MSS 是否因多层隧道叠加而未下调，进而引发路径分片黑洞。相关背景也可对照[丢包率与网络稳定性的关系](/wiki/packet-loss-and-stability/)与[网络测速结果很好但网页体验差的常见原因](/guides/good-speedtest-but-poor-browsing-experience/)进一步排查。
