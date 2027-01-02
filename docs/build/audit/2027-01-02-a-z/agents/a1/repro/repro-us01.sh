#!/usr/bin/env bash
# US-01 reopened: register, register again from the same unconfirmed address, open the second confirmation link.
# Needs a stand with TEST_ROUTES (x-sila-test) and made-up numbers that pass parties.ts.
B=${B:-http://localhost:8211}; A=${A:-t1-us01s@t1.az.test}
reg() { curl -s -X POST $B/api/auth/register -H 'content-type: application/json' -d "{\"kind\":\"trading\",\"company\":{\"name\":\"$1\",\"cr\":\"$2\",\"city\":\"г. Москва, ул. Тверская, д. 7\",\"email\":\"$3\",\"customsCode\":\"$4\"},\"person\":{\"name\":\"Тестов Тест\",\"role\":\"Директор\",\"email\":\"$A\"},\"password\":\"$X_PW\",\"consent\":true,\"lang\":\"ru\"}"; echo; }
reg "ООО «Т1 Повтор А»" 1257710177779 t1-us01ra@t1.az.test 7710133336
reg "ООО «Т1 Повтор Б»" 1257710277770 t1-us01rb@t1.az.test 7710233330
sleep 4; tok=$(curl -s -H "x-sila-test: $TEST_ROUTES_SECRET" "$B/api/test/mail?to=$A" | python3 -c 'import json,sys,re;d=json.load(sys.stdin)["payload"];print(d["data"]["url"].split("token=")[1])')
echo "second link:"; curl -s -X POST $B/api/auth/verify -H 'content-type: application/json' -d "{\"token\":\"$tok\"}" | cut -c1-120; echo
