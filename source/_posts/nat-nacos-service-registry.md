---
title: "NAT 环境下的 Nacos 服务注册与负载均衡：从“注册不上”到“注册上了却调不通”"
date: 2026-12-29
categories:
  - 微服务
tags:
  - Nacos
  - Spring Cloud Alibaba
  - NAT
  - 微服务
  - 负载均衡
cover: /upload/cover-nat-nacos.png
summary: "两台服务器分属不同内网网段，只能通过 NAT 互访时，Nacos 为什么会出现连不上、注册不上、注册上了却调不通？本文从 server-addr、discovery.ip 和 NAT 回环三个层面说明原因，并给出一套可落地的配置与验证方法。"
---

## 背景：端口都通了，为什么微服务还是不通？

这次遇到的，是一个典型的跨网段 NAT 场景：

- 两台服务器位于不同内网网段，不能直接互访；
- 每台服务器都有一个 NAT 地址，所有端口一一映射，端口号保持不变；
- Nacos 和一部分应用部署在第一台，第二台也部署业务服务；
- 希望网关通过 Nacos 发现两个实例，实现服务端负载均衡。

应用环境为 Spring Boot 2.6、Spring Cloud Alibaba 2021.1，客户端版本为 nacos-client 2.0.4。

为便于说明，下面使用一组脱敏之后的示例地址：

| 服务器 | 内网地址 | NAT 地址 | 部署内容 |
|---|---|---|---|
| 第一台 A | `10.10.1.2` | `10.20.1.2` | Nacos、网关和部分业务服务 |
| 第二台 B | `10.10.1.3` | `10.20.1.3` | 业务服务 |

假设防火墙已经把所有端口从 NAT 地址一一转发到对应服务器，且外部端口与内部端口相同。

## 先分清三个地址

这类问题绕不开三个地址，它们各管一件事：

| 地址 | 作用 | 配置位置 |
|---|---|---|
| Nacos 服务端自己的内网地址 `10.10.1.2` | Nacos 进程在本机监听 | Nacos 服务端配置，本文场景不必改 |
| Nacos 的 NAT 地址 `10.20.1.2:8848` | 各个应用去哪里连接 Nacos | 应用的 `server-addr` |
| 应用服务器的 NAT 地址 `10.20.1.3` | 该应用实例登记到 Nacos，供其他服务调用 | `spring.cloud.nacos.discovery.ip` |

关键是理解 Nacos 的角色。Nacos 是“电话簿”，不是“中转站”：

1. 应用先通过 `server-addr` 连上 Nacos，把自己的 `IP:端口` 登记进去；
2. 调用方从 Nacos 查到实例的 `IP:端口`；
3. 调用方直接连接这个 `IP:端口`，业务流量并不经过 Nacos。

所以，**能连上 Nacos，不等于服务注册进去的地址别人能访问**。

![NAT 环境中的三个地址：Nacos 内网地址、Nacos 的 NAT 地址、应用服务器的 NAT 地址](/upload/nat-nacos-addresses.png)

## 问题一：连不上 Nacos，或者注册不上

第一个坑是 `server-addr` 还写着 Nacos 的内网地址，例如第二台应用仍然配置 `10.10.1.2:8848`。这个地址从第二台所在网段根本不可达，应用自然无法拉取配置，也无法注册。

正确做法是让不同网段的应用统一连接 Nacos 的 NAT 地址：

```text
10.20.1.2:8848
```

另外，Nacos 2.x 不只使用 8848。以 Nacos 的主端口 `8848` 为基准：

| 端口 | 用途 | 是否需要放通 |
|---|---|---|
| `8848` | HTTP / OpenAPI / 控制台 | 需要 |
| `9848` | 客户端 gRPC（`8848 + 1000`） | 跨网段客户端必须可达 |
| `9849` | 服务端 gRPC（`8848 + 1001`） | 集群模式使用 |
| `7848` | 集群 Raft 通信（`8848 - 1000`） | 集群模式使用 |

