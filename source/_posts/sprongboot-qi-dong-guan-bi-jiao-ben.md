---
title: sprongboot 启动关闭脚本
date: "2023-01-30T08:50:16.705Z"
updated: "2024-09-03T09:37:11.797686706Z"
categories:
  - - JAVA开发
  - - linux运维
cover: /upload/zhuye2.jpg
views: 298
comments_count: 0
likes: 0
---

启动****
```

nohup java -jar /usr/local/java/yiyang-auth.jar >/dev/null 2>&1 &
echo "yiyang-auth run OK!"
****
```

**关闭**
```
#!/bin/bash
CORE_PIDS=`ps -ef | grep java | grep "yiyang-auth.jar" |awk '{print $2}'`
if [ -z "$CORE_PIDS" ] ; then
        echo "No yiyang-auth Server running."
        exit -1;
fi
kill -9 ${CORE_PIDS}
echo "Send shutdown request to yiyang-auth(${CORE_PIDS}) OK"


```
