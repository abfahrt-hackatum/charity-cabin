-- Iteration 3: onboarding redesign. Eight causes (as in the onboarding mock), NGO logos and an explicit
-- NGO order, the Amsterdam education NGOs plus well-known NGOs so every cause has at least one.
-- Political and religious organisations are not listed: Greenpeace and Amnesty are removed.
-- Hand-written so existing users, donations and owned items are kept.
ALTER TABLE `ngo` ADD `logo_url` text;--> statement-breakpoint
ALTER TABLE `ngo` ADD `sort` integer DEFAULT 0 NOT NULL;--> statement-breakpoint

-- Causes
INSERT INTO category (id, name, description, icon, sort) VALUES
  ('climate', 'Climate', 'Forests, nature and a liveable climate', 'sun', 1),
  ('education', 'Education', 'School, tutoring and learning for every child', 'cap', 3),
  ('health', 'Health', 'Medical care and life-saving donations', 'heart', 4),
  ('food', 'Food & hunger', 'Food security at home and abroad', 'utensils', 5),
  ('oceans', 'Oceans', 'Clean seas and healthy marine life', 'waves', 6),
  ('inclusion', 'Inclusion', 'Everyone can take part, with or without a disability', 'users', 7),
  ('disaster', 'Disaster relief', 'Fast help when catastrophe strikes', 'shelter', 8);--> statement-breakpoint
UPDATE category SET name = 'Animals', description = 'Pets, farm animals and wildlife', icon = 'paw', sort = 2 WHERE id = 'animals';--> statement-breakpoint

-- Existing NGOs: new cause, logo and order
UPDATE ngo SET category_id = 'climate', logo_url = '/ngos/wwf.png', sort = 10 WHERE id = 'wwf';--> statement-breakpoint
UPDATE ngo SET category_id = 'climate', logo_url = '/ngos/nabu.svg', sort = 11 WHERE id = 'nabu';--> statement-breakpoint
UPDATE ngo SET category_id = 'animals', logo_url = '/ngos/tierschutzbund.svg', sort = 20 WHERE id = 'tierschutzbund';--> statement-breakpoint
UPDATE ngo SET category_id = 'animals', logo_url = '/ngos/vier-pfoten.png', sort = 21 WHERE id = 'vier-pfoten';--> statement-breakpoint
UPDATE ngo SET category_id = 'education', logo_url = '/ngos/unicef.svg', sort = 35 WHERE id = 'unicef';--> statement-breakpoint
UPDATE ngo SET category_id = 'education', logo_url = '/ngos/save-the-children.png', sort = 36 WHERE id = 'save-the-children';--> statement-breakpoint
UPDATE ngo SET category_id = 'education', logo_url = '/ngos/sos-kinderdoerfer.png', sort = 37 WHERE id = 'sos-kinderdoerfer';--> statement-breakpoint
UPDATE ngo SET category_id = 'health', logo_url = '/ngos/msf.png', sort = 40 WHERE id = 'msf';--> statement-breakpoint
UPDATE ngo SET category_id = 'food', logo_url = '/ngos/welthungerhilfe.svg', sort = 50 WHERE id = 'welthungerhilfe';--> statement-breakpoint
UPDATE ngo SET category_id = 'food', logo_url = '/ngos/tafel.png', sort = 51 WHERE id = 'tafel';--> statement-breakpoint
UPDATE ngo SET category_id = 'disaster', logo_url = '/ngos/drk.png', sort = 80 WHERE id = 'drk';--> statement-breakpoint