如果只有 8848 通，典型现象是 `curl` 能打开 Nacos，但应用一直报 `Client not connected, current status: STARTING`，或者日志里出现连接 9848 失败。**端口一一映射时，8848 和 9848 也必须一起放通。**

![Nacos 2.x 的端口：8848 主端口、9848 客户端 gRPC、9849 服务端 gRPC、7848 集群通信](/upload/nat-nacos-ports.png)

### 在 Maven 项目里统一修改 `server-addr`

项目里有多个微服务时，不必逐个修改 `bootstrap.yml`。可以在根 `pom.xml` 的 profile 中定义一次：

```xml
<properties>
    <profiles.active>prod</profiles.active>
    <nacos.server>10.20.1.2:8848</nacos.server>
</properties>
```

各服务的 `bootstrap.yml` 使用 Maven 资源过滤占位符：

```yaml
spring:
  cloud:
    nacos:
      server-addr: @nacos.server@
```

打包时，`@nacos.server@` 会被替换成真实地址。这里有两个容易忽略的点：

1. **改完必须重新打包。** 运行时不读取 pom；jar 里的 `bootstrap.yml` 在构建那一刻就已经写死了。如果只改 pom、不重新打包，部署的还是旧地址。
2. **构建产物要验收。** 可以解压 jar，检查 `BOOT-INF/classes/bootstrap.yml`，确认地址已经替换成 NAT 地址，并且没有残留的 `@...@` 占位符。如果通过 CI 构建，也要确保 pom 的修改已经提交并推送。

如果不同模块把 `server-addr` 分别写在 `spring.cloud.nacos.discovery.server-addr` 和 `spring.cloud.nacos.config.server-addr` 下，要确认这两处最终都解析成了正确地址。

## 问题二：注册上了，但调用方访问超时

第二个坑更隐蔽：应用已经成功连接 Nacos，控制台也能看到服务，但网关调用它时一直超时。

原因通常是：Nacos 客户端默认自动选择本机网卡 IP。第二台服务器在 Nacos 里登记的是内网地址：

```text
10.10.1.3:9205
```

而第一台上的网关拿到这个地址后，会直接请求 `10.10.1.3:9205`。跨网段的内网地址不可达，请求只能超时，Nacos 并不负责替它做 NAT 转换。

解决办法是让应用显式声明：**把本实例登记为调用方能访问的 NAT 地址**。

```yaml
spring:
  cloud:
    nacos:
      discovery:
        ip: 10.20.1.3
```

登记结果就变成了：

```text
10.20.1.3:9205
```

第一台网关访问这个 NAT 地址时，防火墙再转发到第二台的内网 `10.10.1.3:9205`。

![服务注册地址对比：不设置 discovery.ip 时登记内网地址，设置后登记 NAT 地址](/upload/nat-nacos-register-compare.png)

注意以下几点：

- 填的是**应用实例自己可被调用方访问的地址**，不是 Nacos 的地址；
- 同一台服务器上的多个微服务通常共用该机的 NAT IP，各自继续使用自己的 `server.port` 作为端口，例如 `10.20.1.3:9201`、`10.20.1.3:9205`；
- 如果 NAT 把外部端口映射成了另一端口，才需要额外设置 `spring.cloud.nacos.discovery.port` 为外部端口；端口号一一对应时不必配置；
- 不要把某台主机的 NAT IP 写死到共享的 jar 或 Nacos 公共配置里，否则同名的另一台实例也会登记成同一个地址。

## 落地：构建期固定连接地址，运行期指定实例地址

最清晰的分工是：

- **Nacos 连接地址**：通过 pom 在构建期统一，所有跨网段应用都连 Nacos 的 NAT 地址；
- **实例注册地址**：通过启动参数在运行期指定，每台服务器填自己的 NAT IP。

第二个值可以直接加在启动命令中，优先级高于 jar 内的 `bootstrap.yml`，无需为不同服务器分别打包：

