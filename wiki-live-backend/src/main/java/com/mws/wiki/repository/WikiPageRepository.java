package com.mws.wiki.repository;

import com.mws.wiki.model.entity.WikiPage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface WikiPageRepository extends JpaRepository<WikiPage, UUID> {
    boolean existsBySpaceIdAndTitleIgnoreCase(String spaceId, String title);

    boolean existsBySpaceIdAndTitleIgnoreCaseAndIdNot(String spaceId, String title, UUID id);

    Optional<WikiPage> findBySlug(String slug);
    Optional<WikiPage> findFirstBySpaceIdAndSlugOrderByUpdatedAtDesc(String spaceId, String slug);
    Optional<WikiPage> findFirstBySpaceIdAndTitleIgnoreCaseOrderByUpdatedAtDesc(String spaceId, String title);
    List<WikiPage> findBySpaceIdAndSlugOrderByUpdatedAtDesc(String spaceId, String slug);
    List<WikiPage> findBySpaceId(String spaceId);

    @Query("select distinct p.spaceId from WikiPage p")
    List<String> findDistinctSpaceIds();

    @Query("""
        SELECT page
        FROM WikiPage page
        WHERE page.spaceId = :spaceId
          AND (
            LOWER(page.title) LIKE LOWER(CONCAT('%', :query, '%'))
            OR LOWER(COALESCE(page.contentText, '')) LIKE LOWER(CONCAT('%', :query, '%'))
          )
        ORDER BY page.updatedAt DESC
    """)
    List<WikiPage> searchBySpaceAndQuery(@Param("spaceId") String spaceId, @Param("query") String query);
}
