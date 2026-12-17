---
order: 43
zhName: "WebSocket 双向通信协议"
enName: "The WebSocket Protocol (RFC 6455)"
group: "传输层与安全协议"
oneLiner: "在单条 TCP 连接上实现浏览器与服务器全双工持久通信的网络协议。"
autoLinkKeywords: ["WebSocket"]
relatedTerms: ["tcp","tls","cdn"]
relatedTools: ["stability-log"]
relatedArticles: ["claude-ai-office-network-conditions"]
sources: ["IETF RFC 6455 (The WebSocket Protocol)"]
updatedAt: "2026-12-16"
---

## 从半双工请求到全双工持久通道

**WebSocket 双向通信协议**（RFC 6455）是一种构建在单条 [TCP 传输控制协议](/dictionary/tcp/) 连接之上的应用层协议，允许客户端与服务器在完成一次协议协商后，无需反复发起请求即可随时同时向对方推送消息。早期浏览器若想实现股票行情刷新或在线聊天，只能依赖短轮询（每隔一两秒重发 HTTP 请求）或长轮询，每次都要携带数百字节重复的 Cookie 与 Header；而 WebSocket 犹如把原本一问一答的对讲机升级为保持接通的双向电话线，极大降低了实时交互的信令开销。

实际使用中常见的协议前缀包括明文 `ws://`（默认 80 端口）与基于 [TLS 传输层安全协议](/dictionary/tls/) 加密的 `wss://`（默认 443 端口）。在公网环境及现代浏览器安全策略下，绝大多数应用均要求部署 `wss://` 通道，既防止中间网关篡改帧内容，也能顺利穿过企业与公共 WiFi 对非加密端口的拦截。

## 握手升级与帧结构解析

WebSocket 的巧妙之处在于它直接复用标准 HTTP 端口完成“借壳升级”，整个生命周期分为握手阶段与帧传输阶段：

1. **HTTP/1.1 协议切换握手**：客户端向服务器发送常规 HTTP `GET` 请求，但附带 `Upgrade: websocket`、`Connection: Upgrade`、随机生成的 `Sec-WebSocket-Key` 及协议版本头 `Sec-WebSocket-Version: 13`。服务器校验通过后，将原 Key 拼接标准 GUID 字符串计算 SHA-1 并 Base64 编码为 `Sec-WebSocket-Accept`，回传状态码 `101 Switching Protocols`。自此以后，同一条底层 TCP 套接字彻底脱离 HTTP 语义，进入二进制帧通信模式。
2. **轻量帧头与控制帧**：RFC 6455 的每个数据帧头部最低仅占 2 字节，包含操作码 `Opcode`（如 `0x1` 文本帧、`0x2` 二进制帧、`0x8` 关闭、`0x9` Ping 与 `0xA` Pong 心跳帧）及载荷长度。按规范要求，客户端发往服务端的所有载荷必须附加 4 字节随机掩码（Masking Key）进行异或混淆，用于防止老旧透明缓存代理误把伪造载荷解析为下一条 HTTP 响应（缓存投毒）；反向从服务端发往客户端的数据则不设掩码。在 HTTP/2 场景下，RFC 8441 也允许借助 `EXTENDED CONNECT` 在单个流内复用 WebSocket 隧道。

## 在线 AI 流式输出与反向代理穿透中的角色

WebSocket 在现代互联网中承担着两大典型任务。在实时协同文档、高频交易面板以及部分在线 AI 办公界面中（参见[Claude 与在线AI办公的网络使用条件](/guides/claude-ai-office-network-conditions/)），长连接稳定性直接关系到交互连续性：一旦中间链路抖动导致 `101` 长连接断开或心跳超时，页面就会表现为“回答输出到一半突然报错中断”，而另一部分流式网页则改用单向推送的 SSE（Server-Sent Events）。

另一方面，在 [VMess 传输协议](/dictionary/vmess/) 与 [VLESS 传输协议](/dictionary/vless/) 等代理传输配置中，WebSocket（常搭配 TLS 构成 WS+TLS）长期被用于承载穿透流量。因为它的握手请求完全符合标准 HTTPS 语法，Nginx 反向代理与 [CDN 内容分发网络](/dictionary/cdn/) 均原生支持将特定 URL 路径的 `Upgrade: websocket` 流量无缝转发至后端监听进程，从而借用标准 443 端口与边缘节点完成流量中转。

## 性能开销与使用误区

与裸 TCP 直连相比，WebSocket 并非“加速器”：它多出一次 HTTP 升级握手 RTT，且客户端发送方向每帧都要经过 4 字节掩码异或计算与帧头封装，因此在同等良性直连链路上，其极限吞吐率与 CPU 能效通常略低于原生 TCP 或 [HTTP/3 协议](/dictionary/http3/)。它的价值在于**防火墙及 CDN 兼容性**，而非无条件提升下载速度。此外，公网反向代理和负载均衡器普遍设有空闲超时阈值（例如 Nginx 默认 `proxy_read_timeout 60s`），若应用未按时发送 Ping/Pong 保活帧，连接便会被静默断开。日常诊断时可借助 `curl` 检查握手响应头是否返回 `101`：

```bash
curl -i -N \
  -H "Connection: Upgrade" \
  -H "Upgrade: websocket" \
  -H "Sec-WebSocket-Version: 13" \
  -H "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==" \
  https://echo.websocket.events
```

观察多时段长连接掉线频率时，配合[网络稳定性记录](/tools/stability-log/)能够更清晰区分是本地宽带中断还是远端节点空闲断流。
