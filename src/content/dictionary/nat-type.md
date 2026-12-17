---
order: 45
zhName: "NAT 类型与穿透限制"
enName: "NAT Filtering & Mapping Behavior (RFC 4787)"
group: "传输层与安全协议"
oneLiner: "描述网关在进行地址端口转换时，对外部主机主动发回 UDP 数据包的映射与放行严格程度。"
autoLinkKeywords: ["NAT类型"]
relatedTerms: ["nat","udp","public-ip"]
relatedTools: ["multi-device"]
relatedArticles: ["network-issues-after-router-replacement"]
sources: ["IETF RFC 4787 (NAT Behavioral Requirements for Unicast UDP)"]
updatedAt: "2026-12-16"
---

## 映射与过滤行为：理解 NAT 类型的两个维度

**NAT 类型与穿透限制**衡量的是网关在执行 [NAT 网络地址转换](/dictionary/nat/) 时，针对非连接发起方的外部 [UDP 用户数据报协议](/dictionary/udp/) 数据包采取何种分配与放行策略。早期业界习惯沿用 RFC 3489 的四级分类（俗称 NAT1 至 NAT4），但 IETF 在 RFC 4787 中指出了早期命名过于笼统的缺陷，将其拆解为两个独立维度：**映射行为（Mapping，决定内网主机向不同目标发包时是否复用同一个公网映射端口）** 与 **过滤行为（Filtering，决定外部哪些主机有权通过该映射端口把数据传回内网）**。

| 传统俗称 | 经典分类名 | RFC 4787 映射行为 | RFC 4787 过滤行为 | P2P 穿透难度 |
| --- | --- | --- | --- | --- |
| NAT1 | Full Cone（全锥型） | 终点独立映射（EIM） | 终点独立过滤（EIF），任何外网主机均可回传 | 极易穿透 |
| NAT2 | Restricted Cone（受限锥型） | 终点独立映射（EIM） | 仅允许曾向其发包的外网 IP 回传 | 较易穿透 |
| NAT3 | Port Restricted Cone（端口受限锥型） | 终点独立映射（EIM） | 仅允许曾向其发包的外网 IP 且指定端口回传 | 需双方同步打洞 |
| NAT4 | Symmetric（对称型） | 终点相关映射（EDM），换目标即换端口 | 地址与端口双重受限（APDF） | 难以直接打洞 |

如果把锥型 NAT 比作公司前台登记了一个固定分机号：只要分机号不变（EIM），朋友就能尝试拨入；而对称型 NAT（NAT4）相当于你每给不同城市的人拨一次电话，前台就临时给你换一个全新分机号，第三方协调服务器根本无法把你真实的下次端口告诉另一位联机伙伴。

## UDP 打洞机制与 STUN/TURN 穿透

由于 TCP 协议依赖严格的三次握手状态机且多由客户端主动连向公网服务端，NAT 类型主要影响需要两端内网设备直接互连的场景。在 P2P 语音、远程协助或主机联机中，通常依赖 STUN 与 ICE 框架完成穿透：

1. 内网主机 A 和 B 分别向拥有 [公网 IP 地址](/dictionary/public-ip/) 的 STUN 服务器发包，测出各自被网关转换后的外部 `IP:Port` 及当前 NAT 映射规律。
2. 当双方至少有一方不是对称型 NAT（即符合 Endpoint-Independent Mapping）时，两台终端通过协调服务器交换探测到的外网映射端口，并同时向对方的公网映射端口发送 UDP 试探包（俗称“UDP 打洞”），在各自网关防火墙上提前打开放行记录，随后即可建立直连通道。
3. 一旦通信双方**同时**处于对称型 NAT（NAT4）之下，STUN 探测到的端口与实际向对方发包时新分配的端口不再一致，打洞大概率失败，通信只能退回至由公网 TURN 服务器中转转发，直接推高延迟并消耗中转带宽。

## 对联机游戏、WebRTC 与代理协议的差异化影响

不同网络应用对 NAT 类型的敏感度截然不同。任天堂 Switch、PlayStation 联机对战、BT 下载做种以及浏览器 WebRTC 点对点音视频通话高度依赖锥型 NAT，处于 NAT4 时往往导致无法加入房主大厅或语音持续中继卡顿；同时，若家庭宽带由光猫路由模式再串联一台路由器构成双重 NAT（参考[更换路由器后网络异常如何检查](/guides/network-issues-after-router-replacement/)），原本的 NAT1/NAT2 常常被恶化为端口受限甚至对称型。

相比之下，日常网页浏览以及使用传统代理客户端访问服务器时，通信模型是“本地终端主动向外网固定节点端口发起出站请求”，并不要求陌生第三方主动向内网打洞回连，因此即便本地宽带测试显示为 NAT3 或 NAT4，也不会降低代理吞吐或导致网页白屏；只有使用部分基于 UDP 的点对点组网工具（例如特定自组网场景下的 [WireGuard 协议](/dictionary/wireguard/) 互连）时，穿透难度才会显现。多设备家庭同时开展联机与高并发下载时，可结合[多设备流量分配](/tools/multi-device/)合理评估网关负载。

## 检测方式与调优边界

在电脑上可以使用开源 STUN 客户端工具或系统网络检测页直接验证当前网关的映射与过滤组合行为：

```bash
# 使用 stunclient 检测本机所处 NAT 的映射（Mapping）与过滤（Filtering）行为
stunclient stun.l.google.com 19302 --mode full
```

优化本地环境时应认清边界：如果光猫改桥接、主路由开启全锥型 NAT（Full Cone）或正确配置 UPnP 后仍测出 NAT3/NAT4，多半是因为上级宽带处于运营商级 CGNAT 池中——本地设备无法越权修改运营商城域网网关的随机端口分配策略，此时向运营商申请独立公网 IPv4 或在支持端改用 IPv6 直连才是根本出路。
