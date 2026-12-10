# Vanilla+ remote multiplayer network protocol specification

> Baseline: Android V1.18.1 / PC V1.18 · CML1 multi-candidate protocol

This is a technical reference for rebuilding and porting the implementation. Values are defaults for this release, not general network standards. [Interactive architecture demo](index.html?lang=en).

<a id="scope"></a>
## 01 Versions & architecture

This specification uses the delivered Android V1.18.1 and PC V1.18 source code, not the earlier signaling-server version. It documents reproducible, interoperable behavior; direct connectivity is not guaranteed in every NAT environment. Source code and cross-endpoint tests remain the final authority.

| Parameter / field | Baseline value | Notes |
|---|---|---|
| Android engine | Go 1.24.0 / quic-go v0.59.0 (go.mod declaration) | ARM64; Java launches a subprocess; WebView JavaScript Bridge controls it; Foreground Service provides best-effort keepalive. |
| PC engine | Python / aioquic / cryptography | Dependency versions are not pinned in the delivered archive; record tested versions when rebuilding. |
| Architecture | P2P + QUIC + TCP Proxy | Unmodified game TCP; host/guest roles are interchangeable; both peers attempt QUIC client and server connections. |
| Signaling | Manual exchange of full CML1 credentials | No dedicated signaling server or required DDNS; STUN is optional external address discovery, not a relay. |
| Capacity | 1 remote guest / 1 active game TCP bridge per peer | Limited by the busy lock; not the vanilla Terraria world player limit. |
| Path model | IPv4 / IPv6 dual stack; one selected UDP path | Parallel candidate probing is not QUIC multipath aggregation; both QUIC connection directions may coexist. |

<a id="ports"></a>
## 02 Networking & ports

Default ports can be overridden through engine options, but credentials must contain reachable endpoints. The host's local TCP and the guest proxy both use loopback; only the UDP tunnel traverses the public network.

| Parameter / field | Baseline value | Notes |
|---|---|---|
| P2P UDP listening port | 17801 | Android / PC --udp-port; the external mapped port may differ. |
| Terraria host TCP | 7777 | 127.0.0.1:7777; --game-port. |
| Guest local TCP proxy | 17777 | 127.0.0.1:17777; --local-port; used to join the game. |
| LAN discovery port | UDP 8888 | Sent to 127.0.0.1; not broadcast over the Internet. |
| LAN room broadcast interval | 1 second | Android guest enables --discover automatically; PC requires explicit --discover. |
| LAN discovery magic | 1010 (uint32 LE) | Followed by the uint32 LE game proxy port, two .NET-style short strings (one-byte length in this implementation), and an 11-byte suffix. Android names: Cain Room Link / Cain Android; suffix 68 10 01 00 00 00 00 04 00 00 00; PC reuses the quic_test.py template. |
| Maximum candidate addresses | 16 | Deduplicated ip + port pairs; PC reserves one local candidate slot for STUN. |
| Maximum Android candidate sockets | 8 | A separate UDP socket is bound to each physical network address. |
| Dynamic target limit | 32 | Per Android / PC socket; includes source addresses discovered from authenticated probes. |
| Valid port range | 1–65535 | Both CLI and credential validation. |
| PC socket | AF_INET6 ::, IPV6_V6ONLY=0 | Falls back to AF_INET 0.0.0.0 on failure; IPv4 targets use IPv4-mapped addresses on the dual-stack socket. |
| Android network binding | ConnectivityManager + android_setsocknetwork | Wi-Fi / Cellular / Ethernet with INTERNET capability; excludes VPN; passes NetworkHandle and binds the fd via NDK. |
| Address filtering | Public IPv6 / public IPv4 / RFC1918 IPv4 | Excludes ULA, link-local, loopback and virtual VPN interfaces. Android may bind a local CGNAT address for STUN but does not advertise it directly. PC uses OS routing and is not guaranteed to bypass VPN. |

<a id="timing"></a>
## 03 Hole punching, STUN & timing

The 350 ms pulse is an implementation parameter, not a QUIC standard. Initially one P is sent to each compatible candidate per pulse; empty P packets continue as keepalive after path selection. Replies and nominations may increase actual packet counts. Go sends empty P packets separately to target and peer (possibly twice if equal); PC sends the extra packet only if they differ. 2.86 Hz is the pulse frequency, not the total packet rate.

