-- Velora booking marketplace schema
create extension if not exists btree_gist;

create table users (
  id            bigserial primary key,
  email         varchar(160) not null unique,
  password_hash varchar(100) not null,
  name          varchar(120) not null,
  role          varchar(20)  not null,
  phone         varchar(40),
  avatar_url    varchar(500),
  created_at    timestamptz  not null default now()
);

create table venues (
  id             bigserial primary key,
  name           varchar(120) not null,
  category       varchar(40)  not null,
  address        varchar(200) not null,
  neighborhood   varchar(80),
  city           varchar(80)  not null,
  lat            double precision,
  lng            double precision,
  cover_url      varchar(500),
  description    text,
  open_time      time    not null,
  close_time     time    not null,
  mobile_service boolean not null default false,
  rating         numeric(2,1) not null default 0,
  review_count   int     not null default 0,
  created_at     timestamptz not null default now()
);

create table professionals (
  id                    bigserial primary key,
  user_id               bigint not null unique references users(id),
  venue_id              bigint references venues(id),
  display_name          varchar(80) not null,
  title                 varchar(80),
  category              varchar(40),
  city                  varchar(80),
  avatar_url            varchar(500),
  status                varchar(20) not null,
  doc_id                boolean not null default false,
  doc_license           boolean not null default false,
  doc_insurance         boolean not null default false,
  auto_accept_returning boolean not null default true,
  daily_goal_cents      int not null default 60000,
  rating                numeric(2,1) not null default 0,
  review_count          int not null default 0,
  created_at            timestamptz not null default now()
);

create table services (
  id           bigserial primary key,
  venue_id     bigint not null references venues(id),
  name         varchar(120) not null,
  category     varchar(40)  not null,
  duration_min int not null check (duration_min > 0),
  price_cents  int not null check (price_cents >= 0),
  description  varchar(400),
  active       boolean not null default true
);

create table professional_services (
  professional_id bigint not null references professionals(id),
  service_id      bigint not null references services(id),
  primary key (professional_id, service_id)
);

create table working_hours (
  id              bigserial primary key,
  professional_id bigint   not null references professionals(id),
  day_of_week     smallint not null check (day_of_week between 1 and 7),
  start_time      time     not null,
  end_time        time     not null,
  active          boolean  not null default true,
  unique (professional_id, day_of_week)
);

create table payouts (
  id              bigserial primary key,
  professional_id bigint not null references professionals(id),
  amount_cents    int    not null,
  status          varchar(20) not null,
  created_at      timestamptz not null default now()
);

create sequence booking_code_seq start 20900;

create table bookings (
  id                     bigserial primary key,
  code                   varchar(20) not null unique,
  customer_id            bigint not null references users(id),
  professional_id        bigint not null references professionals(id),
  venue_id               bigint not null references venues(id),
  service_id             bigint not null references services(id),
  start_at               timestamptz not null,
  end_at                 timestamptz not null,
  price_cents            int not null,
  discount_cents         int not null default 0,
  cancellation_fee_cents int not null default 0,
  status                 varchar(20) not null,
  payment_status         varchar(20) not null,
  payment_ref            varchar(80),
  payout_id              bigint references payouts(id),
  note                   varchar(500),
  created_at             timestamptz not null default now(),
  check (end_at > start_at),
  -- The database itself refuses two active bookings that overlap for the same professional.
  constraint no_double_booking exclude using gist (
    professional_id with =,
    tstzrange(start_at, end_at, '[)') with &&
  ) where (status in ('PENDING', 'CONFIRMED'))
);

create index idx_bookings_customer on bookings (customer_id, start_at);
create index idx_bookings_pro on bookings (professional_id, start_at);
create index idx_bookings_created on bookings (created_at);
create index idx_bookings_start on bookings (start_at);

create table reviews (
  id         bigserial primary key,
  booking_id bigint not null unique references bookings(id),
  rating     smallint not null check (rating between 1 and 5),
  comment    varchar(1000),
  created_at timestamptz not null default now()
);
