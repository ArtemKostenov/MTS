package com.mws.wiki.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mws.wiki.model.entity.PageLink;
import com.mws.wiki.model.entity.WikiPage;
import com.mws.wiki.repository.PageLinkRepository;
import com.mws.wiki.repository.WikiPageRepository;
import com.mws.wiki.util.SlugGenerator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashSet;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Slf4j
public class PageLinkIndexer {

    private final PageLinkRepository pageLinkRepository;
    private final WikiPageRepository wikiPageRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    private static final Pattern LINK_PATTERN = Pattern.compile("\\[\\[([^\\]]+)\\]\\]");

    @Transactional
    public void rebuildLinksForPage(UUID sourcePageId, String contentJson) {
        pageLinkRepository.deleteBySourcePageId(sourcePageId);
        WikiPage sourcePage = wikiPageRepository.findById(sourcePageId).orElse(null);
        if (sourcePage == null) {
            log.warn("Cannot rebuild links: source page {} not found", sourcePageId);
            return;
        }

        Set<LinkReference> references = extractReferences(contentJson);
        for (LinkReference reference : references) {
            log.debug("Indexing reference '{}' (slug='{}') for page {}", reference.title(), reference.slug(), sourcePageId);
            Optional<WikiPage> targetOpt = Optional.empty();
            if (reference.targetPageId() != null) {
                try {
                    UUID explicitTargetId = UUID.fromString(reference.targetPageId());
                    targetOpt = wikiPageRepository.findById(explicitTargetId)
                            .filter(page -> sourcePage.getSpaceId().equals(page.getSpaceId()));
                } catch (IllegalArgumentException exception) {
                    log.debug("Skipping malformed targetPageId '{}' while indexing references", reference.targetPageId());
                }
            }
            if (targetOpt.isEmpty() && reference.title() != null && !reference.title().isBlank()) {
                targetOpt = wikiPageRepository.findFirstBySpaceIdAndTitleIgnoreCaseOrderByUpdatedAtDesc(
                        sourcePage.getSpaceId(),
                        reference.title()
                );
            }
            if (targetOpt.isEmpty()) {
                targetOpt = wikiPageRepository.findBySpaceIdAndSlugOrderByUpdatedAtDesc(sourcePage.getSpaceId(), reference.slug())
                        .stream()
                        .filter(page -> !page.getId().equals(sourcePageId))
                        .findFirst();
            }
            if (targetOpt.isPresent()) {
                PageLink link = PageLink.builder()
                        .sourcePageId(sourcePageId)
                        .targetPageId(targetOpt.get().getId())
                        .anchorText(reference.title())
                        .build();
                pageLinkRepository.save(link);
                log.debug("Saved link {} -> {} ({})", sourcePageId, targetOpt.get().getId(), reference.title());
            } else {
                log.debug("Target page for reference '{}' not found", reference.title());
            }
        }
    }

    private Set<LinkReference> extractReferences(String content) {
        Set<LinkReference> references = new LinkedHashSet<>();
        extractStructuredReferences(content, references);

        Matcher matcher = LINK_PATTERN.matcher(content);
        while (matcher.find()) {
            String ref = matcher.group(1);
            if (ref == null || ref.isBlank()) {
                continue;
            }
            String normalizedTitle = ref.trim();
            references.add(new LinkReference(normalizedTitle, SlugGenerator.toSlug(normalizedTitle)));
        }
        return references;
    }

    private void extractStructuredReferences(String content, Set<LinkReference> references) {
        if (content == null || content.isBlank()) {
            return;
        }

        try {
            JsonNode root = objectMapper.readTree(content);
            walkNode(root, references);
        } catch (Exception exception) {
            log.debug("Unable to parse structured page references from contentJson", exception);
        }
    }

    private void walkNode(JsonNode node, Set<LinkReference> references) {
        if (node == null || node.isMissingNode()) {
            return;
        }

        if ("pageMention".equals(node.path("type").asText())) {
            JsonNode attrs = node.path("attrs");
            String title = attrs.path("title").asText("");
            String slug = attrs.path("slug").asText("");
            String pageId = attrs.path("pageId").asText("");

            if (!title.isBlank() || !slug.isBlank() || !pageId.isBlank()) {
                references.add(new LinkReference(
                        title.isBlank() ? slug : title,
                        slug.isBlank() ? SlugGenerator.toSlug(title) : slug,
                        pageId.isBlank() ? null : pageId
                ));
            }
        }

        JsonNode content = node.get("content");
        if (content != null && content.isArray()) {
            for (JsonNode child : content) {
                walkNode(child, references);
            }
        }
    }

    private record LinkReference(String title, String slug, String targetPageId) {
        private LinkReference(String title, String slug) {
            this(title, slug, null);
        }
    }
}
