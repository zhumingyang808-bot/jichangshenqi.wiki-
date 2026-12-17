---
order: 39
zhName: "QUIC 传输协议"
enName: "QUIC (RFC 9000)"
group: "传输层与安全协议"
oneLiner: "基于 UDP 构建的现代加密多路复用传输协议，将传输握手与 TLS 1.3 密钥协商合二为一。"
autoLinkKeywords: ["QUIC"]
relatedTerms: ["udp","http3","tls"]
relatedTools: ["download-time"]
relatedArticles: ["low-latency-but-slow-loading"]
sources: ["IETF RFC 9000 (QUIC: A UDP-Based Multiplexed and Secure Transport)"]
updatedAt: "2026-12-16"
---

## 从试验协议到 IETF 核心传输标准

**QUIC 传输协议**（定义于 IETF RFC 9000 与 TLS 适配规范 RFC 9001）是一套运行在 [UDP](/dictionary/udp/) 之上的通用加密多路复用传输协议。它最初由 Google 在 2012 年提出以突破操作系统内核对 [TCP](/dictionary/tcp/) 协议栈演进的束缚，并于 2021 年正式标准化。QUIC 将以往分属传输层与安全层的两次独立握手合并为一次交互，把绝大部分首部元数据也纳入加密保护，使中间网络设备难以窥探或篡改连接控制逻辑。

## 关键架构创新与运行机制

### 1-RTT 建连与 0-RTT 会话恢复

传统 HTTPS 连接需要先完成 1-RTT 的 TCP 三次握手，再执行 1-RTT 的 [TLS](/dictionary/tls/) 1.3 握手，首字节数据最快也需等待两个往返后才能发出。QUIC 在 UDP 首包中直接携带加密握手帧与 ALPN 应用层协议协商信息，首次建连即可将握手耗时压缩至 **1-RTT**。对于曾建立过连接的客户端，借助服务端下发的会话票据（Session Ticket），可在后续重连的首个 UDP 数据包中同步捎带应用请求数据，实现 **0-RTT** 启动（需注意 0-RTT 早期数据存在重放攻击风险，通常仅用于幂等的 GET 类请求）。

### 流级多路复用与独立重传

TCP 连接内所有数据共享同一个字节序列空间，单个分组丢失会引发连接级队头阻塞。QUIC 在单条连接内部划分出多个相互独立的双向或单向逻辑流（Stream），每个流各自维护偏移量。当某个 UDP 报文丢失时，仅包含该报文所属流的交付会被暂停等待重传，其余未受影响的并发流照常向上层应用交付数据。此外，RFC 9221 扩展定义了不可靠数据报帧（QUIC DATAGRAM），使实时语音与代理 UDP 转发能够绕过重传直接借用同一条加密通道传输。

### 基于 Connection ID 的连接迁移

经典 TCP 以“源 IP、源端口、目的 IP、目的端口”四元组标识一条连接。当手机从家庭 Wi-Fi 切换至 5G 蜂窝网络时，源 IP 发生变化，原有 TCP 会话必须断开重连。QUIC 改用显式的 **Connection ID（CID）** 标识逻辑会话：终端网络接口切换后，只需向对端发送经过路径验证的新地址数据包并携带同一 CID，即可在不中断下载或视频流的前提下完成连接迁移。

## 性能权衡、部署瓶颈与识别方法

| 特征维度 | TCP + TLS 1.3 | QUIC (RFC 9000) | 代理与弱网场景下的实际表现 |
| :--- | :--- | :--- | :--- |
| 首次建连往返 | 2-RTT（无 TFO） | 1-RTT | 高延迟跨国访问中首包响应明显加快 |
| 单包丢失影响 | 阻塞整条连接后续数据 | 仅阻塞丢失帧所属的流 | 并发加载多资源的网页弱网体验更平稳 |
| 协议栈实现位置 | 操作系统内核态 | 应用程序用户态 | 拥塞算法迭代极快，但高吞吐时 CPU 占用偏高 |

由于 QUIC 的分组加解密与拥塞调度默认在用户态执行，每次收发数据包都涉及系统调用上下文切换，若未启用内核 UDP GSO（分段卸载）与 GRO（接收合并）优化，在千兆以上大流量转发场景中，低功耗软路由器的 CPU 占用率往往高于纯内核态 TCP 转发；部分旧版虚拟网卡（[TUN 模式](/dictionary/tun-mode/)）或未开启 `recvmmsg`/`sendmmsg` 批量收发的程序也会在此环节产生明显瓶颈。同时，为防止自身成为放大攻击跳板，RFC 9000 强制规定服务端在验证客户端源地址可达前，响应字节数不得超过收到字节数的 3 倍，因此客户端 Initial 报文必须填充至至少 1200 字节。

在实网使用中，若所在校园网、企业内网或运营商对 UDP 443 端口实施屏蔽或限速，浏览器或支持双栈竞速的客户端会在约 300 毫秒超时后自动回退至基于 TCP 的连接。需要核验某站点或代理节点是否真正成功运行在 QUIC 之上，可在终端执行支持 QUIC 的 `curl --http3 -I` 观察返回协议版本，或打开 Chromium 系浏览器开发者工具的 Network 面板及 `chrome://net-export` 抓包日志检查是否存在 `QUIC_SESSION` 活跃会话，并结合[网络延迟低但网页加载慢的原因](/guides/low-latency-but-slow-loading/)与[切换网络后连接异常的原因](/guides/connection-issues-after-sleep-wake-and-network-switch/)定位连接降级问题。
