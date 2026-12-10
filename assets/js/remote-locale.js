/* Remote Wiki locale. Protocol values are localized for display only. */
(()=>{
'use strict';
const translations={
  "Vanilla+ Wiki · 远程联机架构与协议规范": "Vanilla+ Wiki · Remote multiplayer architecture and protocol",
  "Wiki 首页": "Wiki home",
  "协议参数": "Protocol parameters",
  "重建与验收": "Rebuild & validation",
  "远程联机架构": "Remote multiplayer",
  "基于 QUIC 的双栈 P2P 通信 · 不依赖专属信令服务器": "Dual-stack P2P over QUIC · No dedicated signaling server",
  "端到端直连": "Direct peer-to-peer",
  "通信拓扑": "Network topology",
  "受限网络": "Restricted",
  "交换角色": "Swap roles",
  "房主 · Host": "Host",
  "原版多人世界": "Vanilla multiplayer world",
  "本地 TCP": "Local TCP",
  "通信引擎": "Network engine",
  "· 可选探测": "· Optional discovery",
  "仅发现公网端点，不转发游戏数据": "Discovers public endpoints; does not relay game data",
  "手动交换 CML1 凭证": "Manual CML1 credential exchange",
  "P2P 直连隧道": "Direct P2P tunnel",
  "成员 · Guest": "Guest",
  "加入多人世界": "Join a multiplayer world",
  "游戏数据通道": "Game data path",
  "凭证交换": "Credential exchange",
  "地址探测（独立于游戏通道）": "Address discovery (separate from game traffic)",
  "P2P 已连接 · IPv4": "P2P connected · IPv4",
  "原理模拟 · 非实时网络检测": "Simulation · Not a live network test",
  "连接流程": "Connection flow",
  "重置": "Reset",
  "播放演示": "Play demo",
  "收集地址": "Discover addresses",
  "生成凭证": "Generate credentials",
  "交换凭证": "Exchange credentials",
  "UDP 打洞": "UDP hole punching",
  "QUIC 握手": "QUIC handshake",
  "游戏联机": "Play together",
  "本地 TCP 代理": "Local TCP proxy",
  "成员连接本地代理，游戏数据通过 QUIC 隧道传至房主原版 TCP 端口。游戏自身无需理解 QUIC。": "The guest connects to its local proxy. Game data travels through the QUIC tunnel to the host's original TCP port. Terraria itself does not need to understand QUIC.",
  "技术组成": "Technology stack",
  "网络与传输": "Networking & transport",
  "可靠、加密的点对点数据流": "Reliable, encrypted peer-to-peer streams",
  "双向探测，尝试穿透入站限制": "Bidirectional probes to attempt NAT traversal",
  "发现公网映射及双栈候选地址": "Public mappings and dual-stack address candidates",
  "Android 绑定可用网络，PC 使用系统路由": "Android binds available networks; PC uses system routing",
  "桥接原版 Terraria TCP 协议": "Bridges the original Terraria TCP protocol",
  "安全与恢复": "Security & recovery",
  "QUIC 加密与凭证证书验证": "QUIC encryption and credential certificate validation",
  "认证 UDP 探测封包": "Authenticates UDP probe packets",
  "CML1 地址、证书与随机认证参数": "CML1 addresses, certificates and random authentication parameters",
  "私有目录保存凭证和会话私钥": "Stores credentials and session private keys in private storage",
  "心跳维持，意外断线后尝试重新握手": "Keepalive and renewed handshakes after unexpected disconnection",
  "工程实现": "Implementation",
  "Android ARM64 独立通信引擎": "Standalone Android ARM64 network engine",
  "电脑端联机工具": "Desktop multiplayer utility",
  "启动器调用原生引擎": "Launcher invokes the native engine",
  "尽可能保持通信进程运行": "Keeps the communication process alive on a best-effort basis",
  "局域网房间发现辅助机制": "Auxiliary LAN room discovery",
  "已通过 Wi-Fi、移动数据、正反向联机、后台清理后重连及规则模式 VPN 测试。当前仅验证双端联机；严格 NAT 或 UDP 被阻断时仍可能失败，不含 TURN 中继。切换网络后可能需要交换新凭证；自动重连受原凭证有效期限制。": "Wi-Fi, mobile data, both role directions, reconnection after background cleanup, and rule-based VPN mode have passed user testing. Only two endpoints have been validated. Strict NAT or blocked UDP may still prevent connection; no TURN relay is implemented. Switching networks may require exchanging new credentials. Reconnection is limited by the original credentials' expiry.",
  "网络协议规范": "Network protocol specification",
  "源码基线 · Android V1.18.1 / PC V1.18 · 98 项参数与字段": "Source baseline · Android V1.18.1 / PC V1.18 · 98 parameters and fields",
  "下载 Markdown": "Download Markdown",
  "全部展开": "Expand all",
  "全部折叠": "Collapse all",
  "版本与架构": "Versions & architecture",
  "6 项": "6 fields",
  "本规范以 Android V1.18.1 与 PC V1.18 的实际交付源码为基线，而不是早期信令服务器版本。目标是记录可重建、可互操作的行为；不保证所有 NAT 环境可直连。源代码和跨端测试仍是最终验证依据。": "This specification uses the delivered Android V1.18.1 and PC V1.18 source code, not the earlier signaling-server version. It documents reproducible, interoperable behavior; direct connectivity is not guaranteed in every NAT environment. Source code and cross-endpoint tests remain the final authority.",
  "参数 / 字段": "Parameter / field",
  "基线值": "Baseline value",
  "说明": "Notes",
  "网络与端口": "Networking & ports",
  "13 项": "13 fields",
  "默认端口可以通过引擎参数覆盖，但双方凭证必须记录真实可达端点。房主本地 TCP 与成员代理均使用回环地址；公网只承载 UDP 隧道。": "Default ports can be overridden through engine options, but credentials must contain reachable endpoints. The host's local TCP and the guest proxy both use loopback; only the UDP tunnel traverses the public network.",
  "打洞、STUN 与连接时间": "Hole punching, STUN & timing",
  "23 项": "23 fields",
  "打洞脉冲 350 ms 是实现参数，不是 QUIC 标准。初始阶段每个兼容候选发送一次 P；选定路径后继续发送空 P 保活。应答与提名可能增加实际报文数。当前 Go 保活循环会对 target 和 peer 分别发送空 P（两者相同时可能重复）；PC 在两者不同才额外发送。2.86 Hz 是脉冲频率，不是总包速率。": "The 350 ms pulse is an implementation parameter, not a QUIC standard. Initially one P is sent to each compatible candidate per pulse; empty P packets continue as keepalive after path selection. Replies and nominations may increase actual packet counts. Go sends empty P packets separately to target and peer (possibly twice if equal); PC sends the extra packet only if they differ. 2.86 Hz is the pulse frequency, not the total packet rate.",
  "QUIC 传输与分流": "QUIC transport & demultiplexing",
  "所有数据使用同一个已完成打洞的 UDP Socket。C / S 只是 QUIC 客户端与服务端方向，不等于房主 / 成员。": "All data uses the same UDP socket that completed hole punching. C / S indicate QUIC client/server direction, not game host/guest roles.",
  "CML1 凭证与认证": "CML1 credentials & authentication",
  "17 项": "17 fields",
  "凭证必须通过可信渠道手动交给预期对端。Base64URL 不是加密；双方 nonce 可被拿到凭证的人读取。TLS 证书与 HMAC 不等于账号认证。": "Share credentials manually with the intended peer over a trusted channel. Base64URL is not encryption; anyone holding the credentials can read the nonces. TLS certificates and HMAC do not constitute account authentication.",
  "自定义 UDP 封包与握手": "Custom UDP framing & handshake",
  "所有自定义封包字段为字节序列；没有额外长度字段，使用 UDP 数据报边界。固定头开销 21 Bytes，不包括 UDP/IP 头。": "All custom packet fields are byte sequences. There is no extra length field; UDP datagram boundaries delimit the message. Fixed overhead is 21 bytes, excluding UDP/IP headers.",
  "UDP payload · 固定头 21 B": "UDP payload · 21 B fixed header",
  "可变": "Variable",
  "会话持久化与重连": "Session persistence & reconnection",
  "9 项": "9 fields",
  "自动重连恢复的是通信隧道，不是被系统终止的 Terraria 游戏世界，也不保证旧 TCP 流无缝迁移。原网络地址改变时重新交换凭证是当前设计允许的行为。": "Automatic reconnection restores the tunnel, not a Terraria world terminated by the OS, and does not guarantee seamless migration of old TCP streams. Exchanging fresh credentials after a network address change is expected in this design.",
  "没有匹配的参数，尝试其他关键词。": "No matching parameters. Try another keyword.",
  "实现原则与验收范围": "Implementation & validation scope",
  "连接顺序": "Connection sequence",
  "双方收集候选地址 → 生成各自凭证 → 手动交换 → HMAC 双向 P/A 探测 → 成员 N、房主 K → 在选定 Socket 上建立双向 QUIC 连接 → HELO/OK → 成员本地 TCP 代理接受游戏连接 → JOIN/OK → 原始游戏数据。": "Both peers collect candidates → generate credentials → exchange manually → authenticated HMAC P/A probes → guest N, host K → establish QUIC in both directions on the selected socket → HELO/OK → guest local TCP proxy accepts a game connection → JOIN/OK → raw game data.",
  "同一 Socket 原则": "Same-socket requirement",
  "STUN、初次探测及 QUIC 必须复用同一个候选 Socket；Android 关闭未选中 Socket。初次探测只向地址族兼容的候选发送，认证来源也可加入目标集合。连接后仅接受选定端点的 QUIC 数据。": "STUN, initial probes and QUIC must reuse the same candidate socket. Android closes unselected sockets. Initial probes target only compatible address families; authenticated source addresses may be added to the target set. After connection, QUIC data is accepted only from the selected endpoint.",
  "证书与身份边界": "Certificates & identity boundaries",
  "每端创建自己的临时 CA 与叶证书，交换的是 CA 公钥证书，不是私钥；出站 TLS 信任对端 CA 并验证名称。入站 TLS 不强制客户端证书，双方通过外层 HMAC 和手动凭证关联认证。切勿公开真实凭证、会话私钥或缓存。": "Each peer creates a temporary CA and leaf certificate. The exchanged credential contains the public CA certificate, not its private key. Outbound TLS trusts the peer CA and verifies its name. Inbound TLS does not require a client certificate; the outer HMAC and manually exchanged credentials provide peer association. Never publish real credentials, session private keys or caches.",
  "可复现与兼容": "Reproducibility & compatibility",
  "协议字段、magic、ALPN、密钥派生、字节顺序、角色及状态机必须一致。端口和超时是实现默认值，可在兼容范围内配置。重建时先测 Go/Python 封包一致性，再测 IPv4/IPv6、双方角色、真实游戏桥接与恢复。": "Protocol fields, magic, ALPN, key derivation, byte order, roles and state machines must match. Ports and timeouts are configurable implementation defaults. When rebuilding, first test Go/Python packet compatibility, then IPv4/IPv6, both roles, real game bridging and recovery.",
  "验收边界": "Validation boundaries",
  "用户报告：Wi-Fi 与移动数据分别测试成功，双向角色联机、原网络清理后台后重连、主动断开、规则模式 VPN 均正常；未独立确认所有网络实际使用的地址族、严格双 NAT、双方同时重启、长时间压力或多成员。Wi-Fi 生成凭证再切移动数据可能失败，符合当前限制。": "User reports confirm Wi-Fi and mobile data separately, both role directions, reconnection after background cleanup on the original network, explicit disconnect, and rule-based VPN mode. The address family used in every network, strict dual NAT, simultaneous restart, long-term stress and multiple guests were not independently verified. Credentials generated on Wi-Fi may fail after switching to mobile data, as expected.",
  "历史方案": "Historical approaches",
  "早期 DDNS、中心化房间号信令和 Termux/Python Android 原型仅为实验阶段；最终 Android 端不依赖 Termux 运行。PC 仍使用 Python。": "DDNS, centralized room-code signaling, and the Termux/Python Android prototype were experiments. The final Android engine does not require Termux at runtime. PC still uses Python.",
  "源码溯源与标准": "Source provenance & standards",
  "本次读取的源码交付包 SHA-256（不是 APK 哈希）。": "SHA-256 of the source ZIP archives used for the baseline, not APK hashes.",
  "原演示 · Vanilla_P2P_Demo.zip": "Original demo · Vanilla_P2P_Demo.zip",
  "（自定义提名，不是完整 ICE）": "(custom nomination, not full ICE)",
  "Terraria Vanilla+ · Cain · 远程联机技术演示": "Terraria Vanilla+ · Cain · Remote multiplayer demo",
  "Material 3 Expressive 设计参考": "Material 3 Expressive design reference",
  "· 离线 HTML": "· Offline HTML",
  "Vanilla+ P2P 远程联机架构、CML1 协议规范和交互式技术演示": "Vanilla+ P2P remote multiplayer architecture, CML1 protocol specification and interactive demo",
  "切换深浅色模式": "Toggle color theme",
  "页面导航": "Page navigation",
  "通信架构演示": "Network architecture demo",
  "模拟网络环境": "Simulated network environment",
  "选择连接阶段": "Select connection stage",
  "搜索协议参数": "Search protocol parameters",
  "搜索参数、端口或协议…": "Search parameters, ports or protocols…",
  "封包字段结构": "Packet field layout",
  "切换语言": "Switch language",
  "返回 Wiki": "Return to Wiki",
  "中文": "English"
};
const rows=[
  [
    "Android engine",
    "Go 1.24.0 / quic-go v0.59.0 (go.mod declaration)",
    "ARM64; Java launches a subprocess; WebView JavaScript Bridge controls it; Foreground Service provides best-effort keepalive."
  ],
  [
    "PC engine",
    "Python / aioquic / cryptography",
    "Dependency versions are not pinned in the delivered archive; record tested versions when rebuilding."
  ],
  [
    "Architecture",
    "P2P + QUIC + TCP Proxy",
    "Unmodified game TCP; host/guest roles are interchangeable; both peers attempt QUIC client and server connections."
  ],
  [
    "Signaling",
    "Manual exchange of full CML1 credentials",
    "No dedicated signaling server or required DDNS; STUN is optional external address discovery, not a relay."
  ],
  [
    "Capacity",
    "1 remote guest / 1 active game TCP bridge per peer",
    "Limited by the busy lock; not the vanilla Terraria world player limit."
  ],
  [
    "Path model",
    "IPv4 / IPv6 dual stack; one selected UDP path",
    "Parallel candidate probing is not QUIC multipath aggregation; both QUIC connection directions may coexist."
  ],
  [
    "P2P UDP listening port",
    "17801",
    "Android / PC --udp-port; the external mapped port may differ."
  ],
  [
    "Terraria host TCP",
    "7777",
    "127.0.0.1:7777; --game-port."
  ],
  [
    "Guest local TCP proxy",
    "17777",
    "127.0.0.1:17777; --local-port; used to join the game."
  ],
  [
    "LAN discovery port",
    "UDP 8888",
    "Sent to 127.0.0.1; not broadcast over the Internet."
  ],
  [
    "LAN room broadcast interval",
    "1 second",
    "Android guest enables --discover automatically; PC requires explicit --discover."
  ],
  [
    "LAN discovery magic",
    "1010 (uint32 LE)",
    "Followed by the uint32 LE game proxy port, two .NET-style short strings (one-byte length in this implementation), and an 11-byte suffix. Android names: Cain Room Link / Cain Android; suffix 68 10 01 00 00 00 00 04 00 00 00; PC reuses the quic_test.py template."
  ],
  [
    "Maximum candidate addresses",
    "16",
    "Deduplicated ip + port pairs; PC reserves one local candidate slot for STUN."
  ],
  [
    "Maximum Android candidate sockets",
    "8",
    "A separate UDP socket is bound to each physical network address."
  ],
  [
    "Dynamic target limit",
    "32",
    "Per Android / PC socket; includes source addresses discovered from authenticated probes."
  ],
  [
    "Valid port range",
    "1–65535",
    "Both CLI and credential validation."
  ],
  [
    "PC socket",
    "AF_INET6 ::, IPV6_V6ONLY=0",
    "Falls back to AF_INET 0.0.0.0 on failure; IPv4 targets use IPv4-mapped addresses on the dual-stack socket."
  ],
  [
    "Android network binding",
    "ConnectivityManager + android_setsocknetwork",
    "Wi-Fi / Cellular / Ethernet with INTERNET capability; excludes VPN; passes NetworkHandle and binds the fd via NDK."
  ],
  [
    "Address filtering",
    "Public IPv6 / public IPv4 / RFC1918 IPv4",
    "Excludes ULA, link-local, loopback and virtual VPN interfaces. Android may bind a local CGNAT address for STUN but does not advertise it directly. PC uses OS routing and is not guaranteed to bypass VPN."
  ],
  [
    "UDP hole-punch interval",
    "350 ms",
    "Send immediately, then once per pulse."
  ],
  [
    "UDP hole-punch frequency",
    "Approx. 2.86 Hz",
    "1000 / 350; per candidate per pulse."
  ],
  [
    "Probes per round",
    "Approx. 58 per candidate",
    "Theoretical count in 20 seconds including immediate send; scheduling, failures or early success alter the count."
  ],
  [
    "Initial UDP probe timeout",
    "20 seconds",
    "--timeout accepts 5–600 seconds; automatic reconnection uses fixed 20-second rounds."
  ],
  [
    "STUN discovery timeout",
    "2.5 seconds",
    "Starts after server address resolution; excludes DNS time."
  ],
  [
    "STUN request retry interval",
    "450 ms",
    "Send the same transaction ID to resolved servers on each round."
  ],
  [
    "STUN DNS lookup timeout",
    "3 seconds",
    "IPv4 DNS results only; at most 2 results per server."
  ],
  [
    "STUN server 1",
    "stun.cloudflare.com:3478",
    "Built into the source; availability depends on the network."
  ],
  [
    "STUN server 2",
    "stun.l.google.com:19302",
    "Built into the source; availability depends on the network."
  ],
  [
    "STUN mapping maintenance interval",
    "10 seconds",
    "Only while waiting for manual exchange; stops before path selection and does not refresh published credentials."
  ],
  [
    "QUIC per-direction connection timeout",
    "25 seconds",
    "Go dial context / HandshakeIdleTimeout; PC wait_connected."
  ],
  [
    "QUIC overall connection limit",
    "35 seconds",
    "After path confirmation, wait for at least one usable QUIC connection authenticated by HELO."
  ],
  [
    "QUIC keepalive interval",
    "5 seconds",
    "Go KeepAlivePeriod; PC's outgoing connection pings each round, waits for the response, then sleeps."
  ],
  [
    "PC QUIC ping timeout",
    "10 seconds",
    "Timeout closes the outgoing connection; the incoming direction has no separate identical ping loop."
  ],
  [
    "QUIC idle timeout",
    "30 seconds",
    "Configured on both peers."
  ],
  [
    "Connection liveness check interval",
    "2 seconds",
    "Continue while at least one QUIC connection remains alive."
  ],
  [
    "Automatic reconnection interval",
    "2 seconds",
    "Wait after a failed round, then start the next round."
  ],
  [
    "Host local TCP connection timeout",
    "5 seconds",
    "Connect to 127.0.0.1:7777 (default)."
  ],
  [
    "Application handshake timeout",
    "8 seconds",
    "HELO / JOIN and OK / NO; Go uses a stream deadline, PC a read timeout."
  ],
  [
    "Android probe read polling",
    "100 ms",
    "Per candidate socket; probe receive buffer 2048 B, event queue 256."
  ],
  [
    "PC probe receive error backoff",
    "50 ms",
    "Prevents a tight OSError loop; probe receive buffer 2048 B."
  ],
  [
    "PC TCP close wait",
    "2 seconds",
    "close_tcp; ignores timeout."
  ],
  [
    "Android service check",
    "1 second",
    "Foreground service monitors engine state; cannot guarantee survival of OS cleanup."
  ],
  [
    "Encryption protocol",
    "TLS 1.3",
    "QUIC handshake; Go MinVersion TLS13."
  ],
  [
    "Android initial QUIC packet size",
    "1200 Bytes",
    "InitialPacketSize; not an absolute limit for all QUIC packets. Outer framing adds 21 B (a 1200 B QUIC datagram becomes a 1221 B UDP payload)."
  ],
  [
    "PC QUIC maximum datagram size",
    "1200 Bytes",
    "max_datagram_size."
  ],
  [
    "Android path MTU discovery",
    "Disabled",
    "DisablePathMTUDiscovery=true."
  ],
  [
    "Android maximum incoming bidirectional streams",
    "16",
    "MaxIncomingStreams; PC does not explicitly set the same limit."
  ],
  [
    "Android incoming unidirectional streams",
    "Disabled",
    "MaxIncomingUniStreams=-1."
  ],
  [
    "Android demultiplexing queue capacity",
    "512 packets per direction",
    "Two logical channels, each buffered; drop packets when full."
  ],
  [
    "Android UDP demultiplexing receive buffer",
    "65535 B",
    "mux.read."
  ],
  [
    "PC game stream copy block",
    "65536 B",
    "quic_test.py pump; bidirectional TCP/QUIC copying."
  ],
  [
    "ALPN",
    "cain-manual-link-v1",
    "Must match for interoperability; do not use old test ALPN values."
  ],
  [
    "TLS verification name / SNI",
    "cain-test.local",
    "Used only for certificate verification, not DNS routing."
  ],
  [
    "PC QUIC Retry",
    "true",
    "QuicServer(retry=True); Go does not explicitly set the same option."
  ],
  [
    "Stream protocol",
    "HELO → OK; JOIN → OK / NO",
    "Bidirectional stream creation on one connection; proxy available only after at least one authenticated connection is ready."
  ],
  [
    "Protocol version",
    "CML1 / JSON v=1",
    "V1.18 requires nonempty candidates. Despite the retained CML1 prefix, earlier single-address credentials are incompatible."
  ],
  [
    "Encoding",
    "UTF-8 JSON + unpadded Base64URL",
    "Remove whitespace; emit without = padding."
  ],
  [
    "Start/end markers",
    "START: / :END",
    "Full form START:CML1.<base64url>:END; unmarked CML1 also accepted."
  ],
  [
    "Credential fields",
    "v, role, ip, port, nonce, expires, ca, candidates",
    "role=host or guest; ip/port are the primary candidate; candidates=[{ip,port},…]; expires is Unix seconds; ca is the PEM root certificate."
  ],
  [
    "Credential lifetime",
    "3600 seconds",
    "now+3600 at creation; no automatic renewal."
  ],
  [
    "Credential decoding time tolerance",
    "now−30 seconds to now+3700 seconds",
    "Validation window; cache restoration additionally requires current time to precede both expires values."
  ],
  [
    "TLS certificate lifetime",
    "24 hours",
    "NotAfter=now+24h; NotBefore=now−5 minutes."
  ],
  [
    "Elliptic curve",
    "ECDSA P-256",
    "Temporary CA and leaf certificates generated independently; SHA-256 signatures; CA pathLen=0; leaf SAN=cain-test.local / serverAuth."
  ],
  [
    "Random nonce length",
    "32 Bytes (64 hexadecimal characters)",
    "Each peer generates cryptographically random bytes; nonce is included in the credential."
  ],
  [
    "Session key derivation",
    "SHA-256 / 32 Bytes",
    "SHA256(ASCII(\"Cain Manual Link v1\") || 0x00 || raw 32B host_nonce || raw 32B guest_nonce)."
  ],
  [
    "UDP packet authentication",
    "HMAC-SHA256",
    "Uses the derived session key; HMAC covers the 5-byte header and payload, excluding the tag itself."
  ],
  [
    "HMAC truncation length",
    "16 Bytes",
    "First 16 B of HMAC-SHA256; constant-time comparison; rejects same-role packets and invalid magic/type."
  ],
  [
    "UDP hole-punch challenge length",
    "16 Bytes",
    "Regenerated each round; reply, nomination and confirmation concatenate two challenges (32 B)."
  ],
  [
    "Maximum credential length",
    "12000 characters",
    "Limit on CML1 string after removing whitespace and outer START/END markers."
  ],
  [
    "Maximum CA PEM length",
    "5000 characters",
    "Go must be able to add it to a certificate pool; PC checks PEM prefix during decoding, with actual certificate validation in QUIC configuration."
  ],
  [
    "Android input length limits",
    "12020 / 16384",
    "Java bridge maximum 12020 characters; Go stdin Scanner maximum 16384 B."
  ],
  [
    "Maximum session cache file size",
    "64 KiB (65536 B)",
    "Read limit; cache stores identity, credentials and private key."
  ],
  [
    "offset 0–2",
    "CL1 (3 B)",
    "ASCII magic; hex 43 4c 31."
  ],
  [
    "offset 3",
    "H / G (1 B)",
    "Sender's game role: Host / Guest, not QUIC client or server."
  ],
  [
    "offset 4",
    "P / A / N / K / C / S (1 B)",
    "Packet type."
  ],
  [
    "offset 5–20",
    "HMAC tag (16 B)",
    "First 16 B of HMAC-SHA256(key, header[0:5] || payload)."
  ],
  [
    "offset 21…",
    "Payload (variable)",
    "Complete QUIC datagram or probe content."
  ],
  [
    "P: Probe",
    "16 B challenge; 0 B after connection",
    "Initial P carries the sender's current-round challenge; keepalive P is empty."
  ],
  [
    "A: Reply",
    "32 B; 0 B after connection",
    "Initial A = received P challenge || responder challenge; keepalive A is empty."
  ],
  [
    "N: Path nomination",
    "32 B",
    "Guest only; guest_challenge || host_challenge from the first valid A; resent every 350 ms."
  ],
  [
    "K: Path confirmation",
    "32 B",
    "Host verifies the second half of N matches its current challenge and echoes N unchanged. Guest checks source and content; host mux continues returning K for identical duplicate N."
  ],
  [
    "C: QUIC client data",
    "Complete QUIC datagram",
    "Sender client channel → peer server channel."
  ],
  [
    "S: QUIC server data",
    "Complete QUIC datagram",
    "Sender server channel → peer client channel."
  ],
  [
    "HELO: Application handshake",
    "ASCII 4 B",
    "QUIC initiator opens a bidirectional stream and sends HELO; recipient replies OK and retains the control stream."
  ],
  [
    "JOIN: Game access",
    "ASCII 4 B",
    "Guest opens a new stream on authenticated QUIC; host establishes local TCP and then replies OK."
  ],
  [
    "OK / NO: Reply",
    "ASCII 2 B",
    "OK=accepted; NO=role mismatch, host world not open, existing active connection or invalid command. After JOIN/OK, raw Terraria TCP bytes flow without extra custom framing."
  ],
  [
    "STUN magic cookie",
    "0x2112a442",
    "Basic RFC 8489 Binding; no proprietary service protocol."
  ],
  [
    "STUN request",
    "20 B, type=0x0001, length=0",
    "8 B fixed header + 12 B random Transaction ID; network byte order."
  ],
  [
    "STUN response",
    "0x0101 / XOR-MAPPED-ADDRESS 0x0020",
    "Validates source server, cookie, transaction ID, length and padding. XOR port uses upper 16 bits of cookie; IP uses cookie or cookie+transaction ID; accepts only valid public mappings."
  ],
  [
    "Android session metadata",
    "cain_remote_session.json",
    "getNoBackupFilesDir(); role / manualAddress; AtomicFile writes."
  ],
  [
    "Android engine identity cache",
    "cain_remote_identity.json",
    "getNoBackupFilesDir(); own, peer, established, leaf (DER), private_key (PKCS#8 DER); Go JSON encodes byte arrays as Base64."
  ],
  [
    "PC cache directory",
    "~/.local/state/cain-manual-link/",
    "Directory 0700; <role>-<udp_port>.json; own, peer, cert PEM, private_key PEM, udp_port, established; file 0600."
  ],
  [
    "Cache writes",
    "Temporary file + fsync + atomic rename",
    "Android Go 0600; PC file lock prevents concurrent overwrites for same role/port."
  ],
  [
    "Startup recovery",
    "Reuse both original credentials, leaf certificate and private key",
    "Check role, lifetime and candidate fields; PC also validates UDP port."
  ],
  [
    "Automatic reconnection",
    "20-second probe rounds + 2-second interval",
    "Initial failure reports an error; established or restored sessions keep trying until expiry, explicit disconnect or unrecoverable error."
  ],
  [
    "Explicit disconnect",
    "Android clears both caches; PC Ctrl+C / --fresh",
    "Do not restore old session automatically; generate new credentials."
  ],
  [
    "System cleanup",
    "Process may be killed",
    "Restore after reopening launcher; Foreground Service is not absolute keepalive."
  ],
  [
    "Network switching",
    "No transparent switching guarantee",
    "Old candidates may become invalid; exchange fresh credentials. No claim to traverse arbitrary NAT or UDP blocking."
  ]
];
const key='terraria-vanilla-plus-language';
const q=new URLSearchParams(location.search).get('lang');
let lang='zh-CN';try{if(localStorage.getItem(key)==='en')lang='en'}catch(e){}
if(q==='en')lang='en';else if(q==='zh'||q==='zh-CN')lang='zh-CN';
const walker=document.createTreeWalker(document.documentElement,NodeFilter.SHOW_TEXT);
const nodes=[];let n;
while(n=walker.nextNode()){const parent=n.parentElement; if(!parent||parent.closest('[data-spec-row],script,style,svg,#languageText'))continue;const original=n.nodeValue, k=original.trim();if(Object.hasOwn(translations,k))nodes.push([n,original,translations[k]])}
const attrs=[];
for(const el of document.querySelectorAll('[aria-label],[title],[placeholder],meta[name=description]'))for(const a of ['aria-label','title','placeholder','content']){const v=el.getAttribute(a);if(v&&Object.hasOwn(translations,v))attrs.push([el,a,v,translations[v]])}
const cells=[...document.querySelectorAll('[data-spec-row]')].map(el=>{const c=[...el.children];const en=rows[Number(el.dataset.rowId)];el.dataset.searchBoth=c.map(x=>x.textContent).join(' ')+' '+en.join(' ');return {c,zh:c.map(x=>x.innerHTML),en}});
function apply(remember=false){
 document.documentElement.lang=lang;
 for(const [n,zh,en] of nodes)n.nodeValue=lang==='en'?zh.replace(zh.trim(),()=>en):zh;
 for(const [el,a,zh,en] of attrs)el.setAttribute(a,lang==='en'?en:zh);
 for(const {c,zh,en} of cells)c.forEach((el,i)=>{if(lang==='en')el.textContent=en[i];else el.innerHTML=zh[i]});
 document.getElementById('languageText').textContent=lang==='en'?'English':'中文';
 document.getElementById('wiki-home').href='../index.html?lang='+(lang==='en'?'en':'zh')+'#home';
 document.getElementById('spec-download').href=lang==='en'?'NETWORK_SPEC.en.md':'NETWORK_SPEC.md';
 if(remember){try{localStorage.setItem(key,lang)}catch(e){}try{const u=new URL(location.href);u.searchParams.set('lang',lang==='en'?'en':'zh');history.replaceState(null,'',u)}catch(e){}}
 window.dispatchEvent(new Event('remote-language-change'));
}
window.remoteLocale={get lang(){return lang},t:(zh,en)=>lang==='en'?en:zh};
document.getElementById('language').addEventListener('click',()=>{lang=lang==='en'?'zh-CN':'en';apply(true)});
apply(q==='en'||q==='zh'||q==='zh-CN');
})();
