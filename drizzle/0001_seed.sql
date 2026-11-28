-- Seed data: categories, real NGOs, shop catalog, sample posts and demo accounts.
-- Demo accounts share the password "cabin-demo".
INSERT INTO category (id, name, description, icon, sort) VALUES
  ('environment', 'Environment & Climate', 'Forests, oceans, climate and biodiversity', 'leaf', 1),
  ('humanitarian', 'Humanitarian aid & Health', 'Emergency relief, medical care and food security', 'heart', 2),
  ('children', 'Children & Education', 'Children''s rights, schooling and family care', 'book', 3),
  ('social', 'Human rights & Social', 'Human rights and fighting poverty at home', 'hands', 4),
  ('animals', 'Animal welfare', 'Protecting pets, farm and wild animals', 'paw', 5);
--> statement-breakpoint
INSERT INTO ngo (id, name, short_name, category_id, tagline, description, website, color) VALUES
  ('wwf', 'WWF Deutschland', 'WWF', 'environment', 'Protecting wildlife and wild places', 'The World Wide Fund for Nature works to conserve nature and reduce the most pressing threats to the diversity of life on Earth.', 'https://www.wwf.de', '#5E9A7C'),
  ('greenpeace', 'Greenpeace', 'Greenpeace', 'environment', 'Independent campaigning for the planet', 'Greenpeace is an independent campaigning organisation that uses peaceful protest to protect the climate, oceans and forests.', 'https://www.greenpeace.de', '#4F9A5B'),
  ('nabu', 'NABU – Naturschutzbund Deutschland', 'NABU', 'environment', 'Nature conservation in Germany', 'NABU protects birds, insects and habitats across Germany with hands-on conservation work and environmental education.', 'https://www.nabu.de', '#3F7FB0'),
  ('msf', 'Ärzte ohne Grenzen (MSF)', 'MSF', 'humanitarian', 'Medical aid where it is needed most', 'Médecins Sans Frontières provides independent medical humanitarian aid to people affected by conflict, epidemics and disasters.', 'https://www.aerzte-ohne-grenzen.de', '#D9534F'),
  ('drk', 'Deutsches Rotes Kreuz', 'DRK', 'humanitarian', 'Help for people in need, at home and abroad', 'The German Red Cross provides disaster relief, rescue services, blood donation and social welfare in Germany and worldwide.', 'https://www.drk.de', '#C8453B'),
  ('welthungerhilfe', 'Welthungerhilfe', 'Welthungerhilfe', 'humanitarian', 'For a world without hunger', 'Welthungerhilfe fights hunger and poverty with emergency aid and long-term food security projects.', 'https://www.welthungerhilfe.de', '#E39A3B'),
  ('unicef', 'UNICEF Deutschland', 'UNICEF', 'children', 'For every child', 'UNICEF works in over 190 countries to protect children''s rights, health and education.', 'https://www.unicef.de', '#3D9BD8'),
  ('save-the-children', 'Save the Children', 'Save the Children', 'children', 'Giving children a healthy start', 'Save the Children helps children grow up healthy, educated and safe, and responds to emergencies around the world.', 'https://www.savethechildren.de', '#D2473C'),
  ('sos-kinderdoerfer', 'SOS-Kinderdörfer weltweit', 'SOS Children’s Villages', 'children', 'A loving home for every child', 'SOS Children’s Villages gives children without parental care a family and supports struggling families.', 'https://www.sos-kinderdoerfer.de', '#2F80C2'),
  ('amnesty', 'Amnesty International', 'Amnesty', 'social', 'Standing up for human rights', 'Amnesty International campaigns for a world where human rights are respected for everyone.', 'https://www.amnesty.de', '#E5B400'),
  ('tafel', 'Tafel Deutschland', 'Tafel', 'social', 'Rescuing food, helping people', 'The Tafel food banks collect surplus food and pass it on to people affected by poverty in Germany.', 'https://www.tafel.de', '#E07A2F'),
  ('tierschutzbund', 'Deutscher Tierschutzbund', 'Tierschutzbund', 'animals', 'Animal protection across Germany', 'The German Animal Welfare Federation supports animal shelters and campaigns for better animal protection laws.', 'https://www.tierschutzbund.de', '#8B6BB8'),
  ('vier-pfoten', 'VIER PFOTEN', 'Four Paws', 'animals', 'Help for animals under human influence', 'FOUR PAWS rescues animals in need and runs sanctuaries for bears, big cats and orangutans.', 'https://www.vier-pfoten.de', '#7DA548');
