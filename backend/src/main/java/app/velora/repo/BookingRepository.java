package app.velora.repo;

import app.velora.domain.Booking;
import app.velora.domain.Enums.BookingStatus;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BookingRepository extends JpaRepository<Booking, Long> {
  @Query("""
      select b from Booking b
      where b.professional.id = :proId and b.status in :statuses
        and b.startAt < :to and b.endAt > :from
      order by b.startAt
      """)
  List<Booking> findOverlapping(@Param("proId") Long proId, @Param("from") Instant from, @Param("to") Instant to,
      @Param("statuses") Collection<BookingStatus> statuses);

  default List<Booking> findActiveOverlapping(Long proId, Instant from, Instant to) {
    return findOverlapping(proId, from, to, List.of(BookingStatus.PENDING, BookingStatus.CONFIRMED));
  }

  @EntityGraph(attributePaths = {"customer", "professional", "venue", "service"})
  List<Booking> findByCustomerIdOrderByStartAtDesc(Long customerId);

  @EntityGraph(attributePaths = {"customer", "professional", "venue", "service"})
  List<Booking> findByProfessionalIdAndStartAtBetweenOrderByStartAt(Long proId, Instant from, Instant to);

  @EntityGraph(attributePaths = {"customer", "professional", "venue", "service"})
  List<Booking> findByProfessionalIdAndStatusOrderByStartAt(Long proId, BookingStatus status);

  @EntityGraph(attributePaths = {"customer", "professional", "venue", "service"})
  List<Booking> findByProfessionalIdAndStatusInOrderByStartAtDesc(Long proId, Collection<BookingStatus> statuses);

  @EntityGraph(attributePaths = {"customer", "professional", "venue", "service"})
  List<Booking> findByProfessionalIdAndStatusAndPayoutIsNull(Long proId, BookingStatus status);

  boolean existsByCustomerIdAndProfessionalIdAndStatus(Long customerId, Long proId, BookingStatus status);

  List<Booking> findByStatusAndEndAtBefore(BookingStatus status, Instant before);

  long countByProfessionalIdAndStatusAndStartAtAfter(Long proId, BookingStatus status, Instant after);

  @EntityGraph(attributePaths = {"customer", "professional", "venue", "service"})
  @Query("""
      select b from Booking b
      where b.status in :statuses
        and (:q = '' or lower(b.code) like lower(concat('%', :q, '%'))
             or lower(b.customer.name) like lower(concat('%', :q, '%'))
             or lower(b.professional.displayName) like lower(concat('%', :q, '%'))
             or lower(b.service.name) like lower(concat('%', :q, '%')))
      """)
  Page<Booking> adminSearchRaw(@Param("statuses") Collection<BookingStatus> statuses, @Param("q") String q, Pageable pageable);

  default Page<Booking> adminSearch(BookingStatus status, String q, Pageable pageable) {
    return adminSearchRaw(status == null ? List.of(BookingStatus.values()) : List.of(status), q == null ? "" : q, pageable);
  }

  @EntityGraph(attributePaths = {"customer", "professional", "venue", "service"})
  List<Booking> findByStartAtBetween(Instant from, Instant to);

  long countByStatus(BookingStatus status);

  @EntityGraph(attributePaths = {"customer", "professional", "venue", "service"})
  List<Booking> findTop8ByOrderByCreatedAtDesc();

  @Query(value = "select nextval('booking_code_seq')", nativeQuery = true)
  long nextCode();
}