-- New NGOs
INSERT INTO ngo (id, name, short_name, category_id, tagline, description, website, color, logo_url, sort) VALUES
  ('imc-weekendschool', 'IMC Weekendschool', 'IMC Weekendschool', 'education', 'Weekend classes that spark motivation', 'Since 1998, IMC Weekendschool has offered supplementary, motivation-based teaching to more than 1,000 children each year, taught by professionals from many fields.', 'https://www.imcweekendschool.nl', '#2E3B7A', '/ngos/imc-weekendschool.png', 30),
  ('codam', 'Codam Coding College', 'Codam', 'education', 'Free programming school in Amsterdam', 'Codam is a programming school in Amsterdam that lowers the barrier to entry by offering free, peer-to-peer education to anyone with the drive to learn.', 'https://www.codam.nl', '#3E7CC0', '/ngos/codam.png', 31),
  ('the-bridge', 'The Bridge Learning Interventions', 'The Bridge', 'education', 'Daily maths tutoring for those who need it most', 'The Bridge gives the most vulnerable students in Amsterdam additional support in maths and social-emotional learning through daily high-dosage tutoring.', 'https://tbli.nl', '#E2725F', '/ngos/the-bridge.png', 32),
  ('bon-timoun', 'Bon Timoun', 'Bon Timoun', 'education', 'School and a warm meal for children in Haiti', 'Bon Timoun makes education possible for underprivileged children in Haiti, with special attention to character building, self-confidence and good citizenship.', 'https://bontimoun.com', '#6BA33A', '/ngos/bon-timoun.svg', 33),
  ('dkms', 'DKMS', 'DKMS', 'health', 'Finding stem cell donors for blood cancer patients', 'DKMS registers potential stem cell donors and helps give people with blood cancer a second chance at life.', 'https://www.dkms.de', '#D4202C', '/ngos/dkms.png', 41),
  ('ocean-cleanup', 'The Ocean Cleanup', 'The Ocean Cleanup', 'oceans', 'Ridding the oceans of plastic', 'The Ocean Cleanup develops technologies to remove plastic from the oceans and to stop it from entering through rivers.', 'https://theoceancleanup.com', '#00A9C6', '/ngos/ocean-cleanup.png', 60),
  ('prisma', 'Stichting Prisma', 'Prisma', 'inclusion', 'Taking part in the city, together', 'Stichting Prisma enables Amsterdammers with intellectual disabilities to participate in the city, with leisure activities, coaching and meeting groups.', 'https://www.stichtingprisma.nl', '#6B5BA8', '/ngos/prisma.png', 70),
  ('aktion-mensch', 'Aktion Mensch', 'Aktion Mensch', 'inclusion', 'For a society without barriers', 'Aktion Mensch funds thousands of social projects every year so that people with and without disabilities can live together as equals.', 'https://www.aktion-mensch.de', '#D7262E', '/ngos/aktion-mensch.png', 71);--> statement-breakpoint

-- NGO studio demo accounts for the new NGOs (password: cabin-demo, same hash as the other demo accounts)
INSERT INTO user (id, email, name, password_hash, role, ngo_id) VALUES
  ('ngo-imc-weekendschool', 'imc-weekendschool@demo.charitycabin.app', 'IMC Weekendschool team', 'pbkdf2$100000$NQQfZZDFMEEyxRfPaGmGsQ==$D/9e4mqdAYwauhELNOnTFgWPy+MbHqDzhM6U+EzV/4Y=', 'ngo', 'imc-weekendschool'),
  ('ngo-codam', 'codam@demo.charitycabin.app', 'Codam team', 'pbkdf2$100000$NQQfZZDFMEEyxRfPaGmGsQ==$D/9e4mqdAYwauhELNOnTFgWPy+MbHqDzhM6U+EzV/4Y=', 'ngo', 'codam'),
  ('ngo-the-bridge', 'the-bridge@demo.charitycabin.app', 'The Bridge team', 'pbkdf2$100000$NQQfZZDFMEEyxRfPaGmGsQ==$D/9e4mqdAYwauhELNOnTFgWPy+MbHqDzhM6U+EzV/4Y=', 'ngo', 'the-bridge'),
  ('ngo-bon-timoun', 'bon-timoun@demo.charitycabin.app', 'Bon Timoun team', 'pbkdf2$100000$NQQfZZDFMEEyxRfPaGmGsQ==$D/9e4mqdAYwauhELNOnTFgWPy+MbHqDzhM6U+EzV/4Y=', 'ngo', 'bon-timoun'),
  ('ngo-dkms', 'dkms@demo.charitycabin.app', 'DKMS team', 'pbkdf2$100000$NQQfZZDFMEEyxRfPaGmGsQ==$D/9e4mqdAYwauhELNOnTFgWPy+MbHqDzhM6U+EzV/4Y=', 'ngo', 'dkms'),
  ('ngo-ocean-cleanup', 'ocean-cleanup@demo.charitycabin.app', 'The Ocean Cleanup team', 'pbkdf2$100000$NQQfZZDFMEEyxRfPaGmGsQ==$D/9e4mqdAYwauhELNOnTFgWPy+MbHqDzhM6U+EzV/4Y=', 'ngo', 'ocean-cleanup'),
  ('ngo-prisma', 'prisma@demo.charitycabin.app', 'Prisma team', 'pbkdf2$100000$NQQfZZDFMEEyxRfPaGmGsQ==$D/9e4mqdAYwauhELNOnTFgWPy+MbHqDzhM6U+EzV/4Y=', 'ngo', 'prisma'),
  ('ngo-aktion-mensch', 'aktion-mensch@demo.charitycabin.app', 'Aktion Mensch team', 'pbkdf2$100000$NQQfZZDFMEEyxRfPaGmGsQ==$D/9e4mqdAYwauhELNOnTFgWPy+MbHqDzhM6U+EzV/4Y=', 'ngo', 'aktion-mensch');--> statement-breakpoint

