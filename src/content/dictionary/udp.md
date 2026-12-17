---
order: 38
zhName: "UDP 用户数据报协议"
enName: "User Datagram Protocol (RFC 768)"
group: "传输层与安全协议"
oneLiner: "无连接、轻量级的传输层协议，不保证数据报按序或必达，把可靠性与速率控制留给上层应用处理。"
autoLinkKeywords: ["UDP"]
relatedTerms: ["tcp","quic","hysteria2"]
relatedTools: ["stability-log"]
relatedArticles: ["network-jitter-and-video-calls"]
sources: ["IETF RFC 768 (User Datagram Protocol)"]
updatedAt: "2026-12-16"
---

## 极简首部与无状态设计哲学

**UDP 用户数据报协议**（User Datagram Protocol，定义于 IETF RFC 768）是互联网协议族中结构最精简的传输层协议。它以无连接、无状态、不重传的方式向 IP 网络层交付独立的数据报（Datagram），不维护发送窗口、确认号或拥塞状态机，而是把可靠性保障、序列重组与发送速率控制完全交还给上层应用或用户态传输协议自行裁量。

一个标准的 UDP 首部固定仅为 **8 字节**，依次由四个 16 位字段组成：源端口号（Source Port）、目的端口号（Destination Port）、UDP 总长度（Length）以及校验和（Checksum）。其中 IPv4 环境下校验和在规范上允许置零关闭（现代系统默认开启），而在 [IPv6](/dictionary/ipv6/) 中校验和被强制设为必选以弥补 IPv6 首部自身取消校验和的设计。与 [TCP](/dictionary/tcp/) 至少 20 字节且需三次握手建立连接的状态机相比，UDP 从应用程序调用 `sendto()` 到报文离开网卡之间不存在任何握手往返等待，首包即可携带完整应用请求。

## 报文边界、分片放大与 NAT 状态跟踪

### 保留消息边界与分片风险

UDP 严格保留应用层写入的数据报边界：发送端每次提交的独立报文，接收端在缓冲区足够时要么完整读取这一份数据报，要么在半途丢失后整份消失，不会出现两份报文粘连成半包的情况。

然而，单份 UDP 载荷超过路径最小 [MTU](/dictionary/mtu/)（标准以太网为 1500 字节，减去 20 字节 IPv4 首部与 8 字节 UDP 首部后净载荷上限为 1472 字节；IPv6 或 PPPoE/隧道封装下更低）时，由于 UDP 本身不具备分段能力，报文会在 IP 层被强制分片（IPv4）或直接丢弃并返回 ICMPv6 Packet Too Big 错误（IPv6）。一旦多片 IP 分片中任意一片在公网丢失，接收端就无法重组整份原始 UDP 数据报，导致**丢包率被乘数级放大**。因此，基于 UDP 的现代协议（如 [QUIC](/dictionary/quic/) 与 WireGuard）通常将初始发包尺寸主动限制在 1200–1280 字节并配合路径 MTU 探测（DPLPMTUD），避免触发中间路由器分片。

### 家庭路由、CGNAT 与 UDP 会话超时

虽然 UDP 本身是无连接的，但经过家庭宽带路由器或运营商级 [NAT](/dictionary/nat/)（CGNAT）网关时，防火墙与连接跟踪模块（如 Linux `conntrack`）必须为每一组 `源IP:源端口 ↔ 目的IP:目的端口` 维护一张伪状态映射表，否则回程数据包将无法准确翻译并送回内网终端。

由于 UDP 缺乏类似 TCP `FIN/RST` 的明确结束标志，路由器只能依靠**空闲超时定时器**回收映射表项。在常见消费级路由器与移动蜂窝 CGNAT 设备上，UDP 映射的空闲超时往往只有 **30 秒至 180 秒**（远短于已建立 TCP 连接动辄数小时的超时阈值）。一旦静默超过该窗口，映射记录即被清除，远端服务器发来的后续数据包会被网关直接丢弃，表现为语音断连或代理隧道“假死”。这也是为什么 [WireGuard](/dictionary/wireguard/)、游戏联机客户端与 [TUIC](/dictionary/tuic/) 等基于 UDP 的工具普遍需要定期发送短心跳包（Keepalive）以刷新 NAT 状态，同时会受到不同 [NAT 类型](/dictionary/nat-type/)（例如对称型 NAT 对端口映射的严格限制）的显著影响。

此外，在多人共享同一出口 IP 或采用运营商级 CGNAT 的环境下，大量并发 UDP 查询（如浏览器内置 QUIC 并发探针、P2P 节点发现或高频 DNS 解析）会迅速占用网关有限的 `conntrack` 状态表槽位与可用源端口池。当映射表接近满载时，低端家用路由器往往会优先淘汰最老的 UDP 映射项，或直接丢弃新建 UDP 会话，表现为网页偶发解析卡死或在线游戏突发掉线，而此时基于已有长连接的 TCP 下载却仍看似正常。

