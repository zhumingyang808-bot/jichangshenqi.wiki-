---
order: 28
zhName: "网络延迟 (Latency)"
enName: "Network Latency / RTT (ms)"
group: "性能与计费"
oneLiner: "数据包从本地发出到目标服务器返回响应所花费的往返时间，单位为毫秒 (ms)。"
autoLinkKeywords: ["网络延迟"]
relatedTerms: []
relatedTools: ["stability-log"]
relatedArticles: ["/wiki/what-is-network-latency-ms/"]
sources: ["IETF / IEEE 公开网络技术标准","机场神器参数整理与数学模型"]
updatedAt: "2026-12-16"
---

## 概念界定与直观理解

**网络延迟（Latency）**在日常网络测量中通常以**往返时延（RTT, Round-Trip Time）**来度量，指单个数据包从本地设备离开后，经由沿途路由节点抵达远端服务器，并收到对方确认或响应数据包返回本地所需的总时间，单位为毫秒（ms）。与之对应的单向传输耗时称为**单向延迟（OWD, One-Way Delay）**；由于互联网去程与回程路由经常不对称，且测量 OWD 需要两端微秒级时钟同步（如 GPS 或 PTP），工程实践中绝大多数客户端与监控面板展示的延迟数值均为 RTT。

如果把网络传输比作同城或跨国信件投递，延迟就像是寄出一封挂号信后等待回执签收所耗费的时间：即便信封再轻、交通工具再快，城市之间的物理距离和沿途分拣站的处理耗时决定了回执不可能瞬间回到手中。它直接支配人机交互的“跟手度”——例如 SSH 终端敲击字符后的回显速度、在线文档光标同步以及实时音视频对话的反应间隔。

## RTT 的四段式物理与协议拆解

从底层分组交换原理来看，一次端到端往返延迟并非单一数值，而是由沿途每一跳的四个核心分量累加而成：

```text
RTT = 2 × (传播延迟 + 序列化延迟) + 去回程排队延迟总和 + 节点处理延迟总和
```

1. **传播延迟（Propagation Delay）**：光信号或电信号在物理介质中行进的时间，等于物理路径长度除以介质传播速度。单模石英光纤的折射率约为 $1.468$，光在光纤中的实际行进速度约为 $2.04 \times 10^8\text{ m/s}$（约每秒 $20.4$ 万公里），而非真空光速。这意味着物理距离构成了不可突破的下限：例如深圳至香港直线光缆往返通常仅需数毫秒至十几毫秒，而上海跨越太平洋前往美国西海岸（光纤实际路径常超过 $11{,}000\text{ km}$）仅纯传播往返耗时就已接近 $108\text{ ms}$，加上路由绕行与设备转发后，落地 RTT 通常在 $130\text{ ms}$ 至 $180\text{ ms}$ 以上。
2. **序列化延迟（Serialization / Transmission Delay）**：网卡或路由器将整个数据帧的比特流推入物理链路所需的时间，等于数据包大小除以接口速率（$L / R$）。在千兆或万兆骨干网中，一个 $1500\text{ B}$ 的数据包序列化仅需约 $1.2\text{ }\mu\text{s}$ 至 $12\text{ }\mu\text{s}$；但在低速串行链路或受限上行通道中，大包会明显占用发送窗口。
3. **排队延迟（Queuing Delay）**：数据包在路由器入队列或出队列缓冲区等待调度的耗时。链路空闲时排队延迟接近于零；一旦遇上晚高峰或端口突发流量，排队延迟会从几毫秒飙升至数百毫秒，这也是产生[网络拥塞](/dictionary/network-congestion/)与[网络抖动](/dictionary/network-jitter/)的直接源头。
4. **处理延迟（Processing Delay）**：路由器解析 IP 报文头、查询转发表、执行 NAT 状态映射，以及代理客户端与服务端完成加解密、路由规则匹配和系统内核态/用户态切换所需的时间。

## ICMP Ping、TCP Ping 与 URL-Test 的测量差异

用户在不同工具中看到的延迟常常互相矛盾，根本原因在于探测报文所处的协议栈层级和终止位置不同：

