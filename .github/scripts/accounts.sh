#!/usr/bin/env bash
set -euo pipefail

base=${1:?usage: accounts.sh <address of an application started with POKEDEX_ACCOUNTS=1>}
base=${base%/}

# The other site the application must be told to accept (POKEDEX_API_ORIGINS), and one it must refuse
showcase=https://dex.sylvain.sh
forged=https://exemple.invalid

jar=$(mktemp)
headers=$(mktemp)
body=$(mktemp)
trap 'rm -f "$jar" "$headers" "$body"' EXIT
status=""

# Stops the walk with a message and what the application answered.
#
# @param $1 - what went wrong
fail() {
    echo "ECHEC : $1 (HTTP $status)" >&2
    head -c 600 "$body" >&2
    exit 1
}

# Sends a request with the cookie of the visitor and keeps the status, the headers and the body of the answer.
#
# @param $@ - arguments of curl, the address included
request() {
    status=$(curl -sS --max-time 10 -b "$jar" -c "$jar" -D "$headers" -o "$body" -w '%{http_code}' "$@")
}

# Checks the status of the last answer.
#
# @param $1 - expected status
# @param $2 - what was being done
expect() {
    [[ $status == "$1" ]] || fail "$2, $1 attendu"
}

# Checks a JSON answer with a jq filter.
#
# @param $1 - filter that must be true
# @param $2 - what was being done
json() {
    jq -e "$1" "$body" >/dev/null || fail "$2"
}

# Checks where the last answer sends the browser.
#
# @param $1 - end of the Location header, as a regular expression
# @param $2 - what was being done
sent_to() {
    expect 302 "$2"
    tr -d '\r' <"$headers" | grep -i "^location: .*$1\$" >/dev/null || fail "$2, redirection inattendue"
}

# Reads the CSRF token of the page just received.
#
# @returns the token
token() {
    sed -n '/name="csrf"/{s/.*name="csrf" value="\([0-9a-f]*\)".*/\1/p;q;}' "$body"
}

# Posts a form of the site, as its own pages do.
#
# @param $1 - file of dex-api/site/
# @param $@ - arguments of curl
form() {
    local file=$1
    shift
    request -H "Origin: $base" "$@" "$base/dex-api/site/$file"
}

# Writes through the back end, as the showcase does.
#
# @param $1 - file of dex-api/
# @param $@ - arguments of curl
api() {
    local file=$1
    shift
    request -H "Origin: $showcase" "$@" "$base/dex-api/$file"
}

user=ci-$RANDOM$RANDOM
password=mot-de-passe-$RANDOM$RANDOM

# Without a session, the page goes through dex-api/site/session.php, which creates it
request -L "$base/register"
expect 200 "page d'inscription"
csrf=$(token)
[[ -n $csrf ]] || fail "pas de jeton sur la page d'inscription"
form register.php --data "csrf=$csrf&username=$user&password=$password&confirmation=$password"
sent_to 'account?created=1' "inscription"
echo "OK : inscription"

form team.php --data 'action=add&id=25'
expect 200 "ajout à l'équipe"
json '.ok and .team == [25]' "équipe inattendue après l'ajout"

request "$base/account"
expect 200 "page Mon compte"
csrf=$(token)
form save-team.php --data "csrf=$csrf&name=$user"
sent_to 'teams?saved=[0-9]*' "enregistrement de l'équipe"
team=$(tr -d '\r' <"$headers" | sed -n 's/^location: .*saved=\([0-9]*\)$/\1/Ip')
request "$base/teams"
grep -q "saved-team-name\">$user<" "$body" || fail "l'équipe enregistrée manque dans Mes équipes"
curl -sS --max-time 10 "$base/teams" >"$body"
! grep -q "$user" "$body" || fail "un visiteur sans compte voit l'équipe d'un autre"
form delete-team.php --data "csrf=$csrf&id=$team"
sent_to 'teams?deleted=1' "suppression de l'équipe"
request "$base/teams"
! grep -q "saved-team-name\">$user<" "$body" || fail "l'équipe supprimée est encore là"
echo "OK : équipe enregistrée, cachée aux autres, supprimée"

api me.php
expect 200 "dex-api/me.php"
json ".account.username == \"$user\" and .state.coins == 0" "session inattendue"
grep -qi "^access-control-allow-origin: $showcase" "$headers" || fail "la vitrine n'est pas autorisée"
csrf=$(jq -r .csrf "$body")

api daily.php --data "csrf=$csrf"
expect 200 "bonus du jour"
json '.state.coins == 300' "solde inattendu après le bonus"
api daily.php --data "csrf=$csrf"
expect 409 "second bonus du jour"
api booster.php --data "csrf=$csrf"
expect 200 "booster"
json '.state.coins == 200 and (.pack.cards | length > 0)' "booster inattendu"
echo "OK : me, daily et booster"

# The cookie and the token are right in these three: only the origin or the token is refused
request -H "Origin: $forged" --data "csrf=$csrf" "$base/dex-api/booster.php"
expect 403 "origine forgée"
json '.error == "origin"' "origine forgée acceptée"
! grep -qi '^access-control-allow-origin:' "$headers" || fail "origine forgée autorisée par CORS"
request --data "csrf=$csrf" "$base/dex-api/booster.php"
expect 403 "écriture sans origine"
json '.error == "origin"' "écriture sans origine acceptée"
api booster.php --data "csrf=0"
expect 403 "jeton faux"
json '.error == "csrf"' "jeton faux accepté"
api me.php
json '.state.coins == 200 and .state.opened == 1' "une demande refusée a changé la partie"
echo "OK : origine forgée, origine absente et jeton faux refusés"

request "$base/account"
csrf=$(token)
form account.php --data "csrf=$csrf&password=$password"
sent_to 'register?deleted=1' "suppression du compte"
api me.php
json '.account == null' "le compte supprimé est encore connecté"
echo "OK : compte supprimé"
