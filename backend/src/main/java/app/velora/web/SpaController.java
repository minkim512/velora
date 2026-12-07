package app.velora.web;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/** Client-side routes of the bundled web app resolve to its index.html (so refresh/deep links work). */
@Controller
public class SpaController {
  @GetMapping({"/login", "/home", "/explore", "/bookings", "/profile", "/today", "/calendar", "/earnings", "/settings",
      "/venue/**", "/book/**", "/pro/**"})
  public String app() {
    return "forward:/index.html";
  }
}
