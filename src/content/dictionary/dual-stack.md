---
order: 50
zhName: "双栈网络 (IPv4/IPv6)"
enName: "Dual-Stack Network (RFC 4213)"
group: "IP与网络基础"
oneLiner: "网络设备与链路同时配置并运行 IPv4 与 IPv6 两套协议栈，按目标站点支持情况协商连接。"
autoLinkKeywords: ["双栈网络"]
relatedTerms: ["ipv4","ipv6","dns"]
relatedTools: ["stability-log"]
relatedArticles: ["mobile-hotspot-works-broadband-fails"]
sources: ["IETF RFC 4213 / RFC 8305 (Happy Eyeballs Version 2)"]
updatedAt: "2026-12-16"
---

## 协议并存架构：为什么需要双栈

**双栈网络 (IPv4/IPv6)**（Dual-Stack Network，RFC 4213）指在同一台主机、路由器或代理节点的网络接口上同时启用并维护 [IPv4 地址](/dictionary/ipv4/) 与 [IPv6 地址](/dictionary/ipv6/) 两套独立的协议栈与路由表。由于 IPv4 与 IPv6 报文头结构互不兼容，旧款纯 IPv4 服务器无法直接理解 IPv6 数据包；如果把互联网比作公路网，双栈就像是同时铺设了传统油车车道和专用电车车道，车辆根据目的地接口支持情况各自通行，无需在中途强行拆装车体。

在互联网从 32 位地址向 128 位地址演进的数十年过渡期里，双栈是目前部署最广、业务无损兼容度最高的过渡方案。当代三大运营商宽带、主流手机蜂窝网络以及海外云机房节点普遍默认开启双栈接入。

## 操作系统如何选择 IPv4 还是 IPv6

双栈设备访问一个域名时，并不随机挑路，而是严格遵循解析协商与竞速回退逻辑：

1. **双记录并行解析**：客户端向 [DNS 域名解析系统](/dictionary/dns/) 发起查询时，通常会同时或先后请求目标域名的 `A` 记录（IPv4）和 `AAAA` 记录（IPv6）。若域名只返回其中一种记录，操作系统直接沿用对应协议栈建连。
2. **默认优先级排序**：若两者皆有，操作系统依据 RFC 6724 地址选择策略表，在拥有有效全球单播 IPv6 地址的前提下，通常将 IPv6 排在首位。
3. **Happy Eyeballs v2 快速竞速（RFC 8305）**：早期的顺序尝试机制一旦遇到 IPv6 路由黑洞，浏览器必须干等 TCP SYN 超时几十秒才会回退 IPv4。现代浏览器与系统库引入了 Happy Eyeballs 算法：优先发出 IPv6 握手包后，仅等待极短的错峰计时（通常约 250 毫秒）仍未收到响应，便立即并行发起 IPv4 握手，谁先返回 `SYN-ACK` 就沿用哪条连接并丢弃另一路。

## 代理链路中的三端协同与常见故障

在涉及代理客户端与中转节点的架构中，双栈链路涉及“本地设备 ↔ 代理入口 ↔ 代理出口 ↔ 目标站点”四个环节的协议匹配，任意一端配置残缺都会暴露异常：

- **半残缺本地 IPv6 拖累代理核心**：部分家用光猫下发了无效的 IPv6 地址或存在严重的国际方向丢包（典型表现见[手机热点正常但家庭宽带异常的原因](/guides/mobile-hotspot-works-broadband-fails/)）。对于不支持完整 Happy Eyeballs 的本地应用程序或底层代理内核，每次建连优先去撞失效的 IPv6 入口就会反复卡顿。
- **远端出口无 IPv6 栈**：若客户端配置了优先 IPv6 解析或把域名对应 `AAAA` 地址透传给仅具备纯 IPv4 网络的落地服务器，远端节点在发起出站请求时将直接报网络不可达。在开启 [TUN 虚拟网卡模式](/dictionary/tun-mode/) 接管系统全流量时，虚拟网卡若未分配或刻意拦截 IPv6 路由，浏览器又同时拿到了 `AAAA` 记录，也可能引发连接回退卡顿。因此，像 [Mihomo (Clash.Meta) 内核](/dictionary/mihomo/) 等客户端才专门提供 `ipv6: false` 开关，或允许用户按节点能力决定是否向本地系统返回 `AAAA` 查询结果。

## 排障测试方法与误区澄清

定位双栈环境下的慢加载故障，可以通过强制指定协议栈的 `curl` 命令对照握手耗时与回退过程：

```bash
# 观察默认双栈行为及 Happy Eyeballs 实际尝试的 IP 顺序
curl -vI --connect-timeout 5 https://www.cloudflare.com

# 分别锁定单栈对比 TTFB 与连通状态
curl -4 -o /dev/null -s -w "IPv4 connect:%{time_connect}s starttransfer:%{time_starttransfer}s\n" https://www.cloudflare.com
curl -6 -o /dev/null -s -w "IPv6 connect:%{time_connect}s starttransfer:%{time_starttransfer}s\n" https://www.cloudflare.com
```

对照两项输出中的 `time_connect` 即可直观看出本地 IPv6 握手是否明显滞后；把长期观察数据记入[网络稳定性记录](/tools/stability-log/)也能快速识别晚高峰单栈劣化。需要纠正的常见误区是“打开双栈或强制开启客户端 IPv6 就能让下载速度翻倍”：协议栈本身不创造带宽，只有当本地宽带的 IPv6 国际路由恰好避开了拥塞的 IPv4 出口，且目标站点与代理节点三端均具备通畅的 IPv6 路由时，开启双栈才能带来正向收益；否则精简回退至单栈 IPv4 反而更加稳妥。