```bash
java -Dfile.encoding=utf-8 -Xmx512m -Xmn256m -jar your-service.jar \
  --spring.cloud.nacos.discovery.ip=10.20.1.3
```

### supervisor 配置示例

如果 jar 由 supervisor 管理，在每个需要注册到 Nacos 的 `program` 中加参数。以第二台为例：

```ini
[program:your-service]
directory=/usr/local/java
command=/bin/bash -c 'source "$0" && exec "$@"' /etc/profile java -Dfile.encoding=utf-8 -Xmx512m -Xmn256m -jar your-service.jar --spring.cloud.nacos.discovery.ip=10.20.1.3
autostart=true
autorestart=true
startsecs=1
user=root
```

参数顺序一定要正确：

- `-Xmx`、`-Xmn` 等 JVM 参数在 `-jar` 之前；
- `-jar` 后面紧接 jar 文件；
- `--spring.cloud.nacos.discovery.ip=...` 属于 Spring Boot 应用参数，放在 jar 文件之后。

写成 `java -jar -Xmx512m ... app.jar` 会导致 Java 把 `-Xmx512m` 当成 jar 文件，服务直接启动失败。

第一台若也能通过自己的 NAT 地址访问自身，可在第一台各 `[program:...]` 中填 `10.20.1.2`；第二台填 `10.20.1.3`。**每台填各自的地址，不能复制同一个值。**

修改后重载 supervisor：

```bash
supervisorctl reread
supervisorctl update
supervisorctl status
```

## 容易忽略的坑：Nacos 所在服务器访问不了自己的 NAT 地址

这是搭建双实例负载均衡时最容易踩的坑：第一台服务器访问自己的 NAT 地址 `10.20.1.2` 不通，也就是防火墙或 NAT 设备没有开启 **NAT 回环（Hairpin NAT / NAT Loopback）**。

这时的结果很别扭：

- 如果第一台业务服务登记成 `10.20.1.2`，本机网关调用自己的实例会失败；
- 如果第一台登记成内网 `10.10.1.2`，第二台通过 Nacos 拿到这个地址，又可能调用不通。

### 首选方案：让网络管理员开启 NAT 回环

放通第一台内网到自身 NAT 地址的回流，至少包含：

- Nacos 的 `8848`、`9848`；
- 第一台上各业务服务的监听端口；
- 回程流量。

回环打开后，第一台也就可以像第二台一样，连接 Nacos 的 NAT 地址，并把自己的 NAT 地址登记到 Nacos，两台实例可以正常互相访问。

![NAT 回环示意：第一台机器在自己的 NAT 地址与内网地址之间回环；以及无法开启回环时的取舍](/upload/nat-nacos-hairpin.png)

### 无法开启回环时的取舍

如果不能开回环，第一台只能使用内网地址：

- **第一台**：连接 Nacos 用 `10.10.1.2:8848`，服务登记为 `10.10.1.2`；
- **第二台**：连接 Nacos 用 `10.20.1.2:8848`，服务登记为 `10.20.1.3`。

如果 jar 是按 NAT 地址打出来的，第一台需要在启动参数中额外覆盖 Nacos 连接地址：

```bash
--spring.cloud.nacos.server-addr=10.10.1.2:8848 \
--spring.cloud.nacos.discovery.server-addr=10.10.1.2:8848 \
--spring.cloud.nacos.config.server-addr=10.10.1.2:8848
```

并且不要给第一台配置 `discovery.ip=10.20.1.2`。

这种混合方案的边界要清楚：

- 如果所有请求都从第一台网关进入，而第二台微服务不需要反向调用第一台的服务，那么第一台访问本机内网地址、访问第二台 NAT 地址都能通，两个实例仍然可以负载均衡；
- 如果第二台的微服务也要调用第一台的服务，那么它从 Nacos 拿到 `10.10.1.2` 后仍可能不通。**跨网段双向调用时，单靠修改 yml 解决不了缺失的网络路径**，必须开启 NAT 回环，或者提供一个两侧都可访问的 L4 代理 / VIP 作为注册地址，再或者按网络域拆分注册中心。