- **ICMP Ping**：向目标发送 ICMP Echo Request 并等待 Echo Reply。其优势在于开销极低、适合连续采样；局限在于路由器控制面普遍对 ICMP 限速或降权处理，部分机房防火墙甚至直接屏蔽 ICMP，而且代理通道大多只转发 [TCP](/dictionary/tcp/) 与 [UDP](/dictionary/udp/) 流量，普通系统 `ping` 往往测的是本地直连或虚拟网卡的本地响应，而非真实代理链路耗时。
- **TCP Ping（`tcping`）**：向目标端口发起 TCP `SYN` 握手并在收到 `SYN-ACK` 后立即发送 `RST` 断开。它能绕过 ICMP 限制，测试特定端口的连通性；但在使用代理时，若探测包被本地客户端拦截并由[入口节点](/dictionary/network-ingress/)先行应答，测出的可能仅仅是“本地到入口”的延迟，无法反映后段跨境转发与目标站点的真实响应。
- **HTTP / HTTPS URL-Test（真连接测速）**：客户端实际建立一条穿过整条代理隧道（本地 $\rightarrow$ 入口 $\rightarrow$ 跨境中转或[IEPL](/dictionary/iepl/)专线 $\rightarrow$ [出口落地节点](/dictionary/network-egress/) $\rightarrow$ 测试目标如 `gstatic.com/generate_204`）的完整连接，计算收到 HTTP 状态码所需的总耗时。需要区分的是，若一次测速从零发起包含 [DNS](/dictionary/dns/) 解析、[TLS](/dictionary/tls/) 握手和代理协议协商，冷启动首包延迟会比长连接复用后的热连接高出一倍以上。

## 代理架构中的多段延迟叠加

在跨境代理网络中，客户端感受到的访问响应时间是分段叠加的结果，且会受到握手轮次（Handshake RTTs）的放大效应影响。例如在非复用连接下，建立一条传统 HTTPS over TCP 会话至少需要 $1\text{ RTT}$ 完成 TCP 三次握手，再叠加 $1\text{ RTT}$（TLS 1.3）或 $2\text{ RTT}$（TLS 1.2）完成加密协商，之后才发送首个应用层请求。当线路从[直连线路](/dictionary/direct-line/)切换为经过国内入口与海外落地的中转架构时，哪怕单程物理距离变化不大，若入口到出口之间绕行了[BGP](/dictionary/bgp/) 迂回路由，整体 RTT 也会迅速膨胀；而采用点对点二层透传的[IPLC](/dictionary/iplc/)或 IEPL 链路，正是通过缩短中间跳数、避开公网拥堵出口来压缩排队延迟与路由绕行耗时。

## 与相邻概念的边界辨析

排查体验卡顿时，必须把延迟和另外几个密切相关的指标拆开来看：

- **延迟 vs [网络带宽](/dictionary/bandwidth/)**：延迟决定“首个响应多快到达”，带宽决定“单位时间能并行塞进多少数据”。一条 1000 Mbps 宽带访问海外节点依然有超过 150ms 的物理延迟；反过来，一条延迟仅 25ms 的港台短距链路如果上行限速在 5 Mbps，下载大型安装包依然很慢。
- **延迟 vs [首字节时间 (TTFB)](/dictionary/ttfb/)**：RTT 仅涵盖网络层往返传输，TTFB 则在此基础上额外计入了目标服务器接收请求后的后端计算、数据库查询或 AI 模型推理生成首个令牌的时间。因此经常出现“节点测速 40ms 但网页或 AI 对话要等 2 秒才吐字”的现象。
- **延迟 vs [网络吞吐量](/dictionary/throughput/)**：高延迟本身不直接等于低吞吐量，但根据带宽延迟积（BDP）模型，高 RTT 链路需要更大的 TCP 接收与拥塞窗口来维持满速；一旦叠加哪怕轻微的[丢包率](/dictionary/packet-loss/)，长延迟管道的吞吐恢复速度就会远逊于短延迟链路。

## 常见误区与可验证诊断方法

实际使用中最常见的误判是**迷信客户端列表里的单次最低延迟**。单次 URL-Test 数字极低，只说明触发测速的那一瞬间节点负载空闲、路由未拥堵，既不能代表晚高峰不发生队列膨胀，也不意味着下载带宽充足或长期[可用率](/dictionary/network-availability/)达标。另一个普遍盲区是忽略长尾延迟：平均延迟 60ms 的链路若第 95 百分位（p95）或第 99 百分位（p99）经常跳升至 400ms，页面资源加载和语音通话仍会明显卡顿。

要客观核查链路质量，建议通过可复现的工程指标替代主观感受：

1. 使用 `mtr -rwzbc 100 <目标IP>` 观察每一跳的 `Avg`、`Best`、`Wrst` 与标准差 `StDev`，定位延迟究竟突增在家庭局域网、本地运营商还是跨境骨干网段。
2. 利用 `curl -o /dev/null -s -w "namelookup:%{time_namelookup} connect:%{time_connect} appconnect:%{time_appconnect} starttransfer:%{time_starttransfer}\n" <URL>` 将网络握手耗时与服务端响应拆分。
3. 在[网络稳定性记录工具](/tools/stability-log/)中按早、中、晚高峰分时段记录节点延迟分布，并结合[延迟、服务器响应与应用加载排查指南](/guides/distinguishing-latency-server-and-app-loading/)、[均值与峰值判断方法](/guides/mean-vs-median-vs-peak-in-stability/)以及[毫秒数基本原理](/wiki/what-is-network-latency-ms/)交叉对比，避免将本地 Wi-Fi 干扰或目标站点过载误判为节点故障。
