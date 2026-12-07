package app.velora.repo;

import app.velora.domain.Venue;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface VenueRepository extends JpaRepository<Venue, Long> {
  @Query("""
      select distinct v from Venue v
      where (:category = '' or lower(v.category) = lower(:category))
        and (:q = ''
             or lower(v.name) like lower(concat('%', :q, '%'))
             or lower(v.category) like lower(concat('%', :q, '%'))
             or lower(v.neighborhood) like lower(concat('%', :q, '%'))
             or exists (select s from ServiceItem s where s.venue = v and s.active = true
                        and lower(s.name) like lower(concat('%', :q, '%'))))
      order by v.rating desc, v.reviewCount desc
      """)
  List<Venue> searchRaw(@Param("q") String q, @Param("category") String category);

  /** Empty string means "no filter" — avoids untyped NULL parameters, which PostgreSQL rejects. */
  default List<Venue> search(String q, String category) {
    return searchRaw(q == null ? "" : q, category == null ? "" : category);
  }
}