## 公网传输特性与常见体验瓶颈

| 典型应用场景 | 核心诉求 | 暴露的 UDP 传输痛点 | 工程侧应对手段 |
| :--- | :--- | :--- | :--- |
| [DNS](/dictionary/dns/) 递归与 Stub 查询 | 单包请求响应、极低开销 | UDP 53 易被劫持或遭遇响应超过 512 字节截断 | 引入 EDNS0、TCP 回退或 DoH/DoT |
| 实时音视频与游戏联机 | 低抖动、过时包直接丢弃 | 运营商晚高峰 UDP QoS 丢包导致音画撕裂 | FEC 前向纠错、Jitter Buffer 抗抖动 |
| QUIC / [Hysteria 2](/dictionary/hysteria2/) / TUIC | 摆脱 TCP 队头阻塞 | 部分校园网/企业网拦截非 53 端口 UDP 出站 | 端口跳跃、伪装成常规 HTTP/3 或回退 TCP |

在真实跨国互联网中，UDP 面临的最大变量并非协议本身，而是**中间网络策略的差异化对待**。部分宽带运营商或政企内网为了防范 UDP 反射放大攻击（如 DNS/NTP 放大）或抑制 P2P 占用出口带宽，会对高并发、持续大流量的 UDP 端口实施严厉的限速（Traffic Policing / QoS）甚至直接丢包阻断。现象上往往表现为：测速时基于 TCP 的普通网页下载速度充沛，但切换到基于 UDP 的代理协议后，单线程速率被死死压制在几 Mbps，甚至在持续传输十余秒后突然断流。这一现象与链路抖动的关系可参见[网络抖动为什么影响视频会议](/wiki/network-jitter-and-video-calls/)与[为什么下载速度稳定但视频会议仍然卡顿](/guides/stable-download-speed-but-laggy-video-calls/)。

## 概念边界与常见认知偏差

### UDP 与 TCP、现代用户态协议的划分

把“UDP 不可靠”理解成“使用 UDP 的应用必定丢数据”是常见误区。RFC 768 只规定了运输层不负责重传，并不阻止上层协议在用户空间重写更灵活的控制逻辑。例如 [QUIC](/dictionary/quic/) 在 UDP 之上完整实现了加密校验、帧级重传与可插拔拥塞控制；TFTP 或部分工业协议在应用层内建了简洁的块确认；而 WebRTC 在传输语音视频帧时则选择“部分可靠”策略——宁可丢弃已过时的旧视频帧，也不阻塞后续实时画面。

另一个高频误区是“只要换用基于 UDP 的代理就能提升跨国速度”。在物理线路确实存在随机[丢包率](/dictionary/packet-loss/)但未屏蔽 UDP 的跨洋链路中，[Hysteria 2](/dictionary/hysteria2/) 等协议通过积极发包节奏往往能夺回比 CUBIC 高得多的可用吞吐；然而一旦本地宽带或中间防火墙存在针对 UDP 流量配额的硬性限速，强行使用 UDP 反而会招致更剧烈的截断丢包，此时回归基于标准 TCP/TLS 的 [VLESS](/dictionary/vless/) 或 [Trojan](/dictionary/trojan/) 才是更稳妥的选择。

## 实测验证与链路诊断方法

若要确认本地网络对 UDP 传输的真实承载能力，避免仅凭主观体感误判节点质量，可按以下可量化步骤核验：

1. **端到端吞吐、抖动与丢包压测**：在具备测试权限的目标服务器上运行 `iperf3 -s`，本地执行 `iperf3 -c <server_ip> -u -b 50M -t 15` 发送恒定 50 Mbps UDP 流，观察输出中的 `Jitter (ms)` 与 `Lost/Total Datagrams` 百分比；随后将 `-b` 逐步上调至 100M、200M，若在特定码率阈值以上丢包率呈阶梯式跃升而同节点 TCP 速率正常，即可确认为运营商层面的 UDP QoS 限速。
2. **排查 UDP 端口阻断与 NAT 超时**：使用 `nc -u -z -v` 或 STUN 客户端探测目标 UDP 443 及高位随机端口是否被防火墙静默丢弃；在路由器控制台或 Linux 网关上通过 `cat /proc/sys/net/netfilter/nf_conntrack_udp_timeout` 与 `nf_conntrack_udp_timeout_stream` 查看当前连接跟踪超时秒数，评估长连接静默保活周期是否合理。
3. **跨时段对照记录**：借助[网络稳定性记录](/tools/stability-log/)工具分别在工作日白天与晚高峰对同一节点的 TCP 与 UDP 模式进行对照测试，结合本地直连对照判断瓶颈究竟出现在本地接入网、国际出口 QoS 还是远程节点端口拥塞。
