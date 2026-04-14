package com.mws.wiki.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.server.standard.ServletServerContainerFactoryBean;

/**
 * Иначе при коллаборации приходит закрытие 1009: decoded text message was too big for the output buffer.
 * Значение по умолчанию у контейнера слишком мало для целого TipTap JSON.
 */
@Configuration
public class WebSocketContainerConfig {

    @Bean
    public ServletServerContainerFactoryBean createWebSocketContainer(
            @Value("${wiki.collab.max-websocket-text-buffer-bytes:10485760}") int maxTextBytes,
            @Value("${wiki.collab.max-websocket-binary-buffer-bytes:10485760}") int maxBinaryBytes) {
        ServletServerContainerFactoryBean container = new ServletServerContainerFactoryBean();
        container.setMaxTextMessageBufferSize(maxTextBytes);
        container.setMaxBinaryMessageBufferSize(maxBinaryBytes);
        return container;
    }
}
