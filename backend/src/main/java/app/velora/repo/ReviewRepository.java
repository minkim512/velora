package app.velora.repo;

import app.velora.domain.Review;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReviewRepository extends JpaRepository<Review, Long> {
  boolean existsByBookingId(Long bookingId);

  @Query("select avg(r.rating) from Review r where r.booking.professional.id = :proId")
  Double avgForPro(@Param("proId") Long proId);

  @Query("select count(r) from Review r where r.booking.professional.id = :proId")
  long countForPro(@Param("proId") Long proId);

  @Query("select avg(r.rating) from Review r where r.booking.venue.id = :venueId")
  Double avgForVenue(@Param("venueId") Long venueId);

  @Query("select count(r) from Review r where r.booking.venue.id = :venueId")
  long countForVenue(@Param("venueId") Long venueId);
}
