package app.velora;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.LocalDate;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

/** Every screen's endpoint, called over HTTP the way the apps call it. */
@SpringBootTest
@AutoConfigureMockMvc
class ApiSmokeTest {
  @Autowired MockMvc mvc;
  @Autowired ObjectMapper json;

  String token(String email) throws Exception {
    String body = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
            .content("{\"email\":\"" + email + "\",\"password\":\"velora123\"}"))
        .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
    return "Bearer " + json.readTree(body).get("token").asText();
  }

  @Test
  void catalogEndpoints() throws Exception {
    mvc.perform(get("/api/venues")).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(8));
    mvc.perform(get("/api/venues").param("q", "balayage")).andExpect(status().isOk());
    mvc.perform(get("/api/venues").param("category", "Nails")).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1));
    String venues = mvc.perform(get("/api/venues")).andReturn().getResponse().getContentAsString();
    long id = json.readTree(venues).get(0).get("id").asLong();
    String detail = mvc.perform(get("/api/venues/" + id)).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
    JsonNode d = json.readTree(detail);
    long serviceId = d.get("services").get(0).get("id").asLong();
    String date = LocalDate.now(ZoneId.of("America/New_York")).plusDays(2).toString();
    mvc.perform(get("/api/venues/" + id + "/availability").param("serviceId", String.valueOf(serviceId)).param("date", date))
        .andExpect(status().isOk());
    mvc.perform(get("/api/categories")).andExpect(status().isOk());
  }

  @Test
  void customerEndpoints() throws Exception {
    String t = token("alex@velora.app");
    mvc.perform(get("/api/me").header("Authorization", t)).andExpect(status().isOk()).andExpect(jsonPath("$.role").value("CUSTOMER"));
    mvc.perform(get("/api/bookings").header("Authorization", t)).andExpect(status().isOk());
    mvc.perform(get("/api/pro/dashboard").header("Authorization", t)).andExpect(status().isForbidden());
  }

  @Test
  void proEndpoints() throws Exception {
    String t = token("emma@velora.app");
    for (String p : new String[]{"/api/pro/dashboard", "/api/pro/requests", "/api/pro/requests?status=ACCEPTED",
        "/api/pro/requests?status=DECLINED", "/api/pro/earnings", "/api/pro/hours", "/api/pro/settings", "/api/pro/services",
        "/api/pro/calendar?date=" + LocalDate.now(ZoneId.of("America/New_York"))}) {
      mvc.perform(get(p).header("Authorization", t)).andExpect(status().isOk());
    }
  }

  @Test
  void adminEndpoints() throws Exception {
    String t = token("admin@velora.app");
    for (String p : new String[]{"/api/admin/overview", "/api/admin/bookings", "/api/admin/bookings?status=PENDING&q=vl",
        "/api/admin/bookings/counts", "/api/admin/providers", "/api/admin/providers?status=ACTIVE", "/api/admin/providers/counts"}) {
      mvc.perform(get(p).header("Authorization", t)).andExpect(status().isOk());
    }
    mvc.perform(get("/api/admin/overview")).andExpect(status().isUnauthorized());
  }

  @Test
  void webAppsAreServed() throws Exception {
    mvc.perform(get("/")).andExpect(status().isOk());
    mvc.perform(get("/admin/")).andExpect(status().isOk());
    mvc.perform(get("/venue/1")).andExpect(status().isOk());
    mvc.perform(get("/v3/api-docs")).andExpect(status().isOk());
  }
}