| Parameter / field | Baseline value | Notes |
|---|---|---|
| UDP hole-punch interval | 350 ms | Send immediately, then once per pulse. |
| UDP hole-punch frequency | Approx. 2.86 Hz | 1000 / 350; per candidate per pulse. |
| Probes per round | Approx. 58 per candidate | Theoretical count in 20 seconds including immediate send; scheduling, failures or early success alter the count. |
| Initial UDP probe timeout | 20 seconds | --timeout accepts 5–600 seconds; automatic reconnection uses fixed 20-second rounds. |
| STUN discovery timeout | 2.5 seconds | Starts after server address resolution; excludes DNS time. |
| STUN request retry interval | 450 ms | Send the same transaction ID to resolved servers on each round. |
| STUN DNS lookup timeout | 3 seconds | IPv4 DNS results only; at most 2 results per server. |
| STUN server 1 | stun.cloudflare.com:3478 | Built into the source; availability depends on the network. |
| STUN server 2 | stun.l.google.com:19302 | Built into the source; availability depends on the network. |
| STUN mapping maintenance interval | 10 seconds | Only while waiting for manual exchange; stops before path selection and does not refresh published credentials. |
| QUIC per-direction connection timeout | 25 seconds | Go dial context / HandshakeIdleTimeout; PC wait_connected. |
| QUIC overall connection limit | 35 seconds | After path confirmation, wait for at least one usable QUIC connection authenticated by HELO. |
| QUIC keepalive interval | 5 seconds | Go KeepAlivePeriod; PC's outgoing connection pings each round, waits for the response, then sleeps. |
| PC QUIC ping timeout | 10 seconds | Timeout closes the outgoing connection; the incoming direction has no separate identical ping loop. |
| QUIC idle timeout | 30 seconds | Configured on both peers. |
| Connection liveness check interval | 2 seconds | Continue while at least one QUIC connection remains alive. |
| Automatic reconnection interval | 2 seconds | Wait after a failed round, then start the next round. |
| Host local TCP connection timeout | 5 seconds | Connect to 127.0.0.1:7777 (default). |
| Application handshake timeout | 8 seconds | HELO / JOIN and OK / NO; Go uses a stream deadline, PC a read timeout. |
| Android probe read polling | 100 ms | Per candidate socket; probe receive buffer 2048 B, event queue 256. |
| PC probe receive error backoff | 50 ms | Prevents a tight OSError loop; probe receive buffer 2048 B. |
| PC TCP close wait | 2 seconds | close_tcp; ignores timeout. |
| Android service check | 1 second | Foreground service monitors engine state; cannot guarantee survival of OS cleanup. |

<a id="transport"></a>
## 04 QUIC transport & demultiplexing

All data uses the same UDP socket that completed hole punching. C / S indicate QUIC client/server direction, not game host/guest roles.

| Parameter / field | Baseline value | Notes |
|---|---|---|
| Encryption protocol | TLS 1.3 | QUIC handshake; Go MinVersion TLS13. |
| Android initial QUIC packet size | 1200 Bytes | InitialPacketSize; not an absolute limit for all QUIC packets. Outer framing adds 21 B (a 1200 B QUIC datagram becomes a 1221 B UDP payload). |
| PC QUIC maximum datagram size | 1200 Bytes | max_datagram_size. |
| Android path MTU discovery | Disabled | DisablePathMTUDiscovery=true. |
| Android maximum incoming bidirectional streams | 16 | MaxIncomingStreams; PC does not explicitly set the same limit. |
| Android incoming unidirectional streams | Disabled | MaxIncomingUniStreams=-1. |
| Android demultiplexing queue capacity | 512 packets per direction | Two logical channels, each buffered; drop packets when full. |
| Android UDP demultiplexing receive buffer | 65535 B | mux.read. |
| PC game stream copy block | 65536 B | quic_test.py pump; bidirectional TCP/QUIC copying. |
| ALPN | cain-manual-link-v1 | Must match for interoperability; do not use old test ALPN values. |
| TLS verification name / SNI | cain-test.local | Used only for certificate verification, not DNS routing. |
| PC QUIC Retry | true | QuicServer(retry=True); Go does not explicitly set the same option. |
| Stream protocol | HELO → OK; JOIN → OK / NO | Bidirectional stream creation on one connection; proxy available only after at least one authenticated connection is ready. |

<a id="credentials"></a>
## 05 CML1 credentials & authentication

Share credentials manually with the intended peer over a trusted channel. Base64URL is not encryption; anyone holding the credentials can read the nonces. TLS certificates and HMAC do not constitute account authentication.

