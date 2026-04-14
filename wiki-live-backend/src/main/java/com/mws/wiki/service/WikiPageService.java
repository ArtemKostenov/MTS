package com.mws.wiki.service;

import com.mws.wiki.model.dto.BacklinkDto;
import com.mws.wiki.model.dto.CreatePageRequest;
import com.mws.wiki.model.dto.PageGraphDto;
import com.mws.wiki.model.dto.PageGraphEdgeDto;
import com.mws.wiki.model.dto.PageGraphNodeDto;
import com.mws.wiki.model.dto.PageSearchResultDto;
import com.mws.wiki.model.dto.WikiPageDto;
import com.mws.wiki.exception.PageConflictException;
import com.mws.wiki.exception.PageNotFoundException;
import com.mws.wiki.model.entity.PageLink;
import com.mws.wiki.model.entity.PageRevision;
import com.mws.wiki.model.entity.WikiPage;
import com.mws.wiki.repository.CommentThreadRepository;
import com.mws.wiki.repository.PageLinkRepository;
import com.mws.wiki.repository.PageRevisionRepository;
import com.mws.wiki.repository.PageDraftRepository;
import com.mws.wiki.repository.TableEmbedRepository;
import com.mws.wiki.repository.WikiPageRepository;
import com.mws.wiki.util.SlugGenerator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class WikiPageService {

    private final WikiPageRepository wikiPageRepository;
    private final PageLinkRepository pageLinkRepository;
    private final PageLinkIndexer pageLinkIndexer;
    private final PageRevisionRepository revisionRepository;
    private final PageDraftRepository pageDraftRepository;
    private final CommentThreadRepository commentThreadRepository;
    private final TableEmbedRepository tableEmbedRepository;

    @Transactional
    public WikiPage createPage(CreatePageRequest request, String userId) {
        String baseTitle = request.getTitle() == null || request.getTitle().isBlank()
                ? "Новая страница"
                : request.getTitle().trim();
        String title = uniquifyTitleInSpace(request.getSpaceId(), baseTitle, null);
        String slug = uniquifySlug(SlugGenerator.toSlug(title), null);
        WikiPage page = WikiPage.builder()
                .spaceId(request.getSpaceId())
                .title(title)
                .slug(slug)
                .contentJson(request.getContentJson())
                .contentText(extractText(request.getContentJson()))
                .contentVersion(0)
                .status("draft")
                .createdBy(userId)
                .updatedBy(userId)
                .build();

        WikiPage saved = wikiPageRepository.save(page);
        pageLinkIndexer.rebuildLinksForPage(saved.getId(), saved.getContentJson());
        createRevision(saved.getId(), request.getContentJson(), userId);
        return saved;
    }

    public WikiPage getPageById(UUID id) {
        return wikiPageRepository.findById(id)
                .orElseThrow(() -> new PageNotFoundException(id));
    }

    @Transactional
    public WikiPage updatePage(UUID id, String title, String contentJson, String userId, Integer baseContentVersion) {
        WikiPage page = getPageById(id);

        if (title != null && !title.isBlank() && !title.equals(page.getTitle())) {
            String uniqueTitle = uniquifyTitleInSpace(page.getSpaceId(), title.trim(), id);
            page.setTitle(uniqueTitle);
            page.setSlug(uniquifySlug(SlugGenerator.toSlug(uniqueTitle), id));
        }

        if (contentJson != null) {
            if (baseContentVersion != null && !baseContentVersion.equals(page.getContentVersion())) {
                throw new PageConflictException("Страница уже изменилась на сервере. Перезагрузите документ или восстановите локальный черновик.");
            }
            page.setContentJson(contentJson);
            page.setContentText(extractText(contentJson));
            page.setContentVersion((page.getContentVersion() == null ? 0 : page.getContentVersion()) + 1);
            pageLinkIndexer.rebuildLinksForPage(id, contentJson);
            createRevision(id, contentJson, userId);
        }

        if (userId != null) {
            page.setUpdatedBy(userId);
        }

        return wikiPageRepository.save(page);
    }

    @Transactional
    public WikiPage updatePageContent(UUID id, String contentJson, String userId) {
        return updatePage(id, null, contentJson, userId, null);
    }

    @Transactional
    public void deletePage(UUID id) {
        getPageById(id);
        pageLinkRepository.deleteBySourcePageId(id);
        pageLinkRepository.deleteByTargetPageId(id);
        revisionRepository.deleteByPageId(id);
        pageDraftRepository.deleteByPageId(id);
        commentThreadRepository.deleteByPageId(id);
        tableEmbedRepository.deleteByPageId(id);
        wikiPageRepository.deleteById(id);
    }

    public List<BacklinkDto> getBacklinks(UUID pageId) {
        List<PageLink> links = pageLinkRepository.findByTargetPageId(pageId);
        return links.stream().map(link -> {
            WikiPage source = wikiPageRepository.findById(link.getSourcePageId()).orElse(null);
            return BacklinkDto.builder()
                    .sourcePageId(link.getSourcePageId())
                    .sourcePageTitle(source != null ? source.getTitle() : "Unknown")
                    .anchorText(link.getAnchorText())
                    .build();
        }).collect(Collectors.toList());
    }

    public String getPageContentJson(String pageIdStr) {
        UUID id = UUID.fromString(pageIdStr);
        return getPageById(id).getContentJson();
    }

    public List<PageSearchResultDto> searchPages(String query, String spaceId) {
        List<WikiPage> pages = wikiPageRepository.searchBySpaceAndQuery(spaceId, query);
        return pages.stream()
                .map(p -> PageSearchResultDto.builder()
                        .id(p.getId())
                        .title(p.getTitle())
                        .slug(p.getSlug())
                        .updatedAt(p.getUpdatedAt())
                        .build())
                .collect(Collectors.toList());
    }

    public List<WikiPageDto> getPagesBySpace(String spaceId) {
        return wikiPageRepository.findBySpaceId(spaceId).stream()
                .map(WikiPageDto::fromEntity)
                .collect(Collectors.toList());
    }

    /**
     * Renames pages that share the same title in a space (case-insensitive).
     * Keeps the earliest-created page unchanged; others get " (1)", " (2)", …
     *
     * @return number of pages whose title was changed
     */
    @Transactional
    public int repairDuplicatePageTitles() {
        List<String> spaceIds = wikiPageRepository.findDistinctSpaceIds();
        int totalRenamed = 0;
        for (String spaceId : spaceIds) {
            totalRenamed += repairDuplicateTitlesInSpace(spaceId);
        }
        return totalRenamed;
    }

    private int repairDuplicateTitlesInSpace(String spaceId) {
        List<WikiPage> all = wikiPageRepository.findBySpaceId(spaceId);
        Map<String, List<WikiPage>> groups = all.stream()
                .collect(Collectors.groupingBy(page -> page.getTitle().toLowerCase(Locale.ROOT)));
        int renamed = 0;
        for (List<WikiPage> group : groups.values()) {
            if (group.size() <= 1) {
                continue;
            }
            group.sort(Comparator
                    .comparing(WikiPage::getCreatedAt, Comparator.nullsLast(Comparator.naturalOrder()))
                    .thenComparing(WikiPage::getId));
            WikiPage keeper = group.get(0);
            String baseTitle = keeper.getTitle();
            for (int i = 1; i < group.size(); i++) {
                WikiPage duplicate = group.get(i);
                String newTitle = uniquifyTitleInSpace(spaceId, baseTitle, duplicate.getId());
                if (!newTitle.equals(duplicate.getTitle())) {
                    duplicate.setTitle(newTitle);
                    duplicate.setSlug(uniquifySlug(SlugGenerator.toSlug(newTitle), duplicate.getId()));
                    wikiPageRepository.save(duplicate);
                    renamed++;
                }
            }
        }
        return renamed;
    }

    public PageGraphDto getPageGraph(UUID pageId) {
        WikiPage currentPage = getPageById(pageId);
        List<WikiPage> spacePages = wikiPageRepository.findBySpaceId(currentPage.getSpaceId());
        Set<UUID> pageIds = spacePages.stream().map(WikiPage::getId).collect(Collectors.toSet());

        List<PageGraphNodeDto> nodes = spacePages.stream()
                .map(page -> PageGraphNodeDto.builder()
                        .id(page.getId())
                        .title(page.getTitle())
                        .slug(page.getSlug())
                        .current(pageId.equals(page.getId()))
                        .build())
                .collect(Collectors.toList());

        List<PageGraphEdgeDto> edges = pageLinkRepository.findAll().stream()
                .filter(link -> pageIds.contains(link.getSourcePageId()) && pageIds.contains(link.getTargetPageId()))
                .map(link -> PageGraphEdgeDto.builder()
                        .sourceId(link.getSourcePageId())
                        .targetId(link.getTargetPageId())
                        .anchorText(link.getAnchorText())
                        .build())
                .collect(Collectors.toList());

        return PageGraphDto.builder()
                .nodes(nodes)
                .edges(edges)
                .build();
    }

    private String uniquifyTitleInSpace(String spaceId, String baseTitle, UUID excludePageId) {
        String candidate = baseTitle;
        int suffix = 1;
        while (true) {
            boolean taken = excludePageId == null
                    ? wikiPageRepository.existsBySpaceIdAndTitleIgnoreCase(spaceId, candidate)
                    : wikiPageRepository.existsBySpaceIdAndTitleIgnoreCaseAndIdNot(spaceId, candidate, excludePageId);
            if (!taken) {
                return candidate;
            }
            candidate = baseTitle + " (" + suffix + ")";
            suffix++;
        }
    }

    private boolean isSlugOwnedByOther(String slug, UUID excludePageId) {
        Optional<WikiPage> existing = wikiPageRepository.findBySlug(slug);
        if (existing.isEmpty()) {
            return false;
        }
        if (excludePageId != null && existing.get().getId().equals(excludePageId)) {
            return false;
        }
        return true;
    }

    private String uniquifySlug(String slugBase, UUID excludePageId) {
        String base = slugBase == null || slugBase.isBlank() ? "page" : slugBase;
        String candidate = base;
        int suffix = 1;
        while (isSlugOwnedByOther(candidate, excludePageId)) {
            candidate = base + "-" + suffix;
            suffix++;
        }
        return candidate;
    }

    private String extractText(String json) {
        if (json == null || json.isBlank()) {
            return "";
        }
        return json.replaceAll("\\<[^>]*>", "").replaceAll("\\[\\[.*?\\]\\]", "");
    }

    private void createRevision(UUID pageId, String contentJson, String userId) {
        int nextVersion = revisionRepository.countByPageId(pageId) + 1;
        PageRevision revision = PageRevision.builder()
                .pageId(pageId)
                .version(nextVersion)
                .snapshotJson(contentJson)
                .authorId(userId)
                .build();
        revisionRepository.save(revision);
    }
}