## Nacos 服务端和配置中心要改吗？

对于单机 Nacos，本文这类客户端注册地址问题**不需要修改 Nacos 服务端配置**。Nacos 继续用本机内网地址监听，跨网段客户端通过它的 NAT 地址访问即可。

也不需要到 Nacos 配置中心修改 `application-common.yml`：公共配置被所有实例共享，不适合放某台服务器专属的 `discovery.ip`。这个值应当放在各实例自己的启动参数或独立配置里。

如果 Nacos 本身是集群，还需另行确认各节点的成员地址和集群端口是否可达；那是集群成员通信的问题，和业务实例登记地址是两件事。

## 上线后的验证清单

1. **检查 jar**：解压新包，确认 `BOOT-INF/classes/bootstrap.yml` 中的 Nacos 地址已经是 NAT 地址，没有未替换的占位符。
2. **检查启动命令**：JVM 参数在 `-jar` 前，Spring 参数在 jar 后；每台机器的 `discovery.ip` 是自己的 NAT IP，不是 Nacos 的地址。
3. **检查端口**：从各应用服务器测试到 Nacos NAT IP 的 `8848`、`9848`，以及各业务服务端口。第一台还要测试自身到自身 NAT IP 的连通性。
4. **检查 Nacos 实例列表**：进入对应的命名空间和服务详情页，同一服务应看到两台实例，如 `10.20.1.2:9205` 和 `10.20.1.3:9205`，健康状态正常，不应再出现跨网段不可达的内网 IP。
5. **验证负载均衡**：对网关上的同一接口连续发起多次请求，确认请求能分发到两台实例。旧的内网实例若仍然存在，等客户端心跳超时下线或手动下线。
6. **验证双向调用**：如果第二台微服务存在通过 Feign 调用第一台服务的情况，务必单独测试，不要只测网关入口。

## 排查速查表

| 现象 | 常见原因 | 处理方式 |
|---|---|---|
| 连不上 Nacos，或拉不到配置 | 跨网段仍写 Nacos 内网地址；NAT 未放通 8848 | 将 `server-addr` 改为 Nacos 的 NAT 地址并重新打包 |
| 日志报 `Client not connected`、`Server check fail` | Nacos 2.x 客户端的 9848 端口不通 | 放通 NAT 的 9848（四层 TCP 转发） |
| 已注册成功，但调用超时 | 实例登记了调用方不可达的内网 IP | 把 `spring.cloud.nacos.discovery.ip` 设置为该实例的 NAT IP |
| 调一半成功、一半失败 | 多实例中部分登记了不可达地址，或第一台 NAT 回环不通 | 检查每个实例的登记 IP；开 NAT 回环或调整注册方案 |
| 第二台调用第一台服务失败 | 第一台登记内网 IP，第二台无该网段路由 | 开 NAT 回环统一登记 NAT IP，或提供双方可达的代理 / VIP |

## 总结

NAT 环境下的 Nacos 排障，抓住两个地址就够了：

- `server-addr` 决定应用**怎么连上 Nacos**，跨网段要用 Nacos 的 NAT 地址，改在构建配置里并重新打包；
- `discovery.ip` 决定应用**以什么地址被别的服务调用**，每台服务器用启动参数登记自己的 NAT IP，端口一一映射时不用改端口；
- 如果 Nacos 所在服务器访问不了自己的 NAT IP，先解决 NAT 回环，否则不要强行给第一台登记 NAT 地址。

配置正确后，Nacos 负责服务发现，Spring Cloud LoadBalancer 负责在健康实例之间分发请求，不需要额外启动一个负载均衡进程。任何调用方拿到地址后都会直接连接实例，所以**“注册得上”只是第一步，“每个登记地址都真正可达”才是微服务能互相调用的关键**。
