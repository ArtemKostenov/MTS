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
public class PageGraphEdgeDto {
    private UUID sourceId;
    private UUID targetId;
    private String anchorText;
}
