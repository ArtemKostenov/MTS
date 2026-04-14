package com.mws.wiki.repository;

import com.mws.wiki.model.entity.PageDraft;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface PageDraftRepository extends JpaRepository<PageDraft, UUID> {
    List<PageDraft> findByPageIdOrderByCreatedAtDesc(UUID pageId);
    void deleteByPageId(UUID pageId);
}