| Parameter / field | Baseline value | Notes |
|---|---|---|
| Protocol version | CML1 / JSON v=1 | V1.18 requires nonempty candidates. Despite the retained CML1 prefix, earlier single-address credentials are incompatible. |
| Encoding | UTF-8 JSON + unpadded Base64URL | Remove whitespace; emit without = padding. |
| Start/end markers | START: / :END | Full form START:CML1.&lt;base64url&gt;:END; unmarked CML1 also accepted. |
| Credential fields | v, role, ip, port, nonce, expires, ca, candidates | role=host or guest; ip/port are the primary candidate; candidates=[{ip,port},…]; expires is Unix seconds; ca is the PEM root certificate. |
| Credential lifetime | 3600 seconds | now+3600 at creation; no automatic renewal. |
| Credential decoding time tolerance | now−30 seconds to now+3700 seconds | Validation window; cache restoration additionally requires current time to precede both expires values. |
| TLS certificate lifetime | 24 hours | NotAfter=now+24h; NotBefore=now−5 minutes. |
| Elliptic curve | ECDSA P-256 | Temporary CA and leaf certificates generated independently; SHA-256 signatures; CA pathLen=0; leaf SAN=cain-test.local / serverAuth. |
| Random nonce length | 32 Bytes (64 hexadecimal characters) | Each peer generates cryptographically random bytes; nonce is included in the credential. |
| Session key derivation | SHA-256 / 32 Bytes | SHA256(ASCII("Cain Manual Link v1") \|\| 0x00 \|\| raw 32B host_nonce \|\| raw 32B guest_nonce). |
| UDP packet authentication | HMAC-SHA256 | Uses the derived session key; HMAC covers the 5-byte header and payload, excluding the tag itself. |
| HMAC truncation length | 16 Bytes | First 16 B of HMAC-SHA256; constant-time comparison; rejects same-role packets and invalid magic/type. |
| UDP hole-punch challenge length | 16 Bytes | Regenerated each round; reply, nomination and confirmation concatenate two challenges (32 B). |
| Maximum credential length | 12000 characters | Limit on CML1 string after removing whitespace and outer START/END markers. |
| Maximum CA PEM length | 5000 characters | Go must be able to add it to a certificate pool; PC checks PEM prefix during decoding, with actual certificate validation in QUIC configuration. |
| Android input length limits | 12020 / 16384 | Java bridge maximum 12020 characters; Go stdin Scanner maximum 16384 B. |
| Maximum session cache file size | 64 KiB (65536 B) | Read limit; cache stores identity, credentials and private key. |

<a id="wire"></a>
## 06 Custom UDP framing & handshake

All custom packet fields are byte sequences. There is no extra length field; UDP datagram boundaries delimit the message. Fixed overhead is 21 bytes, excluding UDP/IP headers.

| Parameter / field | Baseline value | Notes |
|---|---|---|
| offset 0–2 | CL1 (3 B) | ASCII magic; hex 43 4c 31. |
| offset 3 | H / G (1 B) | Sender's game role: Host / Guest, not QUIC client or server. |
| offset 4 | P / A / N / K / C / S (1 B) | Packet type. |
| offset 5–20 | HMAC tag (16 B) | First 16 B of HMAC-SHA256(key, header[0:5] \|\| payload). |
| offset 21… | Payload (variable) | Complete QUIC datagram or probe content. |
| P: Probe | 16 B challenge; 0 B after connection | Initial P carries the sender's current-round challenge; keepalive P is empty. |
| A: Reply | 32 B; 0 B after connection | Initial A = received P challenge \|\| responder challenge; keepalive A is empty. |
| N: Path nomination | 32 B | Guest only; guest_challenge \|\| host_challenge from the first valid A; resent every 350 ms. |
| K: Path confirmation | 32 B | Host verifies the second half of N matches its current challenge and echoes N unchanged. Guest checks source and content; host mux continues returning K for identical duplicate N. |
| C: QUIC client data | Complete QUIC datagram | Sender client channel → peer server channel. |
| S: QUIC server data | Complete QUIC datagram | Sender server channel → peer client channel. |
| HELO: Application handshake | ASCII 4 B | QUIC initiator opens a bidirectional stream and sends HELO; recipient replies OK and retains the control stream. |
| JOIN: Game access | ASCII 4 B | Guest opens a new stream on authenticated QUIC; host establishes local TCP and then replies OK. |
| OK / NO: Reply | ASCII 2 B | OK=accepted; NO=role mismatch, host world not open, existing active connection or invalid command. After JOIN/OK, raw Terraria TCP bytes flow without extra custom framing. |
| STUN magic cookie | 0x2112a442 | Basic RFC 8489 Binding; no proprietary service protocol. |
| STUN request | 20 B, type=0x0001, length=0 | 8 B fixed header + 12 B random Transaction ID; network byte order. |
| STUN response | 0x0101 / XOR-MAPPED-ADDRESS 0x0020 | Validates source server, cookie, transaction ID, length and padding. XOR port uses upper 16 bits of cookie; IP uses cookie or cookie+transaction ID; accepts only valid public mappings. |

<a id="recovery"></a>
## 07 Session persistence & reconnection

Automatic reconnection restores the tunnel, not a Terraria world terminated by the OS, and does not guarantee seamless migration of old TCP streams. Exchanging fresh credentials after a network address change is expected in this design.

