-- =============================================================
-- zebricek.sql – databáze online žebříčku a anticheat (Supabase)
-- =============================================================
-- Celý soubor se vloží do SQL Editoru v Supabase a spustí. Jde pustit
-- i opakovaně, hotové časy v žebříčku zůstanou.
--
-- Hra nesmí do tabulek zapisovat přímo, smí jen volat čtyři funkce:
--   zacni_beh()       – začátek běhu, vrátí jednorázový token,
--   udalost_behu(…)   – "souboj začal / stojí / pokračuje / boss poražen",
--   dokonci_beh(…)    – konec běhu; když všechno sedí, zapíše čas,
--   nacti_zebricek()  – 100 nejlepších hráčů.
--
-- Co se kontroluje (čas měří server svými hodinami):
--   1) ozvali se všichni bossové, každý na začátku i po porážce, popořadě,
--   2) žádný nepadl rychleji, než je možné (tabulka bossove),
--   3) čas, který hra pošle, sedí s tím, co naměřil server.
-- =============================================================

begin;

-- Nový boss = nový řádek v "insert" níž. Nejkratší možný čas: míčků, které
-- ho porazí, je (životy − 10 % za zařízení) / 5 a letí jeden za
-- sekundu. Od toho odečteme asi 2 s jako rezervu.
create table if not exists public.bossove (
  poradi  int primary key,          -- 0 = první
  jmeno   text not null,
  min_cas numeric not null          -- s
);
insert into public.bossove values
  (0, 'Bombardiro Crocodilo', 23),  -- 140 životů → 26 míčků
  (1, 'Brr Brr Patapim', 37),       -- 220 životů → 40 míčků
  (2, 'Ballerina Cappuccina', 35)   -- 210 životů → 38 míčků
on conflict (poradi) do update set jmeno = excluded.jmeno, min_cas = excluded.min_cas;

-- Hotové běhy. Podezřelý řádek jde smazat v Table Editoru.
create table if not exists public.zebricek (
  id    bigint generated always as identity primary key,
  jmeno text not null,
  cas   numeric not null,           -- s
  datum timestamptz not null default now()
);

-- Rozehrané běhy.
create table if not exists public.behy (
  token     uuid primary key default gen_random_uuid(),
  zacatek   timestamptz not null default now(),
  krok      int not null default 0,       -- číslo poslední události
  boss      int not null default 0,       -- který boss je na řadě
  bezi_od   timestamptz,                  -- odkdy běží souboj (null = stojí)
  cas_boje  numeric not null default 0,   -- s – tento pokus o bosse
  cas_behu  numeric not null default 0,   -- s – všechny pokusy dohromady
  platny    boolean not null default true,
  zaznam    bigint                        -- řádek v žebříčku, když je hotovo
);

-- Zámek: bez pravidel (policies) se k tabulkám zvenku nedostane nikdo.
alter table public.bossove enable row level security;
alter table public.zebricek enable row level security;
alter table public.behy enable row level security;
revoke all on public.bossove, public.zebricek, public.behy from anon, authenticated;

-- -------------------------------------------------------------
-- Funkce. "security definer" = běží s právy majitele, proto smí
-- do zamčených tabulek.
-- -------------------------------------------------------------

create or replace function public.zacni_beh() returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  novy uuid;
begin
  delete from public.behy where zacatek < now() - interval '2 days'; -- úklid
  insert into public.behy default values returning token into novy;
  return novy;
end $$;

-- p_typ: 'start', 'stop', 'pokracuj', 'porazen'. p_krok roste po jedné;
-- díky němu nevadí, když hra kvůli špatné síti pošle totéž dvakrát.
create or replace function public.udalost_behu(p_token uuid, p_krok int, p_typ text, p_boss int)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  b public.behy;
  ubehlo numeric := 0;
  v_poradku boolean;
begin
  select * into b from public.behy where token = p_token for update;
  if not found or not b.platny or b.zaznam is not null then return false; end if;
  if p_krok = b.krok then return true; end if; -- tuhle událost už máme

  -- Souboj běžel → přičteme čas od posledně.
  if b.bezi_od is not null then
    ubehlo := extract(epoch from now() - b.bezi_od);
  end if;
  b.cas_boje := b.cas_boje + ubehlo;
  b.cas_behu := b.cas_behu + ubehlo;

  v_poradku := p_krok = b.krok + 1 and p_boss = b.boss
    and exists (select 1 from public.bossove where poradi = p_boss);
  if p_typ = 'start' then
    b.cas_boje := 0;
    b.bezi_od := now();
  elsif p_typ = 'pokracuj' then
    b.bezi_od := now();
  elsif p_typ = 'stop' then
    b.bezi_od := null;
  elsif p_typ = 'porazen' then
    -- Musel se s ním bojovat, a aspoň tak dlouho, jak je nutné.
    v_poradku := v_poradku and b.bezi_od is not null
      and b.cas_boje >= (select min_cas from public.bossove where poradi = p_boss);
    b.bezi_od := null;
    b.cas_boje := 0;
    b.boss := b.boss + 1;
  else
    v_poradku := false;
  end if;

  update public.behy set krok = p_krok, boss = b.boss, bezi_od = b.bezi_od,
    cas_boje = b.cas_boje, cas_behu = b.cas_behu, platny = coalesce(v_poradku, false)
  where token = p_token;
  return coalesce(v_poradku, false);
