package com.mws.wiki.model.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PageGraphNodeDto {
    private UUID id;
    private String title;
    private String slug;
    private boolean current;
}