--> statement-breakpoint
INSERT INTO item (id, name, description, price, slot, layer_url, thumb_url, ngo_id, required_months, active, sort) VALUES
  ('armchair', 'Armchair', 'A soft sage armchair for slow mornings.', 30, 'seat', '/cabin/items/armchair.svg', NULL, NULL, NULL, 1, 0),
  ('bean-bag', 'Bean bag', 'Sink in and stay a while.', 25, 'seat', '/cabin/items/bean-bag.svg', NULL, NULL, NULL, 1, 1),
  ('cozy-bed', 'Cozy bed', 'Fresh sheets and a sage blanket.', 45, 'bed', '/cabin/items/cozy-bed.svg', NULL, NULL, NULL, 1, 2),
  ('side-table', 'Side table', 'A little walnut table with a tiny plant.', 18, 'table', '/cabin/items/side-table.svg', NULL, NULL, NULL, 1, 3),
  ('record-player', 'Record player', 'Warm crackle for rainy afternoons.', 30, 'table', '/cabin/items/record-player.svg', NULL, NULL, NULL, 1, 4),
  ('terracotta-rug', 'Terracotta rug', 'A warm square rug right under Mochi.', 15, 'rug', '/cabin/items/terracotta-rug.svg', NULL, NULL, NULL, 1, 5),
  ('round-rug', 'Round rug', 'A dusty periwinkle circle rug.', 20, 'rug', '/cabin/items/round-rug.svg', NULL, NULL, NULL, 1, 6),
  ('floor-lamp', 'Floor lamp', 'A warm reading light for the back corner.', 20, 'corner', '/cabin/items/floor-lamp.svg', NULL, NULL, NULL, 1, 7),
  ('book-shelf', 'Book shelf', 'A shelf for books and a tiny plant.', 18, 'shelf', '/cabin/items/book-shelf.svg', NULL, NULL, NULL, 1, 8),
  ('sunset-print', 'Sunset print', 'A soft sunset to hang on the wall.', 12, 'wall-art', '/cabin/items/sunset-print.svg', NULL, NULL, NULL, 1, 9),
  ('moon-poster', 'Moon poster', 'For dreamy evenings.', 15, 'wall-art', '/cabin/items/moon-poster.svg', NULL, NULL, NULL, 1, 10),
  ('wall-clock', 'Wall clock', 'Always time for a cup of tea.', 10, 'wall-small', '/cabin/items/wall-clock.svg', NULL, NULL, NULL, 1, 11),
  ('potted-monstera', 'Monstera', 'A happy plant in a terracotta pot.', 15, 'plant', '/cabin/items/potted-monstera.svg', NULL, NULL, NULL, 1, 12),
  ('cactus-trio', 'Cactus trio', 'Three tiny cacti, zero watering stress.', 12, 'plant', '/cabin/items/cactus-trio.svg', NULL, NULL, NULL, 1, 13),
  ('panda-beanbag', 'Panda bean bag', 'Exclusive for WWF supporters.', 40, 'seat', '/cabin/items/panda-beanbag.svg', NULL, 'wwf', 5, 1, 14),
  ('ocean-poster', 'Ocean poster', 'Exclusive for Greenpeace supporters.', 20, 'wall-art', '/cabin/items/ocean-poster.svg', NULL, 'greenpeace', 3, 1, 15),
  ('bird-house', 'Bird house', 'Exclusive for NABU supporters.', 15, 'wall-small', '/cabin/items/bird-house.svg', NULL, 'nabu', 3, 1, 16),
  ('first-aid-cabinet', 'First-aid cabinet', 'Exclusive for MSF supporters.', 25, 'shelf', '/cabin/items/first-aid-cabinet.svg', NULL, 'msf', 5, 1, 17),
  ('rescue-blanket-bed', 'Rescue blanket bed', 'Exclusive for German Red Cross supporters.', 60, 'bed', '/cabin/items/rescue-blanket-bed.svg', NULL, 'drk', 10, 1, 18),
  ('harvest-basket', 'Harvest basket', 'Exclusive for Welthungerhilfe supporters.', 30, 'table', '/cabin/items/harvest-basket.svg', NULL, 'welthungerhilfe', 5, 1, 19),
  ('alphabet-rug', 'Alphabet rug', 'Exclusive for UNICEF supporters.', 30, 'rug', '/cabin/items/alphabet-rug.svg', NULL, 'unicef', 5, 1, 20),
  ('kids-desk', 'Kids'' desk', 'Exclusive for Save the Children supporters.', 40, 'table', '/cabin/items/kids-desk.svg', NULL, 'save-the-children', 10, 1, 21),
  ('family-photos', 'Family photos', 'Exclusive for SOS Children’s Villages supporters.', 35, 'wall-art', '/cabin/items/family-photos.svg', NULL, 'sos-kinderdoerfer', 12, 1, 22),
  ('warm-lantern', 'Warm lantern', 'Exclusive for Amnesty supporters.', 25, 'corner', '/cabin/items/warm-lantern.svg', NULL, 'amnesty', 5, 1, 23),
  ('bread-basket', 'Bread basket', 'Exclusive for Tafel supporters.', 20, 'table', '/cabin/items/bread-basket.svg', NULL, 'tafel', 3, 1, 24),
  ('sleeping-cat', 'Sleeping cat', 'Exclusive for Tierschutzbund supporters.', 45, 'seat', '/cabin/items/sleeping-cat.svg', NULL, 'tierschutzbund', 10, 1, 25),
  ('bear-plush', 'Bear plush', 'Exclusive for FOUR PAWS supporters.', 45, 'seat', '/cabin/items/bear-plush.svg', NULL, 'vier-pfoten', 12, 1, 26);
