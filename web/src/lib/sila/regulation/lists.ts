// The tariff codes the requirements read (requirements.ts), each list from the text that sets it. A line is on a list
// when its 12-digit code starts with one of the list's codes. Nothing here depends on the rest of the app, so every
// module can read the same lists.

/** The goods on a list of codes: a line's code starts with one of them. */
export const onList = (list: readonly string[], hs: string) => { const code = hs.replace(/\D/g, ""); return list.some((p) => code.startsWith(p)); };

/** Meat of all kinds, poultry and birds and their products: a halal slaughter certificate (PAFN Resolution 6/2023 Art. 18.7, 23). */
export const MEAT_HS = ["0201", "0202", "0204", "0205", "0206", "0207", "0208", "0209", "0210", "1601", "1602"];
/**
 * The goods PAFN asks a halal certificate for: meat (MEAT_HS), and food made with meat, animal fats or other ingredients
 * of animal origin (Art. 26): offal, animal fats, gelatin, soups and broths, stuffed pasta.
 */
export const HALAL_HS = [...MEAT_HS, "0504", "1501", "1502", "1503", "1506", "3503", "2104", "190220"];

/** Chilled carcasses and cuts, poultry and birds: the veterinary inspection at the border (Resolution 6/2023, Art. 31). */
export const CHILLED_MEAT = ["0201", "0204", "02071", "02072", "02074", "02075", "02076"];
/** High-risk food by its kind (Resolution 6/2023, Art. 1): meat of all kinds and their products, birds, poultry, fish, dairy and their products. */
export const HIGH_RISK = ["02", "03", "04", "1601", "1602", "1603", "1604", "1605"];
/**
 * Chilled and frozen food: the goods PAFN asks temperature records of the journey for (Resolution 6/2023, Art. 1, 18.9).
 * The food lines the tariff itself names chilled or frozen, worked out by scripts/regulation/cold_chain.py: meat and
 * fish as their headings put them, the frozen headings, and elsewhere the lines whose own text says chilled or frozen.
 */
export const COLD_CHAIN = ["0201", "0202", "0203", "0204", "0205", "0206", "0207", "0208", "0302", "0303", "0304", "030611", "030612", "030614", "030615", "030616", "030617", "030619", "030631000004", "030632000004", "030633000004", "030634000004", "030635000004", "030636000004", "030711000002", "030712", "030721000002", "030722", "030732", "030742000002", "030743", "030752", "030760000002", "030760000003", "030772", "030782000002", "030783", "030784", "030791000004", "030792", "030812", "030822", "030830000004", "05040011", "05040012", "05040021", "05040022", "05040031", "05040032", "0710", "0811", "121293000002", "1602390000", "19021120", "19021920", "2004", "200911", "2105"];
/** Fish and shrimp: PAAF's import permit with the food (PAFN arrival list, item 15). */
export const FISH_SHRIMP = ["0302", "0303", "0304", "0306"];
/** Ground red pepper: a certificate that it is free of Sudan I and Para red (PAFN arrival list, item 16). */
export const GROUND_PEPPER = ["090422"];
/** Caviar: the export approval of the country of origin (PAFN arrival list, item 17). */
export const CAVIAR = ["160431"];

/** Live animals, fish and insects included: the GCC Veterinary Quarantine Law's "animal" (Law 2/2013, Art. 1). */
export const LIVE_ANIMALS = ["01", "0301"];
/** Animal feed: a veterinary health certificate whatever its origin (Law 2/2013, Art. 1, 22). */
export const ANIMAL_FEED = ["2309"];
/** Honey bees: a health certificate that they are free of every bee pest (GCC Agricultural Quarantine Law, Art. 16). */
export const BEES = ["010641"];
/**
 * Pesticides: the GCC Pesticides Law's "pesticide" (Law 21/2009, Art. 2) by the tariff's codes: insecticides,
 * rodenticides, fungicides, herbicides, plant-growth regulators and the pesticides named on their own, not the
 * disinfectants of 3808.94.
 */
export const PESTICIDES = ["38085", "38086", "380891", "380892", "380893", "380899"];
/**
 * Chemical products (HS Section VI, chapters 28 to 38): not plants, plant products or articles that can harbour pests
 * (GCC Agricultural Quarantine Law, Art. 2), so no phytosanitary certificate; natural fertilisers (3101) are, and
 * untreated ones may not enter at all (Art. 20).
 */
