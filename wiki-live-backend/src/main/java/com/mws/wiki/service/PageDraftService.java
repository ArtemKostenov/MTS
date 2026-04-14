package com.mws.wiki.service;

import com.mws.wiki.model.dto.CreatePageDraftRequest;
import com.mws.wiki.model.dto.PageDraftDto;
import com.mws.wiki.model.entity.PageDraft;
import com.mws.wiki.repository.PageDraftRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PageDraftService {

    private final PageDraftRepository pageDraftRepository;
    private final WikiPageService wikiPageService;

    public List<PageDraftDto> getDrafts(UUID pageId) {
        wikiPageService.getPageById(pageId);
        return pageDraftRepository.findByPageIdOrderByCreatedAtDesc(pageId).stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public PageDraftDto createDraft(UUID pageId, CreatePageDraftRequest request, String userId) {
        wikiPageService.getPageById(pageId);
        String normalizedLabel = request.getLabel() == null || request.getLabel().isBlank()
                ? "Черновик"
                : request.getLabel().trim();

        PageDraft draft = PageDraft.builder()
                .pageId(pageId)
                .label(normalizedLabel)
                .titleSnapshot(request.getTitleSnapshot() == null ? "Без названия" : request.getTitleSnapshot())
                .contentJson(request.getContentJson() == null ? "" : request.getContentJson())
                .createdBy(userId)
                .createdAt(Instant.now())
                .build();

        return toDto(pageDraftRepository.save(draft));
    }

    @Transactional
    public void deleteDraft(UUID pageId, UUID draftId) {
        wikiPageService.getPageById(pageId);
        PageDraft draft = pageDraftRepository.findById(draftId)
                .orElseThrow(() -> new RuntimeException("Draft not found"));
        if (!draft.getPageId().equals(pageId)) {
            throw new RuntimeException("Draft does not belong to this page");
        }
        pageDraftRepository.deleteById(draftId);
    }

    private PageDraftDto toDto(PageDraft draft) {
        return PageDraftDto.builder()
                .id(draft.getId())
                .pageId(draft.getPageId())
                .label(draft.getLabel())
                .titleSnapshot(draft.getTitleSnapshot())
                .contentJson(draft.getContentJson())
                .createdBy(draft.getCreatedBy())
                .createdAt(draft.getCreatedAt())
                .build();
    }
}
