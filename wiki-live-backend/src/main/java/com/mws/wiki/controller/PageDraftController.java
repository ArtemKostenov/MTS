package com.mws.wiki.controller;

import com.mws.wiki.model.dto.CreatePageDraftRequest;
import com.mws.wiki.model.dto.PageDraftDto;
import com.mws.wiki.service.PageDraftService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/wiki/pages/{pageId}/drafts")
@RequiredArgsConstructor
public class PageDraftController {

    private final PageDraftService pageDraftService;

    @GetMapping
    public ResponseEntity<List<PageDraftDto>> getDrafts(@PathVariable UUID pageId) {
        return ResponseEntity.ok(pageDraftService.getDrafts(pageId));
    }

    @PostMapping
    public ResponseEntity<PageDraftDto> createDraft(
            @PathVariable UUID pageId,
            @RequestBody CreatePageDraftRequest request,
            @RequestHeader(value = "X-User-Id", required = false) String userId) {
        return ResponseEntity.ok(pageDraftService.createDraft(pageId, request, userId));
    }

    @DeleteMapping("/{draftId}")
    public ResponseEntity<Void> deleteDraft(@PathVariable UUID pageId, @PathVariable UUID draftId) {
        pageDraftService.deleteDraft(pageId, draftId);
        return ResponseEntity.noContent().build();
    }
}
