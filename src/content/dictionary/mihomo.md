---
order: 17
zhName: "Mihomo (Clash.Meta) 内核"
enName: "Mihomo Core"
group: "协议与客户端"
oneLiner: "目前桌面与移动端广泛使用的开源代理核心引擎，负责解析订阅规则、调度节点与处理流量。"
autoLinkKeywords: ["Mihomo"]
relatedTerms: []
relatedTools: ["brand-compare"]
relatedArticles: ["/guides/windows-client-compatibility-guide/"]
sources: ["IETF / IEEE 公开网络技术标准","机场神器参数整理与数学模型"]
updatedAt: "2026-12-16"
---

## 内核定位与客户端架构分层

**Mihomo（原 Clash.Meta）**是基于 Go 语言编写的开源跨平台代理核心引擎，继承并大幅扩展了传统 Clash 的 YAML 配置规范。在现代桌面与移动端生态中，用户日常接触的 Clash Verge Rev、FlClash、Clash Nyanpasu 或 Android 端的 CMFA 等软件，本质上只是负责托盘管理、节点列表渲染、配置切换与图表展示的图形外壳（GUI Frontend）；真正监听本地端口、解析分流规则、建立加密隧道并执行数据包转发的核心进程，是后台独立运行并通过本地 RESTful API（通常为 `127.0.0.1:9090` 或 Unix Socket）接受指令的 Mihomo 二进制内核。

把调度界面比作汽车驾驶舱里的中控屏，Mihomo 内核就是引擎盖下的发动机与变速箱。软件界面的配色或按钮不会改变任何传输速率，决定是否兼容新协议、分流匹配耗时多少毫秒以及高并发连接下内存是否稳定的，完全取决于底层运行中的内核版本与参数配置。

## 核心工作流：入站、嗅探、规则引擎与策略组

当本地应用产生网络请求时，Mihomo 内部会沿着一条清晰的流水线完成接管与调度：

1. **入站监听（Inbound Listeners）**：通过单一 `mixed-port` 同时兼容 HTTP 与 SOCKS5 系统代理请求，或在开启[TUN 虚拟网卡模式](/dictionary/tun-mode/)后直接从操作系统三层捕获全量 TCP/UDP 流量。
2. **协议嗅探（Sniffer）**：针对直接通过 IP 地址发起连接（例如浏览器内置 DoH 或虚拟网卡捕获到的裸 IP 包）导致域名信息丢失的情况，Sniffer 会主动提取 TLS 握手中的 `SNI` 字段、HTTP 请求头中的 `Host` 或 QUIC 初始报文域名，将其还原为完整域名再送入规则匹配，避免误判归属。
3. **规则引擎（Rule Engine）**：自上而下顺序评估配置中的 `rules` 列表，支持 `DOMAIN`、`DOMAIN-SUFFIX`、`DOMAIN-KEYWORD`、`GEOSITE`、`GEOIP`、`IP-CIDR`、`PROCESS-NAME` 等多种维度，最终落入指定策略组或末尾 `MATCH` 兜底规则。
4. **策略组与出站协议（Proxy-Groups & Outbound）**：策略组不仅支持手动切换（`select`），还能根据周期性 URL-Test 结果自动择优（`url-test`）、主备故障转移（`fallback`）或进行会话散列[负载均衡](/dictionary/load-balancing/)（`load-balance`）。在协议支持层面，Mihomo 原生集成了 [VLESS](/dictionary/vless/)（含 Reality 与 Vision 流控）、[Hysteria 2](/dictionary/hysteria2/)、[TUIC](/dictionary/tuic/)、[Trojan](/dictionary/trojan/)、[Shadowsocks](/dictionary/shadowsocks/) 以及 [WireGuard](/dictionary/wireguard/) 等现代传输协议。

## 内置 DNS 与 Fake-IP 机制

为了解决跨境访问中的 DNS 污染与额外解析延迟，Mihomo 内置了支持 `DoH`、`DoT` 与 `DoQ` 的分流式 [DNS](/dictionary/dns/) 解析器，并提供两种运行模式：

- **Redir-Host 模式**：内核先向配置的上游服务器真实查询域名对应的 IP，再依据 `GEOIP` 等规则决定走直连或代理。该模式兼容性最好，但每次建立连接前必须等待真实 DNS 响应，增加首包延迟。
- **Fake-IP 模式**：内核收到本地 DNS 查询后，不立刻等待上游解析结果，而是瞬间返回一个来自保留网段（默认为 `198.18.0.0/16`）的虚假内网 IP，同时把真实域名交给远端节点按规则异步解析。这种方式消除了本地 DNS 泄露风险并节省了一个往返 RTT，尤其适合 TUN 模式下的桌面与移动环境；但在遇到依赖真实 IP 校验的内网穿透工具、STUN 联机或本地局域网服务时，必须将相关域名列入 `fake-ip-filter` 跳过映射。

## 常见认知误区与排障核查

许多用户在导入新版订阅配置后遇到节点报错或无法解析，往往反复重装图形客户端甚至怀疑订阅失效，却忽略了**图形客户端版本与内置 Mihomo 内核版本并非同步更新**——例如服务端已升级为 VLESS Reality 或 Hysteria 2，而旧版内核根本不认识对应字段。此外，在规则顺序中将宽泛的 `GEOIP,CN,DIRECT` 放在未做域名识别的直连规则之前，会迫使内核先触发外部 DNS 查询才能判定国家代码，反而拖慢整体响应。

排查时可通过客户端内置日志或 `connections` 连接面板实时核查三项指标：目标流量命中的具体规则条目、最终出站节点名称以及本地内存占用情况。若发现跨平台兼容问题或内核异常，可对照[Windows 客户端兼容性指南](/guides/windows-client-compatibility-guide/)与[macOS 客户端与芯片架构指南](/guides/macos-client-and-chip-architecture/)确认所运行内核与系统架构（如 `amd64` 与 `arm64`）完全匹配。