export const CHEMICAL_PRODUCTS = ["28", "29", "30", "31", "32", "33", "34", "35", "36", "37", "38"];
export const NATURAL_FERTILISERS = ["3101"];
/** Peat used as agricultural soil: soil may not enter untreated and unsterilised (GCC Agricultural Quarantine Law, Art. 20). */
export const SOIL = ["2703"];
/**
 * The wild animals the veterinary quarantine regulation bars except for licensed scientific bodies, zoos, exhibitions
 * and circuses (Decree 151/2015, Art. 4), by the lines the tariff names them on: primates; the dangerous carnivores it
 * names or that are like them (lions, tigers, leopards, hyenas, bears, wolves, crocodiles); and snakes, barred where
 * venomous or constricting. Endangered species (CITES, IUCN) and the snakes the bar covers are PAAF's to identify.
 */
export const BARRED_ANIMALS = ["010611", "010619900004", "010619900005", "010619900006", "010619900007", "010619900011", "010619900015", "010620000001", "010620000004"];

/**
 * Waste that may be hazardous, which Kuwait bars from import outright (Environment Protection Law 42/2014, Art. 27):
 * slag, ash and residues of metals and of municipal waste incineration, waste oils, waste pharmaceuticals, the chemical
 * industries' wastes (municipal, clinical, solvents, pickling liquors and the rest) and electrical and electronic waste
 * and scrap. Whether a consignment is hazardous turns on its properties (Art. 1: toxic, corrosive, flammable, explosive),
 * which the Environment Public Authority decides.
 */
export const HAZARDOUS_WASTE = ["2620", "262110", "271091", "271099", "300692", "3825", "8549"];

/**
 * The goods on List (2) of the Gulf low-voltage regulation (GSO BD-142004-01, TC143307-01), by the codes they have in
 * Kuwait's tariff: a Gulf type-examination certificate from a GSO notified body, and the G-mark on the product, before
 * they are placed on the market. Domestic fans only (not those for vehicles or machinery).
 */
export const GMARK_LIST2 = [
  "841451", "8414591", // domestic electrical fans
  "84181000", "84182100", "84182900", "84183000", "84184000", // refrigerators and freezers
  "84211200", "84501100", "84501200", "84501900", // clothes dryers and washing machines
  "85094000", "85167200", "85163100", "85163200", "85163300", "85162910", // kitchen and hair appliances, toasters, heaters
  "85165000", "85166000", "85161010", "85164000", // microwaves, ovens and cookers, water heaters, irons
  "85444221", "85444229", "85366910", "85366920", "85369091", "85044013", // plugs, sockets, adaptors, cord sets, chargers
  "84151010", "84151020", // air conditioners
];

/**
 * Asbestos and every product made with it (Ministerial Decree 26/1995, Art. 2 and its table): raw asbestos (25.24),
 * asbestos-cement (68.11, in HS 2022 the lines containing asbestos, 6811.40), asbestos fibres and their articles (68.12),
 * and friction material containing asbestos (6813.20), a material asbestos goes into the making of (Art. 2(d)); the
 * table's page after 68.12 isn't in FAOLEX's copy.
 */
export const ASBESTOS = ["2524", "681140", "68128", "68129", "681320"];
/**
 * The pesticides that contain a substance of the Rotterdam or Stockholm conventions: HS 2022's subheadings 3808.52 and
 * 3808.59, which Subheading Note 1 to Chapter 38 defines by those substances.
 */
export const CONVENTION_PESTICIDES = ["380852", "380859"];
/** Worked ivory and the articles of it the tariff names on a line of their own (raw ivory, 0507.10, the tariff bars). */
export const IVORY = ["960110", "660200100006", "82119120", "960610000002"];
/** Fireworks, signalling flares, rain rockets and the other pyrotechnic articles of heading 36.04. */
export const FIREWORKS = ["3604"];
/**
 * Unmanned aircraft, heading 88.06 of HS 2022, which Decree-Law 89/2026 (Art. 12) puts under the Civil Aviation
 * Authority's permit and the Interior Ministry's approval. Their parts share 88.07 with every other aircraft's, so only
 * whole drones are named here.
 */
export const DRONES = ["8806"];
/**
 * The vehicles MOCI Resolution 59/2010 bars more than ten years past their year of manufacture: motor vehicles for
 * people and for goods, special-purpose motor vehicles, and motorcycles with a combustion engine.
 */
export const VEHICLES = ["8702", "8703", "8704", "8705", "87111", "87112", "87113", "87114", "87115"];
/** Tobacco and nicotine products (chapter 24) and the electronic smoking devices of 8543.40: MOH Decision 237/2026. */
export const TOBACCO_NICOTINE = ["24", "854340"];
