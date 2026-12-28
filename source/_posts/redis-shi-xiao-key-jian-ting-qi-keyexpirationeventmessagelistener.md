---
title: redis失效key监听器KeyExpirationEventMessageListener
date: "2022-12-16T03:24:11.418Z"
updated: "2024-09-03T09:37:11.658304181Z"
categories:
  - - JAVA开发
tags:
  - redis
cover: /upload/zhuye2.jpg
views: 386
comments_count: 0
likes: 0
---

1.装配RedisMessageListenerContainer对象到spring容器里面，redis配置notify-keyspace-events “Ex”

```
import org.springframework.cache.annotation.CachingConfigurerSupport;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.listener.RedisMessageListenerContainer;
import org.springframework.data.redis.serializer.StringRedisSerializer;
import com.fasterxml.jackson.annotation.JsonAutoDetect;
import com.fasterxml.jackson.annotation.JsonTypeInfo;
import com.fasterxml.jackson.annotation.PropertyAccessor;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.jsontype.impl.LaissezFaireSubTypeValidator;

/**
 * redis配置
 *
 * @author yiyang
 */
@Configuration
@EnableCaching
public class RedisConfig extends CachingConfigurerSupport {
    @Bean
    @SuppressWarnings(value = {"unchecked", "rawtypes"})
    public RedisTemplate<Object, Object> redisTemplate(RedisConnectionFactory connectionFactory) {
        RedisTemplate<Object, Object> template = new RedisTemplate<>();
        template.setConnectionFactory(connectionFactory);

        FastJson2JsonRedisSerializer serializer = new FastJson2JsonRedisSerializer(Object.class);

        ObjectMapper mapper = new ObjectMapper();
        mapper.setVisibility(PropertyAccessor.ALL, JsonAutoDetect.Visibility.ANY);
        mapper.activateDefaultTyping(LaissezFaireSubTypeValidator.instance, ObjectMapper.DefaultTyping.NON_FINAL, JsonTypeInfo.As.PROPERTY);
        serializer.setObjectMapper(mapper);

        // 使用StringRedisSerializer来序列化和反序列化redis的key值
        template.setKeySerializer(new StringRedisSerializer());
        template.setValueSerializer(serializer);

        // Hash的key也采用StringRedisSerializer的序列化方式
        template.setHashKeySerializer(new StringRedisSerializer());
        template.setHashValueSerializer(serializer);

        template.afterPropertiesSet();
        return template;
    }


    @Bean
    public RedisMessageListenerContainer redisMessageListenerContainer(RedisConnectionFactory connectionFactory) {
        RedisMessageListenerContainer redisMessageListenerContainer = new RedisMessageListenerContainer();
        redisMessageListenerContainer.setConnectionFactory(connectionFactory);
        return redisMessageListenerContainer;
    }
}

```

2.类继承KeyExpirationEventMessageListener，重写父类onMessage方法
```
import com.yiyang.system.domain.SysNotice;
import com.yiyang.system.service.ISysNoticeService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.connection.Message;
import org.springframework.data.redis.listener.KeyExpirationEventMessageListener;
import org.springframework.data.redis.listener.RedisMessageListenerContainer;
import org.springframework.stereotype.Component;


/**
 * @program: yiyang-saas
 * @description: TODO
 * @author: zhaixing
 * @create: 2021-12-15 11:10
 * @vardion: 1.0
 */
@Component
public class SysRedisListener extends KeyExpirationEventMessageListener {

    @Autowired
    private ISysNoticeService sysNoticeService;

    public SysRedisListener(RedisMessageListenerContainer listenerContainer) {
        super(listenerContainer);
    }

    /**
     *
     * redis key失效触发时间
     * @param message

     * @Author: zhaixing
     * @Date: 2022/12/16
     */
    @Override
    protected void doHandleMessage(Message message) {
        String key = message.toString();
        //公告通知
        if (key.contains("notice")) {
            Long noticeId = Long.parseLong(key.split("-")[1]);
            SysNotice sysNotice = sysNoticeService.selectNoticeById(noticeId);
            sysNotice.setStatus("0");
            sysNoticeService.updateNotice(sysNotice);
        }
    }
}

```
