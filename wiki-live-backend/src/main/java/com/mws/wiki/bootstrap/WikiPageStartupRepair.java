package com.mws.wiki.bootstrap;

import com.mws.wiki.service.WikiPageService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class WikiPageStartupRepair {

    private final WikiPageService wikiPageService;

    @EventListener(ApplicationReadyEvent.class)
    public void onApplicationReady() {
        try {
            int renamed = wikiPageService.repairDuplicatePageTitles();
            if (renamed > 0) {
                log.info("Duplicate wiki page titles repaired: {} pages renamed", renamed);
            }
        } catch (Exception exception) {
            log.warn("Could not repair duplicate wiki page titles: {}", exception.getMessage());
        }
    }
}
