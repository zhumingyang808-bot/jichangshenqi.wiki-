---
order: 44
zhName: "MTU 最大传输单元"
enName: "Maximum Transmission Unit"
group: "传输层与安全协议"
oneLiner: "网络链路单次能够承载的最大 IP 数据包字节数上限（标准以太网通常为 1500 字节）。"
autoLinkKeywords: ["MTU"]
relatedTerms: ["tun-mode","nat","tcp"]
relatedTools: ["stability-log"]
relatedArticles: ["network-issues-after-router-replacement"]
sources: ["IETF RFC 1191 / RFC 8201 (Path MTU Discovery)"]
updatedAt: "2026-12-16"
---

## 数据包尺寸上限：MTU 与 MSS 的关系

**MTU 最大传输单元**（Maximum Transmission Unit）指网络接口在第二层数据帧有效载荷中单次允许封装的第三层 IP 数据包最大字节数（包含 IP 头与上层负载，不含以太网帧头和校验尾）。标准有线以太网链路默认 MTU 为 **1500 字节**；如果把网络传输比作货运，MTU 相当于沿途隧道的最高限高，超限的货物箱要么在路口被强制拆箱分装，要么直接被拦下退回。

与 MTU 紧密配合的是四层 [TCP 传输控制协议](/dictionary/tcp/) 的 **MSS（Maximum Segment Size，最大分段大小）**，它定义了单个 TCP 报文里纯应用数据的字节上限。由于基础 IPv4 报头占 20 字节、TCP 报头占 20 字节，在 1500 字节的以太网环境下，IPv4 的标准 MSS 为 `1500 - 20 - 20 = 1460` 字节；而 [IPv6 地址](/dictionary/ipv6/) 固定报头占 40 字节，对应标准 MSS 则为 `1440` 字节。

一旦路径上叠加了额外的隧道封装头，留给内部载荷的空间就会被进一步压缩：
- **PPPoE 宽带拨号**：外层增加 8 字节 PPPoE 与 PPP 头部，链路实际 MTU 降为 **1492 字节**。
- **VPN 与虚拟网卡隧道**：[WireGuard 协议](/dictionary/wireguard/) 在 UDP/IPv4 下通常占用 60 字节外层开销（IPv6 下约 80 字节），因此其接口常设为 **1420 字节**；代理客户端开启 [TUN 虚拟网卡模式](/dictionary/tun-mode/) 后，如果虚拟网卡 MTU 设置高于外层物理出口的剩余空间，同样极易触发二次分片或丢包。

## 路径 MTU 发现（PMTUD）与黑洞现象

由于一条跨国链路跨越十余台不同介质的路由器，发送端主机无法预先知道沿途哪一段限高最低，因此现代系统普遍依赖 **路径 MTU 发现（PMTUD，RFC 1191 / RFC 8201）**。发送端默认将 IPv4 报文的 `DF`（禁止分片）标志置 1，发出满载包试探；当包到达某台 MTU 更小的中继路由器时，路由器丢弃超限数据包并向发送端回传一条 ICMP `Fragmentation Needed`（Type 3, Code 4，IPv6 中为 ICMPv6 `Packet Too Big`）消息，告知当前瓶颈尺寸，发送端随即调低后续 MSS 并重传。

然而在真实网络中，不少配置粗糙的企业防火墙、家用路由器甚至运营商边界设备会一刀切丢弃所有 ICMP 错误报文。此时就会产生典型的 **“MTU 黑洞（PMTUD Blackhole）”**：小尺寸的 `ping` 测试、DNS 查询与 TCP 三次握手（SYN 包仅几十字节）全部畅通无阻，但只要开始发送携带大尺寸证书链的 TLS `ServerHello` 或加载高清图片、上传附件，满载 MTU 的数据包就会在半路悄无声息地蒸发，表现为网页长期转圈卡死。这在[更换路由器后网络异常如何检查](/guides/network-issues-after-router-replacement/)中属于高发隐蔽故障。

## MSS 钳制（Clamping）与多链路协同

应对 ICMP 被拦截或 PPPoE/隧道封装缩水的最稳妥机制并非一味调小终端全局 MTU，而是在路由器或隧道网关处启用 **MSS 钳制（MSS Clamping）**。路由器在转发 TCP `SYN` 握手包时，主动检查并把其中的 `MSS` 选项改写为 `当前出接口 MTU - 40（IPv6 减 60）`，从而在连接建立之初就引导通信双方按适配后的小尺寸切分报文，从源头避免中途触碰上限。

需要注意的是，有些用户误以为把路由器 MTU 改得越小就越稳定（例如强行降至 1000 字节）。过小的 MTU 会导致每个数据包中 IP/TCP 固定报头占比急剧攀升，有效载荷传输效率下降，反而损耗高带宽吞吐表现，同时还会增加路由器每秒处理的包数（PPS）负载；而且按 IPv6 协议规范，链路最低 MTU 不得低于 1280 字节。

## 实操探测命令

无需猜测沿途瓶颈，直接通过禁止分片并递增载荷长度的 `ping` 测试即可测出当前到目标节点的真实可用路径 MTU：

```bash
# Linux / macOS(部分参数不同，Linux 用 -M do) 探测路径最大不拆包载荷
# 1472 字节载荷 + 20 字节 IP 头 + 8 字节 ICMP 头 = 1500 字节 MTU
ping -M do -s 1472 -c 3 223.5.5.5
# 若 PPPoE 拨号链路超限报错 Frag needed，尝试递减至 1464（对应 MTU 1492）
ping -M do -s 1464 -c 3 223.5.5.5

# Windows 系统等价命令（-f 禁止分片，-l 指定 ICMP 载荷长度）
# ping -f -l 1464 223.5.5.5
```

如果 `1472` 提示分片需求或完全丢包而 `1464`（乃至隧道下的 `1392`）顺利收到回复，说明中间链路确实存在更窄的封包瓶颈，此时检查主路由器的 MSS 钳制开关或下调代理 TUN 接口 MTU 即可迅速恢复传输流畅度；长期跨时段丢包对比可结合[网络稳定性记录](/tools/stability-log/)进行归因。
