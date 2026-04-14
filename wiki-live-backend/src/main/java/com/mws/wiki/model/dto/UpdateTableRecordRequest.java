package com.mws.wiki.model.dto;

import lombok.Data;

import java.util.Map;

@Data
public class UpdateTableRecordRequest {
    private Map<String, Object> fields;
}
