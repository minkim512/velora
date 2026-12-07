package app.velora.config;

import com.zaxxer.hikari.HikariDataSource;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import javax.sql.DataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Accepts a standard {@code postgresql://user:password@host/db?sslmode=require} URL (the format Neon, Render and
 * Heroku hand out) via DATABASE_URL, so deployment needs a single environment variable.
 */
@Configuration
@ConditionalOnProperty(name = "DATABASE_URL")
public class DatabaseUrlConfig {

  @Bean
  DataSource dataSource(@Value("${DATABASE_URL}") String databaseUrl) {
    URI uri = URI.create(databaseUrl.trim().replaceFirst("^postgres(ql)?://", "http://"));
    String[] creds = uri.getRawUserInfo() == null ? new String[0] : uri.getRawUserInfo().split(":", 2);
    String port = uri.getPort() > 0 ? ":" + uri.getPort() : "";
    String sslmode = "require";
    if (uri.getQuery() != null) {
      for (String kv : uri.getQuery().split("&")) {
        if (kv.startsWith("sslmode=")) sslmode = kv.substring("sslmode=".length());
      }
    }
    HikariDataSource ds = new HikariDataSource();
    ds.setJdbcUrl("jdbc:postgresql://" + uri.getHost() + port + uri.getPath() + "?sslmode=" + sslmode);
    if (creds.length > 0) ds.setUsername(URLDecoder.decode(creds[0], StandardCharsets.UTF_8));
    if (creds.length > 1) ds.setPassword(URLDecoder.decode(creds[1], StandardCharsets.UTF_8));
    ds.setMaximumPoolSize(5);
    ds.setMinimumIdle(1);
    return ds;
  }
}
