-- the exchange rates in the home currency: roubles per unit of each currency (the Bank of Russia's table)
ALTER TABLE "ref_fx_rates" RENAME COLUMN "kwd" TO "rub";