--> statement-breakpoint
INSERT INTO news_post (ngo_id, title, body, created_at, id) VALUES
  ('wwf', '[Sample post] Monthly support keeps rangers in the field', 'Planned, recurring donations let us commit to multi-year protection projects instead of short campaigns. Thank you for staying with us!', ((unixepoch() - 3 * 86400) * 1000), lower(hex(randomblob(16)))),
  ('wwf', '[Sample post] Why steady funding matters for forests', 'Reforestation takes years. Monthly supporters make it possible to care for young trees long after they are planted.', ((unixepoch() - 40 * 86400) * 1000), lower(hex(randomblob(16)))),
  ('greenpeace', '[Sample post] Independent thanks to you', 'We accept no money from governments or corporations. Every monthly donation keeps our campaigns independent.', ((unixepoch() - 8 * 86400) * 1000), lower(hex(randomblob(16)))),
  ('nabu', '[Sample post] Nesting season is coming', 'Volunteers are preparing nest boxes across the country. Your support pays for material and training.', ((unixepoch() - 12 * 86400) * 1000), lower(hex(randomblob(16)))),
  ('msf', '[Sample post] Ready before the emergency', 'Recurring donations let us pre-position medical supplies so our teams can respond within hours.', ((unixepoch() - 5 * 86400) * 1000), lower(hex(randomblob(16)))),
  ('msf', '[Sample post] Behind the scenes: our supply chain', 'From vaccines to surgical kits: a look at how steady funding keeps medicines moving.', ((unixepoch() - 33 * 86400) * 1000), lower(hex(randomblob(16)))),
  ('drk', '[Sample post] Thank you, monthly helpers', 'Disaster relief depends on preparation. Your monthly support keeps equipment ready and volunteers trained.', ((unixepoch() - 15 * 86400) * 1000), lower(hex(randomblob(16)))),
  ('welthungerhilfe', '[Sample post] From emergency aid to long-term harvests', 'Monthly gifts allow us to plan school gardens and irrigation projects over several seasons.', ((unixepoch() - 20 * 86400) * 1000), lower(hex(randomblob(16)))),
  ('unicef', '[Sample post] Every month counts for every child', 'Long-term support funds education and vaccination programmes that cannot stop halfway.', ((unixepoch() - 2 * 86400) * 1000), lower(hex(randomblob(16)))),
  ('save-the-children', '[Sample post] Back to school', 'Your continued support helps children return to safe learning spaces.', ((unixepoch() - 25 * 86400) * 1000), lower(hex(randomblob(16)))),
  ('sos-kinderdoerfer', '[Sample post] A family for every child', 'Children in our villages grow up over many years. Recurring donors make that long-term care possible.', ((unixepoch() - 18 * 86400) * 1000), lower(hex(randomblob(16)))),
  ('amnesty', '[Sample post] Letters that change lives', 'Our campaigns run for months and years. Monthly members give us the staying power to keep going.', ((unixepoch() - 10 * 86400) * 1000), lower(hex(randomblob(16)))),
  ('tafel', '[Sample post] Food rescue, every single day', 'Steady donations pay for vans, fuel and cooling so rescued food reaches people quickly.', ((unixepoch() - 6 * 86400) * 1000), lower(hex(randomblob(16)))),
  ('tierschutzbund', '[Sample post] Shelters need planning too', 'Food, vets and heating: monthly support lets animal shelters plan their year.', ((unixepoch() - 14 * 86400) * 1000), lower(hex(randomblob(16)))),
  ('vier-pfoten', '[Sample post] Bears settling into the sanctuary', 'Rescued bears need lifelong care. Monthly donors make that promise possible.', ((unixepoch() - 9 * 86400) * 1000), lower(hex(randomblob(16))));