end $$;

-- Vrátí místo v žebříčku (1 = první), nebo null, když běh neplatí.
create or replace function public.dokonci_beh(p_token uuid, p_jmeno text, p_cas numeric)
returns int
language plpgsql security definer set search_path = '' as $$
declare
  b public.behy;
  v_jmeno text;
  v_cas numeric;
  -- Síť není přesná, proto se časy smějí lišit o 5 s a 5 %.
  odchylka numeric;
begin
  select * into b from public.behy where token = p_token for update;
  if not found or not b.platny then return null; end if;

  if b.zaznam is null then
    odchylka := 5 + b.cas_behu * 0.05;
    if b.boss <> (select count(*) from public.bossove)
      or p_cas is null
      or p_cas < (select sum(min_cas) from public.bossove)
      or abs(p_cas - b.cas_behu) > odchylka
    then
      update public.behy set platny = false where token = p_token;
      return null;
    end if;
    -- Jméno: bez neviditelných znaků, nejvýš 16 písmen.
    v_jmeno := left(btrim(regexp_replace(coalesce(p_jmeno, ''), '[[:cntrl:]]', '', 'g')), 16);
    if v_jmeno = '' then v_jmeno := 'Anonym'; end if;
    insert into public.zebricek (jmeno, cas) values (v_jmeno, round(p_cas, 2)) returning id into b.zaznam;
    update public.behy set zaznam = b.zaznam where token = p_token;
  end if;

  -- Místo = kolik jiných hráčů má lepší čas, plus jedna.
  select jmeno, cas into v_jmeno, v_cas from public.zebricek where id = b.zaznam;
  return 1 + (select count(distinct lower(jmeno)) from public.zebricek
    where cas < v_cas and lower(jmeno) <> lower(v_jmeno));
end $$;

-- Od každého hráče jen jeho nejlepší čas.
create or replace function public.nacti_zebricek()
returns table (jmeno text, cas numeric)
language sql stable security definer set search_path = '' as $$
  select n.jmeno, n.cas from (
    select distinct on (lower(z.jmeno)) z.jmeno, z.cas, z.datum
    from public.zebricek z order by lower(z.jmeno), z.cas, z.datum
  ) n order by n.cas, n.datum limit 100;
$$;

-- Hra (role anon) smí volat jen tyhle čtyři funkce.
revoke execute on function public.zacni_beh(), public.udalost_behu(uuid, int, text, int),
  public.dokonci_beh(uuid, text, numeric), public.nacti_zebricek() from public;
grant execute on function public.zacni_beh(), public.udalost_behu(uuid, int, text, int),
  public.dokonci_beh(uuid, text, numeric), public.nacti_zebricek() to anon;

-- -------------------------------------------------------------
-- Zkouška: poctivý běh projde, podvody ne. Když něco nesedí, skript
-- skončí chybou a nic se nezmění. Zkušební řádky po sobě smaže.
-- -------------------------------------------------------------
do $$
declare
  t uuid;
  k int;
  i int;
begin
  -- 1) Poctivý běh: každý boss 60 s (začátek posuneme do minulosti).
  t := public.zacni_beh();
  k := 0;
  for i in 0..2 loop
    k := k + 1;
    assert public.udalost_behu(t, k, 'start', i), 'start';
    assert public.udalost_behu(t, k, 'start', i), 'zopakovany start';
    update public.behy set bezi_od = now() - interval '60 seconds' where token = t;
    k := k + 1;
    assert public.udalost_behu(t, k, 'porazen', i), 'porazen';
  end loop;
  assert public.dokonci_beh(t, '  Zkouska  ', 180) >= 1, 'poctivy beh';
  assert public.dokonci_beh(t, 'Zkouska', 180) >= 1, 'zopakovany konec';
  assert (select count(*) from public.zebricek z join public.behy b on b.zaznam = z.id where b.token = t) = 1, 'jeden zapis';
  delete from public.zebricek where id = (select zaznam from public.behy where token = t);
  delete from public.behy where token = t;

  -- 2) Moc rychlý boss.
  t := public.zacni_beh();
  assert public.udalost_behu(t, 1, 'start', 0), 'start 2';
  assert not public.udalost_behu(t, 2, 'porazen', 0), 'moc rychly boss prosel';
  delete from public.behy where token = t;

  -- 3) Přeskočený boss.
  t := public.zacni_beh();
  assert not public.udalost_behu(t, 1, 'start', 2), 'preskoceny boss prosel';
  delete from public.behy where token = t;

  -- 4) Běh bez soubojů a vymyšlený čas.
  t := public.zacni_beh();
  assert public.dokonci_beh(t, 'Podvod', 100) is null, 'beh bez souboju prosel';
  update public.behy set platny = true, boss = 3, cas_behu = 300 where token = t;
  assert public.dokonci_beh(t, 'Podvod', 100) is null, 'vymysleny cas prosel';
  delete from public.behy where token = t;
end $$;

commit;

select 'Hotovo, žebříček funguje.' as vysledek;