| Parameter / field | Baseline value | Notes |
|---|---|---|
| Android session metadata | cain_remote_session.json | getNoBackupFilesDir(); role / manualAddress; AtomicFile writes. |
| Android engine identity cache | cain_remote_identity.json | getNoBackupFilesDir(); own, peer, established, leaf (DER), private_key (PKCS#8 DER); Go JSON encodes byte arrays as Base64. |
| PC cache directory | ~/.local/state/cain-manual-link/ | Directory 0700; &lt;role&gt;-&lt;udp_port&gt;.json; own, peer, cert PEM, private_key PEM, udp_port, established; file 0600. |
| Cache writes | Temporary file + fsync + atomic rename | Android Go 0600; PC file lock prevents concurrent overwrites for same role/port. |
| Startup recovery | Reuse both original credentials, leaf certificate and private key | Check role, lifetime and candidate fields; PC also validates UDP port. |
| Automatic reconnection | 20-second probe rounds + 2-second interval | Initial failure reports an error; established or restored sessions keep trying until expiry, explicit disconnect or unrecoverable error. |
| Explicit disconnect | Android clears both caches; PC Ctrl+C / --fresh | Do not restore old session automatically; generate new credentials. |
| System cleanup | Process may be killed | Restore after reopening launcher; Foreground Service is not absolute keepalive. |
| Network switching | No transparent switching guarantee | Old candidates may become invalid; exchange fresh credentials. No claim to traverse arbitrary NAT or UDP blocking. |

<a id="implementation"></a>
## 08 Implementation & validation scope

### Connection sequence

Both peers collect candidates → generate credentials → exchange manually → authenticated HMAC P/A probes → guest N, host K → establish QUIC in both directions on the selected socket → HELO/OK → guest local TCP proxy accepts a game connection → JOIN/OK → raw game data.

### Same-socket requirement

STUN, initial probes and QUIC must reuse the same candidate socket. Android closes unselected sockets. Initial probes target only compatible address families; authenticated source addresses may be added to the target set. After connection, QUIC data is accepted only from the selected endpoint.

### Certificates & identity boundaries

Each peer creates a temporary CA and leaf certificate. The exchanged credential contains the public CA certificate, not its private key. Outbound TLS trusts the peer CA and verifies its name. Inbound TLS does not require a client certificate; the outer HMAC and manually exchanged credentials provide peer association. Never publish real credentials, session private keys or caches.

### Reproducibility & compatibility

Protocol fields, magic, ALPN, key derivation, byte order, roles and state machines must match. Ports and timeouts are configurable implementation defaults. When rebuilding, first test Go/Python packet compatibility, then IPv4/IPv6, both roles, real game bridging and recovery.

### Validation boundaries

User reports confirm Wi-Fi and mobile data separately, both role directions, reconnection after background cleanup on the original network, explicit disconnect, and rule-based VPN mode. The address family used in every network, strict dual NAT, simultaneous restart, long-term stress and multiple guests were not independently verified. Credentials generated on Wi-Fi may fail after switching to mobile data, as expected.

### Historical approaches

DDNS, centralized room-code signaling, and the Termux/Python Android prototype were experiments. The final Android engine does not require Termux at runtime. PC still uses Python.

<a id="sources"></a>
## 09 Source provenance & standards

SHA-256 of the source ZIP archives used for the baseline, not APK hashes.

- **Android · Terraria_Android_v1.18.1.zip**
  - SHA-256: `82f8b89e6fdb224dca9e2bb5d328d43c51c9dcf093dc0ad17913ab09c439eac8`
  - Files: cain_startup_patch/native_remote/{protocol.go,candidates.go,select_path.go,mux.go,main.go,session_state.go,bind_android.go,go.mod}; ModManagerActivity.java
- **PC · Terraria_PC_v1.18.zip**
  - SHA-256: `60df077dbb51c916b08150c4ca853240de4a767097fb4ab5dda0c4f619d4dec8`
  - Files: manual_link.py, network_paths.py, quic_test.py
- **Original demo · Vanilla_P2P_Demo.zip**
  - SHA-256: `13fcc8ab71ff53fe210da871cdf0f4f2594ed4be269b25e08c4f748fa16832b0`
  - Files: index.html; README.txt

References: [RFC 9000 (QUIC)](https://www.rfc-editor.org/rfc/rfc9000) · [RFC 9001 (TLS)](https://www.rfc-editor.org/rfc/rfc9001) · [RFC 8489 (STUN)](https://www.rfc-editor.org/rfc/rfc8489) · [RFC 8445 (ICE)](https://www.rfc-editor.org/rfc/rfc8445). This implementation uses custom candidate probing and nomination, not full ICE.