-- Exclusive items of the removed NGOs move to fitting new ones
UPDATE item SET ngo_id = 'ocean-cleanup', description = 'Exclusive for The Ocean Cleanup supporters.' WHERE id = 'ocean-poster';--> statement-breakpoint
UPDATE item SET ngo_id = 'aktion-mensch', description = 'Exclusive for Aktion Mensch supporters.' WHERE id = 'warm-lantern';--> statement-breakpoint

-- Remove Greenpeace and Amnesty (political campaigning). Their supporters' shares move to WWF and
-- Aktion Mensch so every allocation still adds up to 100 %.
UPDATE allocation SET ngo_id = 'wwf' WHERE ngo_id = 'greenpeace' AND user_id NOT IN (SELECT user_id FROM allocation WHERE ngo_id = 'wwf');--> statement-breakpoint
UPDATE allocation SET ngo_id = 'aktion-mensch' WHERE ngo_id = 'amnesty' AND user_id NOT IN (SELECT user_id FROM allocation WHERE ngo_id = 'aktion-mensch');--> statement-breakpoint
UPDATE allocation SET percent = percent + (SELECT a.percent FROM allocation a WHERE a.user_id = allocation.user_id AND a.ngo_id = 'greenpeace') WHERE ngo_id = 'wwf' AND user_id IN (SELECT user_id FROM allocation WHERE ngo_id = 'greenpeace');--> statement-breakpoint
UPDATE allocation SET percent = percent + (SELECT a.percent FROM allocation a WHERE a.user_id = allocation.user_id AND a.ngo_id = 'amnesty') WHERE ngo_id = 'aktion-mensch' AND user_id IN (SELECT user_id FROM allocation WHERE ngo_id = 'amnesty');--> statement-breakpoint
DELETE FROM allocation WHERE ngo_id IN ('greenpeace', 'amnesty');--> statement-breakpoint
-- Donations move too (they back the token balance, so they must not disappear)
UPDATE donation SET ngo_id = 'wwf' WHERE ngo_id = 'greenpeace';--> statement-breakpoint
UPDATE donation SET ngo_id = 'aktion-mensch' WHERE ngo_id = 'amnesty';--> statement-breakpoint
DELETE FROM news_post WHERE ngo_id IN ('greenpeace', 'amnesty');--> statement-breakpoint
DELETE FROM user WHERE role = 'ngo' AND ngo_id IN ('greenpeace', 'amnesty');--> statement-breakpoint
UPDATE item SET ngo_id = NULL, required_months = NULL WHERE ngo_id IN ('greenpeace', 'amnesty');--> statement-breakpoint
DELETE FROM ngo WHERE id IN ('greenpeace', 'amnesty');--> statement-breakpoint

DELETE FROM category WHERE id IN ('environment', 'humanitarian', 'children', 'social');
