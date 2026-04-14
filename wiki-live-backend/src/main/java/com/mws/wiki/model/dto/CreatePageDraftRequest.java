package com.mws.wiki.model.dto;

import lombok.Data;

@Data
public class CreatePageDraftRequest {
    private String label;
    private String titleSnapshot;
    private String contentJson;
}
