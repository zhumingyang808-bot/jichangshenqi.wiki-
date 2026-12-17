---
order: 18
zhName: "TUN 虚拟网卡模式"
enName: "TUN Virtual Network Interface"
group: "协议与客户端"
oneLiner: "在操作系统网络层创建虚拟网卡，接管不走系统代理设置的软件与命令行流量的转发模式。"
autoLinkKeywords: ["TUN模式","TUN虚拟网卡"]
relatedTerms: []
relatedTools: ["multi-device"]
relatedArticles: ["/guides/no-internet-after-closing-client/"]
sources: ["IETF / IEEE 公开网络技术标准","机场神器参数整理与数学模型"]
updatedAt: "2026-12-16"
---

## 技术定位与应用场景

**TUN 虚拟网卡模式（TUN Mode）**是一种工作在操作系统网络层（OSI 第三层，IP 层）的流量接管方式。客户端在系统内核中注册一块纯软件实现的虚拟网络适配器（如 Windows 下的 `WinTUN`、macOS 下的 `utun` 或 Android 系统提供的 `VpnService`），并修改主机路由表使出站 IP 数据包直接投递至该虚拟接口。

在传统“系统代理”模式下，代理软件只是在本地 `127.0.0.1` 开启一个 HTTP 或 SOCKS5 监听端口，由操作系统写入环境变量或系统注册表。浏览器虽然会主动读取这一配置，但大量终端命令行工具（如 `git`、`curl`、`ssh`、`pip`）、Docker 容器、桌面 AI 应用以及 UWP 商店软件或游戏客户端会完全忽略系统代理设置，导致出现“浏览器正常打开、命令行和桌面软件却全部超时”的割裂状况。TUN 模式通过从网卡层截获数据包，使所有未显式绕过的进程默认纳入统一分流管道。

## 三层封包接管与防环路机制

与按应用层连接转发的端口代理不同，TUN 虚拟网卡直接面向原始 IP 报文工作，其内部运转包含三个核心环节：

1. **路由接管与流量捕获**：开启 TUN 后，客户端或 [Mihomo](/dictionary/mihomo/) 等内核通常向系统注入更精细的覆盖路由（例如将 `0.0.0.0/0` 拆分为 `0.0.0.0/1` 与 `128.0.0.0/1`，或在 Linux/macOS 上利用策略路由 `auto-route`），使其优先级高于物理网卡的默认网关，从而把系统发出的 [TCP](/dictionary/tcp/)、[UDP](/dictionary/udp/) 与 ICMP 报文引导进虚拟网卡队列。
2. **协议栈重构（User-Space Stack）**：虚拟网卡读到的是裸 IP 数据包而非完整的 Socket 流。代理内核需借助 `gVisor` 或系统协议栈（`system` stack）在用户态完成 TCP 状态机重组与数据载荷提取，再依据域名嗅探或规则引擎交由远端代理隧道加密转发。
3. **DNS 劫持与防路由环路**：为了阻止应用绕过代理发起明文解析，TUN 模式常同时拦截发往 53 端口的 [DNS](/dictionary/dns/) 查询。更关键的是**防环路（Loop Prevention）**：由于代理内核自身向物理公网服务器发送的加密连接同样经过系统网络栈，一旦这些外发报文又被误路由回 TUN 虚拟网卡，就会产生死循环导致瞬间断网。为此，内核必须通过绑定物理出站接口（`interface-name`）、设置套接字标记（`fwmark` / `SO_BINDTODEVICE`）或添加直连服务器 IP 静态路由来强制自身流量绕开虚拟网卡。

## 与系统代理、网关透明代理的对比

在功能边界上，**系统代理**无需管理员或 root 权限、对内核协议栈零侵入、几乎不产生额外封装开销，但仅覆盖遵循系统代理规范的软件；**TUN 模式**实现了单机全进程接管（包含 UDP 转发与命令行工具），代价是需要系统级提权（Windows 常需配合服务模式 Service Mode）并在高吞吐下带来一定的用户态上下文切换 CPU 开销；而路由器端基于 `TPROXY` 或 `REDIRECT` 的**网关透明代理**则作用于整个局域网，无需终端设备各自安装客户端，但在移动外出时无法跟随生效。

## 部署风险与故障核查指标

开启 TUN 模式最常见的操作失误是**同时运行多个接管全网路由的虚拟网卡软件**——例如公司内网办公 VPN（如 [WireGuard](/dictionary/wireguard/) 或 Cisco AnyConnect）与代理客户端的 TUN 模式同时开启。两套虚拟网卡争夺默认路由优先级和 DNS 接管权，极易引发系统路由表冲突甚至彻底断网。另一个高频故障是客户端崩溃或未正常退出时未能恢复原先的默认网关与 DNS 地址，引发[关闭客户端后电脑无法上网](/guides/no-internet-after-closing-client/)的假性断网。

排查 TUN 状态是否健康，可通过具体系统命令验证：Windows 下运行 `route print` 或 `ipconfig /all` 检查虚拟适配器是否残留及默认跃点数分布；macOS 与 Linux 下通过 `ifconfig utun*`、`ip route show` 或 `netstat -rn` 核对默认路由指向与物理网关可达性；如需长时间稳定挂载桌面终端，可结合[Windows 长时间运行客户端注意事项](/guides/windows-long-running-proxy-client-notes/)定期检查虚拟网卡驱动及服务守护状态。
