package app.velora.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ViewControllerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Serves the bundled web apps: / (customer & pro app, web build) and /admin (admin console). */
@Configuration
public class WebConfig implements WebMvcConfigurer {
  @Override
  public void addViewControllers(ViewControllerRegistry r) {
    r.addViewController("/admin").setViewName("redirect:/admin/");
    r.addViewController("/admin/").setViewName("forward:/admin/index.html");
  }
}
