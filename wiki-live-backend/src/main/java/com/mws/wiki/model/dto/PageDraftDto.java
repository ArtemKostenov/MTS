package com.mws.wiki.model.dto;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
public class PageDraftDto {
    private UUID id;
    private UUID pageId;
    private String label;
    private String titleSnapshot;
    private String contentJson;
    private String createdBy;
    private Instant createdAt;
}
