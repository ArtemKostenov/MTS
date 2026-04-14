package com.mws.wiki.model.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PageGraphDto {
    private List<PageGraphNodeDto> nodes;
    private List<PageGraphEdgeDto> edges;
}
