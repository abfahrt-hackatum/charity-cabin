-- Impact units per NGO ("1 unit costs impact_cents"), sourced from each NGO's own material,
-- and when the donor last opened the news feed (unread badge on the Impact button).
ALTER TABLE `ngo` ADD `impact_cents` integer;--> statement-breakpoint
ALTER TABLE `ngo` ADD `impact_unit_one` text;--> statement-breakpoint
ALTER TABLE `ngo` ADD `impact_unit` text;--> statement-breakpoint
ALTER TABLE `ngo` ADD `impact_source` text;--> statement-breakpoint
ALTER TABLE `user` ADD `news_seen_at` integer;--> statement-breakpoint
-- DKMS flyer: every registration costs DKMS 40 €
UPDATE ngo SET impact_cents = 4000, impact_unit_one = 'stem cell donor registered', impact_unit = 'stem cell donors registered', impact_source = 'https://mediacenter.dkms.de/wp-content/uploads/2024/03/Flugblatt_DKMS_Online-Aktion_Mike.pdf' WHERE id = 'dkms';--> statement-breakpoint
-- MSF Germany (2026): 150 € feed five acutely malnourished children with therapeutic food until they recover
UPDATE ngo SET impact_cents = 3000, impact_unit_one = 'malnourished child treated', impact_unit = 'malnourished children treated', impact_source = 'https://www.aerzte-ohne-grenzen.de/sites/default/files/2026-03/Spendenbeispiele.pdf' WHERE id = 'msf';--> statement-breakpoint
-- UNICEF donation shop: 60 € provide 15 reading books
UPDATE ngo SET impact_cents = 400, impact_unit_one = 'reading book for a school', impact_unit = 'reading books for schools', impact_source = 'https://web.de/magazine/unicef/schenken-hilfsgueter-spendenshop-unicef-11669938' WHERE id = 'unicef';--> statement-breakpoint
-- NABU: 31.70 € protect 100 m² of forest (Schmoner Busch)
UPDATE ngo SET impact_cents = 32, impact_unit_one = 'm² of forest protected', impact_unit = 'm² of forest protected', impact_source = 'https://www.nabu.de/spenden-und-mitglied-werden/spenden' WHERE id = 'nabu';--> statement-breakpoint
-- The Ocean Cleanup (#TeamSeas): $1 removes about 1 lb of trash, i.e. roughly 2 € per kg
UPDATE ngo SET impact_cents = 200, impact_unit_one = 'kg of trash removed', impact_unit = 'kg of trash removed', impact_source = 'https://theoceancleanup.com/teamseas' WHERE id = 'ocean-cleanup';--> statement-breakpoint
-- Welthungerhilfe: every donated euro unlocks up to 4 € of public project funding
UPDATE ngo SET impact_cents = 25, impact_unit_one = '€ of project funding unlocked', impact_unit = '€ of project funding unlocked', impact_source = 'https://www.welthungerhilfe.org/about-us/transparency-and-quality/what-happens-with-your-donation' WHERE id = 'welthungerhilfe';--> statement-breakpoint
-- German Red Cross flyer: 20 € supply two families with hygiene items and water canisters
UPDATE ngo SET impact_cents = 1000, impact_unit_one = 'family supplied with hygiene kits', impact_unit = 'families supplied with hygiene kits', impact_source = 'https://www.drk.de/fileadmin/user_upload/PDFs/Spenden/DRK_Anlassflyer_Kinder.pdf' WHERE id = 'drk';--> statement-breakpoint
-- SOS Children's Villages flyer: 37 € pay for one week of art classes for a child
UPDATE ngo SET impact_cents = 3700, impact_unit_one = 'week of art class for a child', impact_unit = 'weeks of art class for children', impact_source = 'https://sos-kinderdoerfer.de/getmedia/8c5ad37e-a25b-47b0-acbf-b5158a0bafe4/spendenaktion-anlassflyer-soskinderdoerfer2024.pdf' WHERE id = 'sos-kinderdoerfer';--> statement-breakpoint
-- WWF UK: £15 buy new uniforms and boots for a ranger in the field (≈ 18 €)
UPDATE ngo SET impact_cents = 1800, impact_unit_one = 'ranger uniform and boots', impact_unit = 'ranger uniforms and boots', impact_source = 'https://support.wwf.org.uk/rangers' WHERE id = 'wwf';--> statement-breakpoint
-- FOUR PAWS: 35 € treat, vaccinate and neuter one stray animal
UPDATE ngo SET impact_cents = 3500, impact_unit_one = 'stray animal treated and neutered', impact_unit = 'stray animals treated and neutered', impact_source = 'https://www.four-paws.org/get-involved/contribute-to-a-better-world-for-animals' WHERE id = 'vier-pfoten';--> statement-breakpoint
-- Derived: Tierheim Berlin needs about 13 M € a year for about 1,300 animals a day (≈ 27 € per animal and day)
UPDATE ngo SET impact_cents = 2700, impact_unit_one = 'day of shelter care for an animal', impact_unit = 'days of shelter care for animals', impact_source = 'https://www.uni-wh.de/fileadmin/user_upload/02_Euer_Campus/Witten.Lab/Veranstaltungen_und_%C3%B6ffentliche_Vortr%C3%A4ge/Ringvorlesung_Mensch_Tier_Beziehung/Barcamp_UWH_Situation_der_Tierheime.pdf' WHERE id = 'tierschutzbund';--> statement-breakpoint
-- Save the Children: 10 € buy pens, notebooks and a school bag for a child
UPDATE ngo SET impact_cents = 1000, impact_unit_one = 'school kit for a child', impact_unit = 'school kits for children', impact_source = 'https://www.savethechildren.de/fileadmin/user_upload/Bilder/Unterst%C3%BCtzen/Wege_zu_helfen/Spendenaktion/Kommunikationspaket/download-spendenaktionen-kommunikationspaket.pdf' WHERE id = 'save-the-children';--> statement-breakpoint
-- Tafel: the yearly supermarket campaign turns 5 € into a bag of long-life groceries for the local Tafel
UPDATE ngo SET impact_cents = 500, impact_unit_one = 'bag of groceries for a Tafel', impact_unit = 'bags of groceries for Tafeln', impact_source = 'https://www.fuersie.de/news/artikel/die-tafel-rewe-tueten-kaufen-und-helfen' WHERE id = 'tafel';--> statement-breakpoint
-- Codam: students get up to 700 € a month for living costs (≈ 23 € per day)
UPDATE ngo SET impact_cents = 2300, impact_unit_one = 'day of living-cost support for a student', impact_unit = 'days of living-cost support for students', impact_source = 'https://www.codam.nl/en/scholarships-and-financial-support/' WHERE id = 'codam';--> statement-breakpoint
-- Derived: IMC Weekendschool budget of 4 M € for about 1,000 pupils a year (≈ 77 € per pupil and week)
UPDATE ngo SET impact_cents = 7700, impact_unit_one = 'week of Weekendschool for a pupil', impact_unit = 'weeks of Weekendschool for pupils', impact_source = 'https://www.imcweekendschool.nl/wp-content/uploads/2023/03/Jaarverslag-Stichting-IMC-Weekendschool-2018-2019.pdf' WHERE id = 'imc-weekendschool';--> statement-breakpoint
-- Bon Timoun fundraiser: $15 a month pay a daily school meal (≈ 0.70 € per meal)
UPDATE ngo SET impact_cents = 70, impact_unit_one = 'school meal', impact_unit = 'school meals', impact_source = 'https://www.gofundme.com/f/haiti-relief-help-feed-our-students' WHERE id = 'bon-timoun';--> statement-breakpoint
-- Drop the "[Sample post] " prefix from the seeded news titles (it showed in every news card header).
UPDATE `news_post` SET `title` = substr(`title`, 15) WHERE `title` LIKE '[Sample post] %';--> statement-breakpoint
-- More demo news: 2–3 generic posts per NGO, a few from the last days so the unread badge shows.
INSERT INTO `news_post` (`ngo_id`, `title`, `body`, `created_at`, `id`) VALUES
  ('msf', 'A new field team is on its way', 'Thanks to steady monthly support, we could send an additional medical team without waiting for a fundraising campaign.', CAST((unixepoch() - 0.5 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16)))),
  ('msf', 'Night shift in a mobile clinic', 'Our nurses share what a typical night looks like and why reliable supplies make all the difference.', CAST((unixepoch() - 12 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16)))),
  ('tafel', 'Our new cooling van is on the road', 'Fresh produce now stays cool on longer routes. Monthly donors helped us plan this purchase months ahead.', CAST((unixepoch() - 1 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16)))),
  ('tafel', 'Meet the volunteers behind the Saturday shift', 'From sorting crates to handing out bags: a morning with the people who keep our food rescue running.', CAST((unixepoch() - 21 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16)))),
  ('unicef', 'Back to school with a full backpack', 'Your monthly gift helps provide school kits so children can keep learning, even in difficult times.', CAST((unixepoch() - 1.5 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16)))),
  ('unicef', 'Why vaccination programmes need staying power', 'Vaccines only protect when every dose arrives on time. Recurring donations keep the cold chain running.', CAST((unixepoch() - 28 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16)))),
  ('wwf', 'Camera traps capture rare footage', 'Our field teams checked their camera traps this month. Long-term funding keeps monitoring going season after season.', CAST((unixepoch() - 0.8 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16)))),
  ('wwf', 'A year with our ranger teams', 'Equipment, training and fair pay: what steady support means for the people protecting wildlife.', CAST((unixepoch() - 50 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16)))),
  ('aktion-mensch', 'Inclusion starts in the neighbourhood', 'Local projects bring people with and without disabilities together. Monthly support lets them plan for the long run.', CAST((unixepoch() - 4 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16)))),
  ('aktion-mensch', 'Accessible playgrounds for everyone', 'A look at projects that make play spaces welcoming for all children.', CAST((unixepoch() - 30 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16)))),
  ('bon-timoun', 'Classroom update', 'Thanks to your support, lessons continue every week. Reliable funding helps us keep teachers and materials in place.', CAST((unixepoch() - 3 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16)))),
  ('bon-timoun', 'A note of thanks from our team', 'Every month counts. We are grateful to everyone who stays with us for the long run.', CAST((unixepoch() - 35 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16)))),
  ('codam', 'New students joined the campus', 'A fresh group started their coding journey this month. Peer learning works best when the doors stay open.', CAST((unixepoch() - 2 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16)))),
  ('codam', 'Why free education matters', 'No tuition, no prior experience needed. Your monthly gift keeps our programme accessible to everyone.', CAST((unixepoch() - 26 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16)))),
  ('dkms', 'Every registration is a chance', 'Each new potential donor brings someone closer to a match. Monthly support covers the cost of registering.', CAST((unixepoch() - 2.5 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16)))),
  ('dkms', 'A match story', 'When a donor and a patient find each other, it starts with a simple swab. Thank you for making it possible.', CAST((unixepoch() - 40 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16)))),
  ('drk', 'Ready for the winter season', 'Our volunteers checked equipment and shelters. Planned funding means we are prepared before the cold arrives.', CAST((unixepoch() - 6 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16)))),
  ('imc-weekendschool', 'Guest lesson: a day with a journalist', 'Our students interviewed a guest teacher and wrote their own first articles.', CAST((unixepoch() - 3.5 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16)))),
  ('imc-weekendschool', 'Graduation weekend', 'Students celebrated finishing their programme. Monthly supporters help the next group start soon.', CAST((unixepoch() - 45 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16)))),
  ('nabu', 'Counting birds together', 'Volunteers joined our bird count. Long-term data helps us understand how nature is changing.', CAST((unixepoch() - 7 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16)))),
  ('ocean-cleanup', 'Progress report from the field', 'Our teams keep improving the systems that collect plastic. Steady funding lets us plan operations ahead.', CAST((unixepoch() - 2 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16)))),
  ('ocean-cleanup', 'Stopping plastic in rivers', 'Most ocean plastic travels through rivers first. Here is how we work to catch it earlier.', CAST((unixepoch() - 33 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16)))),
  ('prisma', 'A warm thank you to our supporters', 'Recurring donations give our team the stability to focus on the people we work with.', CAST((unixepoch() - 9 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16)))),
  ('save-the-children', 'Safe spaces to play and learn', 'Children need places where they can simply be children. Your support helps keep these spaces open.', CAST((unixepoch() - 5 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16)))),
  ('sos-kinderdoerfer', 'Growing up together', 'Families in our villages share everyday moments. Long-term support makes this stability possible.', CAST((unixepoch() - 8 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16)))),
  ('the-bridge', 'Building bridges, one step at a time', 'Thank you for supporting our work. Monthly gifts help us plan our programmes with confidence.', CAST((unixepoch() - 10 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16)))),
  ('the-bridge', 'Behind the scenes', 'Meet the team and learn how your contribution is put to work.', CAST((unixepoch() - 38 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16)))),
  ('tierschutzbund', 'Shelters prepare for winter', 'Warm beds and vet visits: monthly donations help animal shelters plan the cold months.', CAST((unixepoch() - 11 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16)))),
  ('vier-pfoten', 'New arrivals at the sanctuary', 'Rescued animals are settling in. Lifelong care depends on supporters who stay with us.', CAST((unixepoch() - 4.5 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16)))),
  ('welthungerhilfe', 'Harvest season update', 'Families in our projects are bringing in their harvest. Planning over several seasons pays off.', CAST((unixepoch() - 13 * 86400) * 1000 AS INTEGER), lower(hex(randomblob(16))));
