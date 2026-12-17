---
order: 40
zhName: "HTTP/3 协议"
enName: "Hypertext Transfer Protocol Version 3 (RFC 9114)"
group: "传输层与安全协议"
oneLiner: "运行在 QUIC 传输层之上的第三代超文本传输协议，旨在降低弱网下的网页并发加载延迟。"
autoLinkKeywords: ["HTTP/3"]
relatedTerms: ["quic","https","cdn"]
relatedTools: ["bandwidth-converter"]
relatedArticles: ["low-latency-but-slow-loading"]
sources: ["IETF RFC 9114 (HTTP/3)"]
updatedAt: "2026-12-16"
---

## 三代 HTTP 传输承载的演进逻辑

**HTTP/3 协议**（正式规范为 IETF RFC 9114）是超文本传输协议的第三个主版本，它彻底脱离了长期依赖的 [TCP](/dictionary/tcp/) 传输层，转而将 HTTP 请求响应语义直接映射在基于 [UDP](/dictionary/udp/) 的 [QUIC](/dictionary/quic/) 协议之上。

回顾协议演进脉络：HTTP/1.1 受限于同一域名下浏览器最多建立约 6 条并发 TCP 连接及应用层响应排队；HTTP/2 通过在单条 TCP 连接内实施二进制分帧与多路复用解决了应用层排队，却把所有请求绑死在单条 TCP 序列中，一旦公网出现 1% 级别的丢包，内核态重传仍会卡住整条连接上的所有图片、样式表与接口响应。HTTP/3 的核心目标正是借助 QUIC 的独立流隔离能力，将这种“一损俱损”的队头阻塞从传输层彻底消除。同时，RFC 9114 简化了此前在 HTTP/2 中实际收益不佳的 Server Push（服务端推送）机制并将其设为可选或直接弃用，把更多优化重心放在了更可靠的预加载提示（如 `103 Early Hints`）与连接合并复用上。

## QPACK 压缩与服务发现机制

### 为什么 HTTP/2 的 HPACK 无法直接搬入 HTTP/3

HTTP/2 使用 HPACK 压缩重复的请求头与响应头，依靠严格按序到达的动态表状态同步解码上下文。然而在 HTTP/3 中，每个 HTTP 请求对应一条独立的 QUIC 双向流，不同流之间允许乱序抵达，若沿用强顺序依赖的动态表索引，先到的流就必须死等滞后流完成表项更新，这会重新引入变相的队头阻塞。

为此，RFC 9204 专门设计了 **QPACK** 头部压缩机制。QPACK 将静态常用头表与动态更新拆分开，并开辟两条专门的 QUIC 单向控制流分别传递编码器指令与解码器确认；当动态表项尚未在某条请求流抵达前完成确认时，编码器可以选择仅引用已确认条目或直接回退使用静态表和字面量编码，在保持高压缩比的同时避免流间相互等待。

### 浏览器如何发现并切换至 HTTP/3

由于早期公网无法假定所有服务器和中间网络都放行 UDP 443，[HTTPS](/dictionary/https/) 默认仍从 TCP 建立连接，再通过以下两种主要途径发现目标站点的 HTTP/3 能力：

1. **`Alt-Svc` 响应头发现**：服务端在常规 HTTP/2 响应中附带 `alt-svc: h3=":443"; ma=86400`，告知浏览器后续请求可以尝试通过同一端口的 UDP QUIC 升级为 HTTP/3。
2. **[DNS](/dictionary/dns/) `HTTPS` 记录（Type 65）预协商**：现代客户端在解析域名的同时查询 SVCB/`HTTPS` 资源记录，若其中直接包含 `alpn="h3"` 参数，浏览器无需等待首轮 TCP 请求返回，首次访问即可并行发起 QUIC 握手与 TCP 竞速（Happy Eyeballs）。

## 代理链路中的角色与常见误解

| 协议版本 | 底层传输 | 头部压缩方案 | 弱网多资源并发加载特点 |
| :--- | :--- | :--- | :--- |
| HTTP/1.1 | 多条 TCP + TLS | 无（纯文本明文头） | 并发受限于连接数，首部冗余流量大 |
| HTTP/2 | 单条 TCP + TLS | HPACK | 复用高效，但丢包会拖慢全部并行流 |
| HTTP/3 | 单条 QUIC (UDP) | QPACK | 丢包仅影响对应资源流，建连与迁移更快 |

在使用网络代理软件时，存在一个高频误区：部分用户以为必须在服务端配置面板购买或开启“HTTP/3 专属协议”，浏览器才能通过 HTTP/3 访问海外网站。实际上，**浏览器与目标网站之间的 HTTP/3 是端到端应用层协商**；而在常见代理架构下，浏览器通常先经由本地 HTTP/SOCKS5 入站将 TCP 流量交给代理内核，代理节点再自行决定与目标网站服务器建立 HTTP/2 还是 HTTP/3 连接（若代理客户端拦截了浏览器的 QUIC 出站或节点出口禁用了 UDP 443，浏览器会自动无缝回退至 HTTP/2）。真正与代理协议直接相关的场景，是以 HTTP/3 语义作为外层伪装载体的代理协议（例如 [Hysteria 2](/dictionary/hysteria2/)）。

需要验证访问 [CDN](/dictionary/cdn/) 或源站时是否实际命中 HTTP/3，可打开浏览器开发者工具 Network 面板勾选显示 `Protocol` 列，观察主流资源是否标示为 `h3`；在命令行环境则可运行 `curl -I --http3-only https://example.com` 或通过 `dig HTTPS example.com` 核对 DNS 是否下发了 `h3` 参数。若发现本应支持 HTTP/3 的站点始终回退到 `h2`，应检查本地代理客户端规则是否屏蔽了目标 UDP 443 端口，或参照[网络延迟低但网页加载慢的原因](/guides/low-latency-but-slow-loading/)进一步排查。
