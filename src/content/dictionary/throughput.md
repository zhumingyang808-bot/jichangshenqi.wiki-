---
order: 58
zhName: "网络吞吐量 (Throughput)"
enName: "Effective Network Throughput"
group: "网络质量与带宽指标"
oneLiner: "在真实网络环境中扣除协议开销、重传与拥塞损耗后，单位时间内实际成功交付的有效数据量。"
autoLinkKeywords: ["网络吞吐量","吞吐量"]
relatedTerms: ["bandwidth","packet-loss","network-latency"]
relatedTools: ["download-time","bandwidth-converter"]
relatedArticles: ["low-latency-but-slow-loading"]
sources: ["IETF RFC 6349 (Framework for TCP Throughput Testing)"]
updatedAt: "2026-12-16"
---

## 有效吞吐量（Goodput）与标称带宽的差异

**网络吞吐量（Throughput）**在终端用户评估框架中通常指**端到端有效吞吐量（Goodput，参照 IETF RFC 6349）**，即在真实复杂的网络链路中，扣除 Ethernet/IP/TCP 等各层协议头部开销、代理隧道加密填充、重传冗余字节以及拥塞降速损耗后，单位时间内真正成功交付给应用层（如浏览器下载文件或视频播放器缓冲区）的净有效数据量。

[网络带宽](/dictionary/bandwidth/)好比一条高速公路的设计车道总宽度与物理最高限速，而吞吐量则是扣除收费站检查、并道减速与事故绕行后，每小时实际通过终点站的净货运吨位。因此，家庭宽带签约 1000 Mbps 或节点标注千兆端口，仅代表某一局段的理论物理极限，绝不等价于终端在跨国长距离传输中能够稳定跑出 1000 Mbps（约 125 MB/s）的净下载速率。此外，计费与速率标注常混用比特与字节单位（1 Byte = 8 bits），可通过[带宽速度换算工具](/tools/bandwidth-converter/)与[Mbps 与 MB/s 区别说明](/wiki/difference-between-mbps-and-mbps/)快速核对，避免把 100 Mbps 误看作每秒下载 100 MB 文件。

## 制约单连接吞吐上限的核心：BDP 与窗口限制

决定一条跨国高延迟链路上单条连接究竟能跑多快的底层物理规律，是**带宽延迟积（BDP, Bandwidth-Delay Product）**与传输窗口的匹配关系：

```text
BDP (bits) = 链路带宽 (bps) × 往返延迟 RTT (s)
单 TCP 流理论上限 ≈ 发送/接收窗口大小 (bytes) × 8 ÷ RTT (s)
```

假设一条美西跨境链路的物理瓶颈带宽为 500 Mbps，往返[网络延迟](/dictionary/network-latency/)为 `180 ms`（0.18 秒），那么完整填满这条“长肥管道（Long Fat Network）”在途飞行所需的最低未确认数据量 BDP 高达 `500,000,000 × 0.18 ÷ 8 = 11.25 MB`。如果操作系统内核或代理中间件的 TCP 接收窗口（`rwnd`）受限（例如老旧设备未开启 RFC 7323 窗口缩放而停留在默认的 `64 KB`），即便两端都是万兆网卡且链路完全空闲，单条连接的吞吐上限也会被死死锁在 `64 KB × 8 ÷ 0.18 ≈ 2.84 Mbps`。在此之上，一旦遇到哪怕 `0.5%` 至 `1%` 的[丢包率](/dictionary/packet-loss/)，传统基于丢包反馈的 [TCP](/dictionary/tcp/) 拥塞控制会瞬间将拥塞窗口（`cwnd`）减半，需要数十个往返周期才能重新攀爬，进一步拉低单流有效吞吐量。

## 多线程测速与单流真实体验的错位

日常使用中广泛存在一种“测速网站跑出 400 Mbps，浏览器下载 GitHub 安装包却只有 2 MB/s”的反差。原因在于多数网页测速平台默认开启 8 到 16 个甚至更多并发 TCP 线程同时拉取数据，多条连接叠加填满了 BDP 并掩盖了单流的窗口波动与轻微丢包；而普通浏览器单文件下载、SCP 传输或在线视频分片拉取往往依赖单连接或极少并发流，其表现直接受制于单流 BDP、拥塞控制算法（如 BBR 与 Cubic 的差异）以及代理节点的加密计算性能。例如在缺乏 AES-NI 或 ARMv8 加密指令集的低功耗路由器上运行代理，CPU 单核加解密瓶颈常常会比网络出口更早触及吞吐天花板。

此外，任何加密代理隧道都会在原始有效载荷外叠加封装开销：以典型的 TLS + 应用层代理帧或 UDP 隧道为例，外层 IP/传输头、加密认证标签（Tag）与随机填充通常占用约 3% 至 8% 的链路容量，而服务端在高并发下受限的[峰值带宽](/dictionary/peak-bandwidth/)配额也会进一步压缩真实交付率。

## 精准测量与估算工具

评估实际吞吐能力时，应将多线程峰值与单流稳定性分开测量：使用 `iperf3 -c <测试服务器> -P 1 -t 20` 观察单线程持续 20 秒的净传输速率与重传次数（`Retr`），再对比 `-P 8` 多线程结果，即可迅速判断瓶颈究竟源于物理带宽封顶，还是受长延迟窗口与丢包拖累。在规划日常大型文件下载或团队同步耗时前，可结合[下载耗时计算器](/tools/download-time/)填入真实测得的单流有效吞吐量进行估算，并参考[测速很好但网页体验差的原因](/guides/good-speedtest-but-poor-browsing-experience/)深入排查握手与并发调度损耗。