--> statement-breakpoint
INSERT INTO user (id, email, name, password_hash, role, ngo_id, monthly_amount, subscription_start, time_offset_days, tokens_collected) VALUES
  ('ngo-wwf', 'wwf@demo.charitycabin.app', 'WWF team', 'pbkdf2$100000$NQQfZZDFMEEyxRfPaGmGsQ==$D/9e4mqdAYwauhELNOnTFgWPy+MbHqDzhM6U+EzV/4Y=', 'ngo', 'wwf', 0, NULL, 0, 0),
  ('ngo-greenpeace', 'greenpeace@demo.charitycabin.app', 'Greenpeace team', 'pbkdf2$100000$NQQfZZDFMEEyxRfPaGmGsQ==$D/9e4mqdAYwauhELNOnTFgWPy+MbHqDzhM6U+EzV/4Y=', 'ngo', 'greenpeace', 0, NULL, 0, 0),
  ('ngo-nabu', 'nabu@demo.charitycabin.app', 'NABU team', 'pbkdf2$100000$NQQfZZDFMEEyxRfPaGmGsQ==$D/9e4mqdAYwauhELNOnTFgWPy+MbHqDzhM6U+EzV/4Y=', 'ngo', 'nabu', 0, NULL, 0, 0),
  ('ngo-msf', 'msf@demo.charitycabin.app', 'MSF team', 'pbkdf2$100000$NQQfZZDFMEEyxRfPaGmGsQ==$D/9e4mqdAYwauhELNOnTFgWPy+MbHqDzhM6U+EzV/4Y=', 'ngo', 'msf', 0, NULL, 0, 0),
  ('ngo-drk', 'drk@demo.charitycabin.app', 'DRK team', 'pbkdf2$100000$NQQfZZDFMEEyxRfPaGmGsQ==$D/9e4mqdAYwauhELNOnTFgWPy+MbHqDzhM6U+EzV/4Y=', 'ngo', 'drk', 0, NULL, 0, 0),
  ('ngo-welthungerhilfe', 'welthungerhilfe@demo.charitycabin.app', 'Welthungerhilfe team', 'pbkdf2$100000$NQQfZZDFMEEyxRfPaGmGsQ==$D/9e4mqdAYwauhELNOnTFgWPy+MbHqDzhM6U+EzV/4Y=', 'ngo', 'welthungerhilfe', 0, NULL, 0, 0),
  ('ngo-unicef', 'unicef@demo.charitycabin.app', 'UNICEF team', 'pbkdf2$100000$NQQfZZDFMEEyxRfPaGmGsQ==$D/9e4mqdAYwauhELNOnTFgWPy+MbHqDzhM6U+EzV/4Y=', 'ngo', 'unicef', 0, NULL, 0, 0),
  ('ngo-save-the-children', 'save-the-children@demo.charitycabin.app', 'Save the Children team', 'pbkdf2$100000$NQQfZZDFMEEyxRfPaGmGsQ==$D/9e4mqdAYwauhELNOnTFgWPy+MbHqDzhM6U+EzV/4Y=', 'ngo', 'save-the-children', 0, NULL, 0, 0),
  ('ngo-sos-kinderdoerfer', 'sos-kinderdoerfer@demo.charitycabin.app', 'SOS Children’s Villages team', 'pbkdf2$100000$NQQfZZDFMEEyxRfPaGmGsQ==$D/9e4mqdAYwauhELNOnTFgWPy+MbHqDzhM6U+EzV/4Y=', 'ngo', 'sos-kinderdoerfer', 0, NULL, 0, 0),
  ('ngo-amnesty', 'amnesty@demo.charitycabin.app', 'Amnesty team', 'pbkdf2$100000$NQQfZZDFMEEyxRfPaGmGsQ==$D/9e4mqdAYwauhELNOnTFgWPy+MbHqDzhM6U+EzV/4Y=', 'ngo', 'amnesty', 0, NULL, 0, 0),
  ('ngo-tafel', 'tafel@demo.charitycabin.app', 'Tafel team', 'pbkdf2$100000$NQQfZZDFMEEyxRfPaGmGsQ==$D/9e4mqdAYwauhELNOnTFgWPy+MbHqDzhM6U+EzV/4Y=', 'ngo', 'tafel', 0, NULL, 0, 0),
  ('ngo-tierschutzbund', 'tierschutzbund@demo.charitycabin.app', 'Tierschutzbund team', 'pbkdf2$100000$NQQfZZDFMEEyxRfPaGmGsQ==$D/9e4mqdAYwauhELNOnTFgWPy+MbHqDzhM6U+EzV/4Y=', 'ngo', 'tierschutzbund', 0, NULL, 0, 0),
  ('ngo-vier-pfoten', 'vier-pfoten@demo.charitycabin.app', 'Four Paws team', 'pbkdf2$100000$NQQfZZDFMEEyxRfPaGmGsQ==$D/9e4mqdAYwauhELNOnTFgWPy+MbHqDzhM6U+EzV/4Y=', 'ngo', 'vier-pfoten', 0, NULL, 0, 0),
  ('demo-donor', 'demo@charitycabin.app', 'Alex', 'pbkdf2$100000$NQQfZZDFMEEyxRfPaGmGsQ==$D/9e4mqdAYwauhELNOnTFgWPy+MbHqDzhM6U+EzV/4Y=', 'donor', NULL, 25, ((unixepoch() - 146 * 86400) * 1000), 0, 70);
--> statement-breakpoint
INSERT INTO allocation (user_id, ngo_id, percent) VALUES
  ('demo-donor', 'wwf', 40),
  ('demo-donor', 'msf', 30),
  ('demo-donor', 'unicef', 20),
  ('demo-donor', 'tafel', 10);
--> statement-breakpoint
INSERT INTO owned_item (user_id, item_id, price_paid, placed) VALUES
  ('demo-donor', 'armchair', 30, 1),
  ('demo-donor', 'terracotta-rug', 15, 1),
  ('demo-donor', 'floor-lamp', 20, 1);
